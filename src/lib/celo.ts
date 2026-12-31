import { type Address } from "viem";

export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
  "https://krestpay.velumx.xyz";

export const CELO_CHAIN_ID = 42220 as const;
export const CELO_RPC_URL =
  process.env.NEXT_PUBLIC_CELO_RPC_URL || "https://forno.celo.org";

/* Official Celo Mainnet Stablecoins + CIP-64 FeeCurrencyAdapter addresses for MiniPay */
export const CELO_TOKENS = {
  USDC: {
    symbol: "USDC",
    name: "USD Coin",
    address: "0xcebA9300f2b948710d2653dD7B07f33A8B32118C" as Address,
    decimals: 6,
    feeCurrency: "0x2F25deB3848C207fc8E0c34035B3Ba7fC157602B" as Address,
  },
  USDT: {
    symbol: "USDT",
    name: "Tether USD",
    address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e" as Address,
    decimals: 6,
    feeCurrency: "0x0E2A3e05bc9A16F5292A6170456A710cb89C6f72" as Address,
  },
  USDm: {
    symbol: "USDm",
    name: "Celo Dollar (cUSD)",
    address: "0x765DE816845861e75A25fCA122bb6898B8B1282a" as Address,
    decimals: 18,
    feeCurrency: "0x765DE816845861e75A25fCA122bb6898B8B1282a" as Address,
  },
} as const;

export type CeloTokenSymbol = keyof typeof CELO_TOKENS;

/* Official Celo Mainnet ERC-8004 Registries */
export const ERC8004_REGISTRIES = {
  identity: "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432" as Address,
  reputation: "0x8004BAa17C55a88189AE136b182e5fdA19dE9b63" as Address,
  x402Facilitator: "https://api.x402.celo.org",
} as const;

/* Deployed KrestPayEscrow on Celo Mainnet (42220) */
export const KRESTPAY_ESCROW_ADDRESS = (process.env
  .NEXT_PUBLIC_KRESTPAY_ESCROW_ADDRESS ||
  "0xb5136b92ba91e0a03ba2fa862f705e0b24b67fcc") as Address;

export const ERC20_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "transfer",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

export const KRESTPAY_ESCROW_ABI = [
  {
    name: "dealCount",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "campaignCount",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "deals",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "", type: "uint256" }],
    outputs: [
      { name: "id", type: "uint256" },
      { name: "buyer", type: "address" },
      { name: "vendor", type: "address" },
      { name: "token", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "createdAt", type: "uint64" },
      { name: "releaseAt", type: "uint64" },
      { name: "status", type: "uint8" },
      { name: "vendorHandle", type: "string" },
      { name: "memo", type: "string" },
    ],
  },
  {
    name: "campaigns",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "", type: "uint256" }],
    outputs: [
      { name: "id", type: "uint256" },
      { name: "sponsor", type: "address" },
      { name: "token", type: "address" },
      { name: "totalBudget", type: "uint256" },
      { name: "remainingBudget", type: "uint256" },
      { name: "rewardPerCreator", type: "uint256" },
      { name: "minViews", type: "uint32" },
      { name: "paidCount", type: "uint32" },
      { name: "createdAt", type: "uint64" },
      { name: "expiresAt", type: "uint64" },
      { name: "active", type: "bool" },
      { name: "sponsorName", type: "string" },
      { name: "title", type: "string" },
      { name: "platform", type: "string" },
      { name: "requiredTag", type: "string" },
    ],
  },
  {
    name: "getUserDealIds",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ name: "", type: "uint256[]" }],
  },
  {
    name: "createDeal",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "token", type: "address" },
      { name: "vendor", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "releaseDelaySeconds", type: "uint64" },
      { name: "vendorHandle", type: "string" },
      { name: "memo", type: "string" },
    ],
    outputs: [{ name: "dealId", type: "uint256" }],
  },
  {
    name: "confirmDelivery",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "dealId", type: "uint256" }],
    outputs: [],
  },
  {
    name: "raiseDispute",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "dealId", type: "uint256" }],
    outputs: [],
  },
  {
    name: "createCampaign",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "token", type: "address" },
      { name: "totalBudget", type: "uint256" },
      { name: "rewardPerCreator", type: "uint256" },
      { name: "minViews", type: "uint32" },
      { name: "durationSeconds", type: "uint64" },
      { name: "sponsorName", type: "string" },
      { name: "title", type: "string" },
      { name: "platform", type: "string" },
      { name: "requiredTag", type: "string" },
    ],
    outputs: [{ name: "campaignId", type: "uint256" }],
  },
  {
    name: "releaseCreatorPayout",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "campaignId", type: "uint256" },
      { name: "creator", type: "address" },
      { name: "postHash", type: "bytes32" },
      { name: "verifiedViews", type: "uint32" },
    ],
    outputs: [],
  },
] as const;
