# PulseCast

PulseCast is a frictionless discovery and trading layer for prediction markets on Solana. Visitors receive a browser-local devnet wallet and mock USDC automatically, then trade live YES/NO markets in one tap through PREDICT's pm-AMM.

Built for the [Solana Perps and Prediction Markets Hackathon](https://hackathons.solana.com/hackathons/perps-and-prediction-markets) and the **Best use of the pm-AMM by PREDICT** sponsor bounty.

Live app: <https://pulsecast-solana.kishag212.chatgpt.site><br>
Public source: <https://github.com/kishag212/pulsecast-solana>

Verified devnet trade: <https://solscan.io/tx/9whXbChFxYLQwqRgNwHgM4ueRf5YZeB3xdMjgAPoZyuiTGhPtXRVFnVxPDvwWPhgy1HVhsqqgYW8D5FxCFX13kU?cluster=devnet>

## Why it exists

Prediction markets make collective conviction legible, but the first trade usually starts with wallet setup, network switching, token faucets, and unfamiliar trading screens. PulseCast compresses that funnel into a shareable market card and a single confirmation.

The wedge is distribution: any live pm-AMM market becomes a link that a creator, community, or event organizer can share. A new visitor can take a position without installing a wallet.

## What works today

- Curates live, on-chain pm-AMM markets.
- Creates a browser-local Solana devnet burner wallet.
- Requests 1,000 mock USDC and devnet transaction gas from the official PREDICT faucet.
- Reads current time-adjusted pm-AMM reserves and probabilities.
- Quotes buys with the protocol's 2% fee and a 1% slippage bound.
- Sends real `usdcToYes` and `usdcToNo` swaps through `@pm-amm/sdk`.
- Shows real on-chain activity counts and Solscan links.
- Generates a shareable URL for every market.
- Works on mobile and desktop without a wallet extension.

## Why pm-AMM

PulseCast is not a mock betting UI. The pm-AMM is the product's pricing and settlement engine:

1. **Purpose-built liquidity.** Outcome tokens become most volatile near 50% and near expiry. pm-AMM concentrates liquidity around uncertainty instead of applying a generic constant-product curve.
2. **Time-aware pricing.** Its effective liquidity decays with `sqrt(T - t)`, limiting the expiry-time loss profile for LPs.
3. **Permissionless distribution.** One open Solana program gives PulseCast a growing inventory of markets without rebuilding market infrastructure.
4. **Composable settlement.** Every position is an on-chain YES or NO token backed by collateral in the protocol vault.

An order book would require active makers and introduce empty states for small community markets. LMSR and constant-product AMMs expose liquidity providers to loss profiles that are poorly matched to binary claims. pm-AMM lets PulseCast focus on the consumer acquisition layer while using market mechanics designed for the asset.

## Architecture

```text
Visitor
  └─ browser-local burner wallet
       ├─ PREDICT devnet faucet → mUSDC + gas
       └─ PulseCast React UI
            ├─ read market accounts / current reserves
            ├─ calculate exact fee-aware quote
            └─ @pm-amm/sdk → Solana devnet pm-AMM program
                                  └─ YES / NO outcome tokens
```

Program: `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`  
Collateral: devnet mUSDC `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ`

## Run locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```

## Safety

PulseCast currently runs on Solana devnet. Its burner-wallet secret is stored in the browser's local storage and must never be used for real funds. Test tokens have no value. The pm-AMM deployment is unaudited and uses authority-based resolution, as documented by the protocol.

## Next

- Track referral links to show users and volume attributable to each distributor.
- Add event-specific feeds for sports, creator launches, and live conferences.
- Let communities curate collections of existing pm-AMM markets.
- Add a sponsored-transaction relayer so the first trade remains available when public devnet faucets are depleted.
- Move to embedded mainnet wallets after the protocol's audit and authority hardening.
