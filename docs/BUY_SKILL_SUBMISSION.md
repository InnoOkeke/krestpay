# List Your Service — KrestPay Social Trust Oracle (`celo-org/buy-skill`)

Submit this at: https://github.com/celo-org/buy-skill/issues/new

- **Service Name:** `krestpay/social-trust`
- **Category:** `commerce` (or `social` / `identity`)
- **Origin / Endpoint URL:** `https://krestpay.vercel.app/api/x402/verify`
- **Health Endpoint:** `https://krestpay.vercel.app/api/x402/health`
- **ERC-8004 Agent ID:** `#10377` (`https://www.8004scan.io/agents/celo/10377`)
- **Pricing:** `$0.01` per call (`10000` atomic units)
- **Networks & Tokens:** Celo Mainnet (`celo` / `eip155:42220`) — `USDC`, `USDT`, `USAT` (scheme: `exact`, facilitator: `https://api.x402.celo.org`)

## Description
KrestPay Social Trust Oracle evaluates any public Instagram, TikTok, or YouTube vendor or creator handle and returns a deterministic 0–100 trust score, follower/following health, post count, estimated real engagement rate, risk flag (`Trusted`, `Caution`, `High Risk`), and transparent trust signals. Designed for autonomous commerce agents vetting social vendors before escrow settlement and marketing agents auditing creators before releasing performance payouts.

## Example Usage (`buy` CLI)
```sh
buy quote -X POST -H 'content-type: application/json' --data '{"platform":"instagram","handle":"celoorg"}' https://krestpay.vercel.app/api/x402/verify
buy curl --max-amount 0.01 -X POST -H 'content-type: application/json' --data '{"platform":"instagram","handle":"celoorg"}' https://krestpay.vercel.app/api/x402/verify
```
