<p align="center">
  <img src="public/brand/krestpay-icon-512.png" alt="KrestPay" width="84" height="84" />
</p>

<h1 align="center">KrestPay</h1>

<p align="center">
  <strong>Social Trust, Creator Performance Payouts &amp; Safe Escrow on Celo MiniPay.</strong>
</p>

<p align="center">
  <a href="https://krestpay.velumx.xyz">Live MiniPay App</a> ·
  <a href="https://celoscan.io/address/0xb5136b92ba91e0a03ba2fa862f705e0b24b67fcc">KrestPayEscrow (Celoscan)</a> ·
  <a href="https://www.8004scan.io/agents/celo/10377">ERC-8004 Agent #10377</a> ·
  <a href="https://krestpay.velumx.xyz/agent-registration.json">Agent Manifest</a> ·
  <a href="https://krestpay.velumx.xyz/api/x402/health">x402 Health</a>
</p>

---

KrestPay is a live **Celo Mainnet (`42220`)** MiniPay web app and **ERC-8004 / x402 autonomous trust agent** for social commerce. Before sending money to a vendor or releasing a creator sponsorship, KrestPay verifies public Instagram, TikTok, or YouTube accounts in real time, locks stablecoin deals in a non-custodial escrow contract, and settles verified creator milestones directly into MiniPay.

## Product Preview

| Verify (Social Trust Score) | Earn (Creator Payouts) | Pay Safe (Local-Currency Escrow) |
| :---: | :---: | :---: |
| <img src="docs/screenshots/krestpay-1-verify.png" alt="KrestPay Verify" width="240" /> | <img src="docs/screenshots/krestpay-2-earn.png" alt="KrestPay Earn" width="240" /> | <img src="docs/screenshots/krestpay-3-paysafe.png" alt="KrestPay Pay Safe" width="240" /> |

## Core Flows

1. **Verify (`/api/verify`)** — Enter any public Instagram, TikTok, or YouTube handle (or profile URL) to receive a deterministic `0–100` trust score, follower/following ratio, post count, estimated real engagement rate, risk status (`Trusted`, `Caution`, `High Risk`), and transparent trust signals powered by live social data via `@celo/buy-core`.
2. **Earn (`/api/verify-post` + `KrestPayEscrow`)** — Brands fund onchain creator campaigns with a fixed reward per creator and minimum view threshold. Creators submit a live post URL; the ERC-8004 verifier agent checks the required tag and view count and triggers `releaseCreatorPayout(...)` directly to the creator's MiniPay wallet, with `usedPostHash` replay protection.
3. **Pay Safe (`KrestPayEscrow`)** — Buyers lock `USDC`, `USDT`, or `USDm` (`cUSD`) with live local-currency conversions (`NGN`, `KES`, `ARS`, `BRL`, `USD` via `/api/fx`). Buyers release funds on delivery (`confirmDelivery`), vendors can claim after the release timeout (`claimAfterTimeout`), and either party can open a dispute (`raiseDispute`) before timeout.
4. **x402 Paid Agent Oracle (`/api/x402/verify`)** — Any autonomous agent can pay `$0.01` per call in `USDC`, `USDT`, or `USAT` on Celo Mainnet via `https://api.x402.celo.org` to vet social vendors or audit creators programmatically.

## Celo Mainnet Deployment (`42220`)

