// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24 <0.10.0;

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/**
 * @title KrestPayEscrow
 * @notice Non-custodial Celo Mainnet escrow for Social Vendor Deals and
 *         ERC-8004 Agent-verified Creator Performance Campaigns.
 */
contract KrestPayEscrow {
    error Unauthorized();
    error InvalidParams();
    error InvalidState();
    error AlreadyClaimed();
    error TransferFailed();
    error Reentrancy();

    enum DealStatus {
        Funded,
        Released,
        Disputed,
        Refunded
    }

    struct Deal {
        uint256 id;
        address buyer;
        address vendor;
        address token;
        uint256 amount;
        uint64 createdAt;
        uint64 releaseAt;
        DealStatus status;
        string vendorHandle;
        string memo;
    }

    struct Campaign {
        uint256 id;
        address sponsor;
        address token;
        uint256 totalBudget;
        uint256 remainingBudget;
        uint256 rewardPerCreator;
        uint32 minViews;
        uint32 paidCount;
        uint64 createdAt;
        uint64 expiresAt;
        bool active;
        string sponsorName;
        string title;
        string platform;
        string requiredTag;
    }

    address public owner;
    address public verifierAgent;
    uint256 private _locked = 1;

    uint256 public dealCount;
    uint256 public campaignCount;

    mapping(uint256 => Deal) public deals;
    mapping(uint256 => Campaign) public campaigns;
    mapping(address => uint256[]) private _userDeals;
    mapping(uint256 => mapping(address => bool)) public creatorPaid;
    mapping(bytes32 => bool) public usedPostHash;

    event VerifierAgentUpdated(address indexed oldAgent, address indexed newAgent);
    event DealCreated(
        uint256 indexed dealId,
        address indexed buyer,
        address indexed vendor,
        address token,
        uint256 amount,
        uint64 releaseAt,
        string vendorHandle
    );
    event DealReleased(uint256 indexed dealId, address indexed vendor, uint256 amount);
    event DealDisputed(uint256 indexed dealId, address indexed raisedBy);
    event DealResolved(uint256 indexed dealId, bool refundedBuyer, address indexed recipient, uint256 amount);

    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed sponsor,
        address token,
        uint256 totalBudget,
        uint256 rewardPerCreator,
        uint32 minViews,
        uint64 expiresAt,
        string title
    );
    event CreatorPaid(
        uint256 indexed campaignId,
        address indexed creator,
        uint256 amount,
        bytes32 indexed postHash,
        uint32 verifiedViews
    );
    event CampaignReclaimed(uint256 indexed campaignId, address indexed sponsor, uint256 amount);

    modifier nonReentrant() {
        if (_locked != 1) revert Reentrancy();
        _locked = 2;
        _;
        _locked = 1;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    modifier onlyVerifier() {
        if (msg.sender != verifierAgent) revert Unauthorized();
        _;
    }

    constructor(address initialVerifierAgent) {
        if (initialVerifierAgent == address(0)) revert InvalidParams();
        owner = msg.sender;
        verifierAgent = initialVerifierAgent;
        emit VerifierAgentUpdated(address(0), initialVerifierAgent);
    }

    function setVerifierAgent(address newAgent) external onlyOwner {
        if (newAgent == address(0)) revert InvalidParams();
        emit VerifierAgentUpdated(verifierAgent, newAgent);
        verifierAgent = newAgent;
    }

    // -------------------------------------------------------------------------
    // Safe Vendor Deals (Pay Safe)
    // -------------------------------------------------------------------------

    function createDeal(
        address token,
        address vendor,
        uint256 amount,
        uint64 releaseDelaySeconds,
        string calldata vendorHandle,
        string calldata memo
    ) external nonReentrant returns (uint256 dealId) {
        if (
            token == address(0) ||
            vendor == address(0) ||
            vendor == msg.sender ||
            amount == 0 ||
            releaseDelaySeconds < 1 hours ||
            releaseDelaySeconds > 30 days
        ) revert InvalidParams();

        _safeTransferFrom(token, msg.sender, address(this), amount);

        dealId = ++dealCount;
        uint64 nowTs = uint64(block.timestamp);
        uint64 releaseAt = nowTs + releaseDelaySeconds;

        deals[dealId] = Deal({
            id: dealId,
            buyer: msg.sender,
            vendor: vendor,
            token: token,
            amount: amount,
            createdAt: nowTs,
            releaseAt: releaseAt,
            status: DealStatus.Funded,
            vendorHandle: vendorHandle,
            memo: memo
        });

        _userDeals[msg.sender].push(dealId);
        _userDeals[vendor].push(dealId);

        emit DealCreated(dealId, msg.sender, vendor, token, amount, releaseAt, vendorHandle);
    }

    function confirmDelivery(uint256 dealId) external nonReentrant {
        Deal storage d = deals[dealId];
        if (d.id == 0 || d.status != DealStatus.Funded) revert InvalidState();
        if (msg.sender != d.buyer) revert Unauthorized();

        d.status = DealStatus.Released;
        _safeTransfer(d.token, d.vendor, d.amount);

        emit DealReleased(dealId, d.vendor, d.amount);
    }

    function claimAfterTimeout(uint256 dealId) external nonReentrant {
        Deal storage d = deals[dealId];
        if (d.id == 0 || d.status != DealStatus.Funded) revert InvalidState();
        if (msg.sender != d.vendor) revert Unauthorized();
        if (block.timestamp < d.releaseAt) revert InvalidState();

        d.status = DealStatus.Released;
        _safeTransfer(d.token, d.vendor, d.amount);

        emit DealReleased(dealId, d.vendor, d.amount);
    }

    function raiseDispute(uint256 dealId) external {
        Deal storage d = deals[dealId];
        if (d.id == 0 || d.status != DealStatus.Funded) revert InvalidState();
        if (msg.sender != d.buyer && msg.sender != d.vendor) revert Unauthorized();

        d.status = DealStatus.Disputed;
        emit DealDisputed(dealId, msg.sender);
    }

    function resolveDispute(uint256 dealId, bool refundBuyer) external nonReentrant onlyVerifier {
        Deal storage d = deals[dealId];
        if (d.id == 0 || d.status != DealStatus.Disputed) revert InvalidState();

        address recipient = refundBuyer ? d.buyer : d.vendor;
        d.status = refundBuyer ? DealStatus.Refunded : DealStatus.Released;
        _safeTransfer(d.token, recipient, d.amount);

        emit DealResolved(dealId, refundBuyer, recipient, d.amount);
    }

    // -------------------------------------------------------------------------
    // Creator Performance Campaigns (Earn)
    // -------------------------------------------------------------------------

    function createCampaign(
        address token,
        uint256 totalBudget,
        uint256 rewardPerCreator,
        uint32 minViews,
        uint64 durationSeconds,
        string calldata sponsorName,
        string calldata title,
        string calldata platform,
        string calldata requiredTag
    ) external nonReentrant returns (uint256 campaignId) {
        if (
            token == address(0) ||
            totalBudget == 0 ||
            rewardPerCreator == 0 ||
            totalBudget < rewardPerCreator ||
            durationSeconds < 1 days ||
            durationSeconds > 180 days
        ) revert InvalidParams();

        _safeTransferFrom(token, msg.sender, address(this), totalBudget);

        campaignId = ++campaignCount;
        uint64 nowTs = uint64(block.timestamp);
        uint64 expiresAt = nowTs + durationSeconds;

        campaigns[campaignId] = Campaign({
            id: campaignId,
            sponsor: msg.sender,
            token: token,
            totalBudget: totalBudget,
            remainingBudget: totalBudget,
            rewardPerCreator: rewardPerCreator,
            minViews: minViews,
            paidCount: 0,
            createdAt: nowTs,
            expiresAt: expiresAt,
            active: true,
            sponsorName: sponsorName,
            title: title,
            platform: platform,
            requiredTag: requiredTag
        });

        emit CampaignCreated(
            campaignId,
            msg.sender,
            token,
            totalBudget,
            rewardPerCreator,
            minViews,
            expiresAt,
            title
        );
    }

    function releaseCreatorPayout(
        uint256 campaignId,
        address creator,
        bytes32 postHash,
        uint32 verifiedViews
    ) external nonReentrant onlyVerifier {
        Campaign storage c = campaigns[campaignId];
        if (c.id == 0 || !c.active || block.timestamp > c.expiresAt) revert InvalidState();
        if (creator == address(0) || postHash == bytes32(0)) revert InvalidParams();
        if (verifiedViews < c.minViews) revert InvalidState();
        if (creatorPaid[campaignId][creator] || usedPostHash[postHash]) revert AlreadyClaimed();
        if (c.remainingBudget < c.rewardPerCreator) revert InvalidState();

        creatorPaid[campaignId][creator] = true;
        usedPostHash[postHash] = true;
        c.remainingBudget -= c.rewardPerCreator;
        c.paidCount += 1;

        if (c.remainingBudget < c.rewardPerCreator) {
            c.active = false;
        }

        _safeTransfer(c.token, creator, c.rewardPerCreator);

        emit CreatorPaid(campaignId, creator, c.rewardPerCreator, postHash, verifiedViews);
    }

    function reclaimExpiredCampaign(uint256 campaignId) external nonReentrant {
        Campaign storage c = campaigns[campaignId];
        if (c.id == 0 || msg.sender != c.sponsor) revert Unauthorized();
        if (block.timestamp <= c.expiresAt || c.remainingBudget == 0) revert InvalidState();

        uint256 refund = c.remainingBudget;
        c.remainingBudget = 0;
        c.active = false;

        _safeTransfer(c.token, c.sponsor, refund);
        emit CampaignReclaimed(campaignId, c.sponsor, refund);
    }

    // -------------------------------------------------------------------------
    // Read Helpers
    // -------------------------------------------------------------------------

    function getUserDealIds(address user) external view returns (uint256[] memory) {
        return _userDeals[user];
    }

    function _safeTransfer(address token, address to, uint256 amount) internal {
        (bool ok, bytes memory data) = token.call(
            abi.encodeWithSelector(IERC20.transfer.selector, to, amount)
        );
        if (!ok || (data.length > 0 && !abi.decode(data, (bool)))) {
            revert TransferFailed();
        }
    }

    function _safeTransferFrom(address token, address from, address to, uint256 amount) internal {
        (bool ok, bytes memory data) = token.call(
            abi.encodeWithSelector(IERC20.transferFrom.selector, from, to, amount)
        );
        if (!ok || (data.length > 0 && !abi.decode(data, (bool)))) {
            revert TransferFailed();
        }
    }
}
