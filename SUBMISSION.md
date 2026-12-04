# Hackathon submission copy

## Name

PulseCast

## One-liner

Put your hunch on-chain in under 30 seconds—no wallet setup required.

## Description

PulseCast is the consumer acquisition layer for prediction markets on Solana. It turns live PREDICT pm-AMM pools into simple, shareable market cards. A first-time visitor gets a browser-local devnet wallet and test funds automatically, sees the current crowd probability, and can buy YES or NO in one confirmation.

The pm-AMM is central to every product action: PulseCast reads its time-adjusted reserves, calculates fee-aware quotes, and submits real swaps through the protocol's TypeScript SDK. The app also shows on-chain activity and direct Solscan proof for each market.

The product addresses the largest growth constraint for prediction markets: distribution friction. Communities should be able to share a question where their audience already is, without asking each new user to install a wallet, switch networks, or understand order books.

## Why now

Prediction markets are becoming a mainstream information primitive, while Solana makes low-value, high-frequency consumer interactions viable. PREDICT supplies the missing open liquidity engine; PulseCast supplies the onboarding and distribution surface.

## What was built during the hackathon

- Responsive React trading app.
- Browser-local burner-wallet onboarding.
- PREDICT faucet integration.
- Live pm-AMM account reads and probability display.
- Exact time-adjusted, fee-aware swap quotes.
- Real YES and NO swaps using `@pm-amm/sdk`.
- On-chain activity counts and explorer proof.
- Shareable market links.

## Bounty fit

PulseCast cannot function without the pm-AMM. It uses the protocol as its live market inventory, price discovery system, outcome-token issuer, swap engine, and settlement layer. This is a product on top of the protocol—not a side widget or mock integration.

## Verified on-chain result

The production app completed a 5 mUSDC `usdcToYes` swap on the live hackathon-submissions market. The trade moved YES from 62% to 66%, increased the market's observed action count from 1 to 2, and reduced the demo wallet balance from 2,000 to 1,995 mUSDC.

- Transaction: https://solscan.io/tx/9whXbChFxYLQwqRgNwHgM4ueRf5YZeB3xdMjgAPoZyuiTGhPtXRVFnVxPDvwWPhgy1HVhsqqgYW8D5FxCFX13kU?cluster=devnet
- Market: https://solscan.io/account/FRaSd1ytpi5WDZDvQ4yc6VZ9zMnefkzn4cdAXpS3qBDB?cluster=devnet

## Links

- Live app: https://pulsecast-solana.kishag212.chatgpt.site
- Source: https://github.com/kishag212/pulsecast-solana
- Protocol: https://predict-pm-amm.dev
- Program: https://solscan.io/account/GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y?cluster=devnet