| Component | Value |
| :--- | :--- |
| **Live MiniPay Web App** | https://krestpay.velumx.xyz |
| **KrestPayEscrow Contract** | [`0xb5136b92ba91e0a03ba2fa862f705e0b24b67fcc`](https://celoscan.io/address/0xb5136b92ba91e0a03ba2fa862f705e0b24b67fcc) |
| **ERC-8004 Agent ID** | [`#10377`](https://www.8004scan.io/agents/celo/10377) on Identity Registry `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` |
| **Agent Registration URI** | https://krestpay.velumx.xyz/agent-registration.json |
| **x402 Seller Endpoint** | https://krestpay.velumx.xyz/api/x402/verify (`POST` / `GET`, `$0.01`) |
| **x402 Health Endpoint** | https://krestpay.velumx.xyz/api/x402/health |
| **x402 Facilitator** | `https://api.x402.celo.org` |
| **MiniPay Discover Pages** | [Support](https://krestpay.velumx.xyz/support) · [Terms](https://krestpay.velumx.xyz/terms) · [Privacy](https://krestpay.velumx.xyz/privacy) · [Brand Sheet](https://krestpay.velumx.xyz/brand) |

## Celo & MiniPay Architecture

- **MiniPay Native Support:** Automatically detects `window.ethereum.isMiniPay` for zero-friction connection and submits Celo transactions with official CIP-64 `feeCurrency` adapters (`USDC`, `USDT`, `USDm`) so users pay gas in stablecoins without holding `CELO`.
- **Self.xyz Human Verification:** Optional human-backed verification flow via `/api/self/verify` to pair creator and agent activity with verified human identity.
- **ERC-8004 Identity & Attribution:** Registered on Celo Mainnet ERC-8004 (`#10377`) with `agent-registration.json` metadata and `@celo/attribution-tags` transaction tagging.
- **Serverless Buy Gateway (`@celo/buy-core`):** Calls `gateway.usebuy.ai` natively from Next.js API routes for live Instagram, TikTok, and YouTube verification.

### Supported Stablecoins & CIP-64 Fee Currencies

| Token | Mainnet Token Address | CIP-64 `feeCurrency` Adapter |
| :--- | :--- | :--- |
| **USDC** (`6` dec) | `0xcebA9300f2b948710d2653dD7B07f33A8B32118C` | `0x2F25deB3848C207fc8E0c34035B3Ba7fC157602B` |
| **USDT** (`6` dec) | `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` | `0x0E2A3e05bc9A16F5292A6170456A710cb89C6f72` |
| **USDm / cUSD** (`18` dec) | `0x765DE816845861e75A25fCA122bb6898B8B1282a` | `0x765DE816845861e75A25fCA122bb6898B8B1282a` |

## x402 Social Trust API

Agents can inspect pricing and schema with `@celo/buy`:

```bash
buy quote -X POST \
  -H 'content-type: application/json' \
  --data '{"platform":"instagram","handle":"celoorg"}' \
  https://krestpay.velumx.xyz/api/x402/verify
```

- **Price:** `$0.01` per call (`10000` atomic units, scheme: `exact`, network: `celo`)
- **Accepted Tokens:** `USDC`, `USDT`, `USAT`
- **Request:** `POST /api/x402/verify` with `{"platform":"instagram"|"tiktok"|"youtube","handle":"celoorg"}` (also accepts `GET ?platform=instagram&handle=celoorg`)
- **Response (`200 OK` after x402 settlement):**

```json
{
  "handle": "celoorg",
  "platform": "instagram",
  "displayName": "Celo",
  "followers": 64200,
  "following": 180,
  "postCount": 912,
  "realEngagementPct": 3.4,
  "score": 88,
  "status": "Trusted",
  "risk": false,
  "signals": ["Established follower-to-following ratio", "Consistent posting history"],
  "source": "usebuy.ai",
  "checkedAt": "2026-12-31T18:00:00.000Z",
  "paidVia": "x402-celo-USDC"
}
```

## Smart Contract (`contracts/KrestPayEscrow.sol`)

Non-custodial Solidity (`>=0.8.24 <0.10.0`) escrow contract with a reentrancy guard (`nonReentrant`) and low-level safe ERC-20 transfer helpers:

- **Safe Vendor Deals:** `createDeal`, `confirmDelivery`, `claimAfterTimeout`, `raiseDispute`, `resolveDispute`
- **Creator Campaigns:** `createCampaign`, `releaseCreatorPayout` (one payout per creator per campaign + global `usedPostHash` replay protection), `reclaimExpiredCampaign`

> **Security & Audit Note:** `KrestPayEscrow.sol` is open-source and live on Celo Mainnet, built for hackathon/early production testing and has **not** undergone a formal third-party security audit yet. Use modest deal/campaign amounts until audited.

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, `next-themes`, Lucide Icons
- **Web3 / Celo:** `viem`, `wagmi`, `@celo/buy-core`, `@celo/attribution-tags`, `solc`
- **Design System:** Solid Titanium Monochrome — flat Titanium Silver (`#D8D9DD`) Crest + Obsidian (`#111113`) mark (zero gradients), adaptive Porcelain Light (`#F5F5F7` / `#FFFFFF`) and True OLED Dark (`#000000` / `#161618`), `Inter` (`tabular-nums`) + `JetBrains Mono`

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

- App preview: `http://localhost:3000`
- Brand system sheet: `http://localhost:3000/brand`

### Environment Variables

See [`.env.example`](.env.example) for the full template:

- `NEXT_PUBLIC_KRESTPAY_ESCROW_ADDRESS` — deployed `KrestPayEscrow` address on Celo Mainnet
- `NEXT_PUBLIC_CELO_RPC_URL` — Celo Mainnet RPC URL (defaults to `https://forno.celo.org`)
- `NEXT_PUBLIC_ATTRIBUTION_CODE` — optional ERC-8021 builder attribution code
- `DEPLOYER_PRIVATE_KEY` / `VERIFIER_PRIVATE_KEY` / `VERIFIER_AGENT_ADDRESS` — server-only keys for contract deployment & milestone payouts
- `X402_PAY_TO_ADDRESS` — wallet receiving `$0.01` x402 API fees
- `ERC8004_AGENT_ID` — registered Celo Mainnet ERC-8004 Agent ID (`10377`)
- `BUY_FUNDING` / `BUY_STARTER_CREDIT_TOKEN` — `@celo/buy-core` funding mode (`starter_credit` or `wallet`)

### Useful Scripts

```bash
npm run typecheck        # TypeScript check
npm run build            # Production Next.js build
npm run compile          # Compile contracts/KrestPayEscrow.sol
npm run deploy:mainnet   # Deploy KrestPayEscrow to Celo Mainnet
npm run register:agent   # Register / update ERC-8004 agent URI
```
