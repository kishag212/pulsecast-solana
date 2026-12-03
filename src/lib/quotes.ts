import type { MarketAccount, SwapDirection } from "@pm-amm/sdk";
import { capitalPhi, i80f48ToNumber, phi } from "@pm-amm/sdk/math";

const FEE_BPS = 200;
const Z_CLAMP = 5.9;

export function marketState(market: MarketAccount, now = Math.floor(Date.now() / 1000)) {
  const endTs = market.endTs.toNumber();
  const lZero = i80f48ToNumber(market.lZero);
  const secondsLeft = Math.max(endTs - now, 0);
  const lEff = lZero * Math.sqrt(Math.max(secondsLeft, 1));
  const lLast = lZero * Math.sqrt(Math.max(endTs - market.lastAccrualTs.toNumber(), 1));
  const scale = lLast > 0 ? lEff / lLast : 0;
  const x = i80f48ToNumber(market.reserveYes) * scale;
  const y = i80f48ToNumber(market.reserveNo) * scale;
  const price = lEff > 0 ? capitalPhi((y - x) / lEff) : 0.5;
  return { x, y, lEff, price, secondsLeft };
}

const base = (u: number) => u * capitalPhi(u) + phi(u);

function solveU(fn: (u: number) => number, target: number, increasing: boolean) {
  let lo = -40;
  let hi = 40;
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + hi) / 2;
    const value = fn(mid);
    if (increasing ? value < target : value > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const xFromY = (y: number, l: number) => y - l * solveU(base, y / l, true);
const yFromX = (x: number, l: number) => {
  const u = solveU((value) => base(value) - value, x / l, false);
  return x + u * l;
};

function curveOut(market: MarketAccount, direction: SwapDirection, input: number) {
  const { x, y, lEff: l } = marketState(market);
  if (direction === "usdcToYes") return input + (x - xFromY(y + input, l));
  if (direction === "usdcToNo") return input + (y - yFromX(x + input, l));
  const z = Math.max(-Z_CLAMP, Math.min(Z_CLAMP, (y - x) / l));
  return direction === "yesToUsdc" ? y - l * base(z) : x - l * (base(z) - z);
}

export function quoteBuy(market: MarketAccount, side: "yes" | "no", amountMicro: number) {
  const direction: SwapDirection = side === "yes" ? "usdcToYes" : "usdcToNo";
  const fee = Math.floor((amountMicro * FEE_BPS) / 10_000);
  const out = Math.max(Math.floor(curveOut(market, direction, amountMicro - fee)), 0);
  return { direction, out, minOutput: Math.floor(out * 0.99), fee };
}
