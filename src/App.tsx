import { useCallback, useEffect, useMemo, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import type { MarketAccount } from "@pm-amm/sdk";
import {
  Activity,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Copy,
  ExternalLink,
  Flame,
  LoaderCircle,
  Radio,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { MARKETS, type MarketConfig } from "./markets";
import { useBurnerWallet } from "./lib/useBurnerWallet";
import { marketState, quoteBuy } from "./lib/quotes";

type ChainMarket = MarketConfig & {
  account: MarketAccount | null;
  actions: number;
};

type TradeState = {
  market: ChainMarket;
  side: "yes" | "no";
} | null;

const amounts = [5, 10, 25, 50];

function shortKey(value: string) {
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

function timeLeft(seconds: number) {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  return days > 0 ? `${days}d ${hours}h` : `${hours}h`;
}

function App() {
  const { client, connection, publicKey, balances, status, error, refresh } = useBurnerWallet();
  const [chainMarkets, setChainMarkets] = useState<ChainMarket[]>(
    MARKETS.map((market) => ({ ...market, account: null, actions: 0 })),
  );
  const [trade, setTrade] = useState<TradeState>(null);
  const [amount, setAmount] = useState(10);
  const [tradeStatus, setTradeStatus] = useState<"idle" | "signing" | "confirmed" | "error">("idle");
  const [tradeError, setTradeError] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const gasReady = (balances?.sol ?? 0) >= 0.0005;

  const loadMarkets = useCallback(async () => {
    if (!client || MARKETS.length === 0) return;
    const loaded = await Promise.all(
      MARKETS.map(async (market) => {
        const pda = new PublicKey(market.pda);
        const [account, signatures] = await Promise.all([
          client.fetchMarket(pda),
          connection.getSignaturesForAddress(pda, { limit: 100 }).catch(() => []),
        ]);
        return { ...market, account, actions: Math.max(0, signatures.length - 1) };
      }),
    );
    setChainMarkets(loaded);
  }, [client, connection]);

  useEffect(() => {
    void loadMarkets();
    const timer = window.setInterval(() => void loadMarkets(), 20_000);
    return () => window.clearInterval(timer);
  }, [loadMarkets]);

  const totalActions = useMemo(
    () => chainMarkets.reduce((sum, market) => sum + market.actions, 0),
    [chainMarkets],
  );

  async function submitTrade() {
    if (!client || !trade?.market.account) return;
    setTradeStatus("signing");
    setTradeError(null);
    setSignature(null);
    try {
      const amountMicro = amount * 1_000_000;
      const quote = quoteBuy(trade.market.account, trade.side, amountMicro);
      const tx = await client.send.swap(
        new PublicKey(trade.market.pda),
        quote.direction,
        amountMicro,
        quote.minOutput,
      );
      setSignature(tx);
      setTradeStatus("confirmed");
      await Promise.all([refresh(), loadMarkets()]);
    } catch (cause) {
      setTradeStatus("error");
      setTradeError(cause instanceof Error ? cause.message : "Trade failed. Please try again.");
    }
  }

  async function shareMarket(market: MarketConfig) {
    const url = `${window.location.origin}${window.location.pathname}?market=${market.id}`;
    if (navigator.share) {
      await navigator.share({ title: market.question, text: "Trade this hunch on PulseCast", url });
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(market.id);
      window.setTimeout(() => setCopied(null), 1600);
    }
  }

  async function copyWallet() {
    if (!publicKey) return;
    await navigator.clipboard.writeText(publicKey.toBase58());
    setCopied("wallet");
    window.setTimeout(() => setCopied(null), 1600);
  }

  function openTrade(market: ChainMarket, side: "yes" | "no") {
    setAmount(10);
    setTradeStatus("idle");
    setTradeError(null);
    setSignature(null);
    setTrade({ market, side });
  }

  const walletLabel = status === "ready"
    ? `${balances?.usdc.toFixed(0) ?? "—"} mUSDC${gasReady ? "" : " · gas needed"}`
    : status === "error"
      ? "Faucet paused"
      : "Setting up wallet";

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="topbar">
        <a className="brand" href="#top" aria-label="PulseCast home">
          <span className="brand-mark"><Activity size={20} strokeWidth={2.7} /></span>
          <span>PulseCast</span>
        </a>
        <div className="header-actions">
          <span className="network-pill"><span className="live-dot" /> Solana devnet</span>
          <button className="wallet-pill" type="button" title={publicKey?.toBase58()}>
            <WalletCards size={16} />
            <span>{walletLabel}</span>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="eyebrow"><Sparkles size={15} /> Powered by PREDICT pm-AMM</div>
          <h1>Put your hunch<br /><span>on-chain.</span></h1>
          <p className="hero-copy">
            Real prediction markets, zero wallet setup. Pick a side and make your call in under 30 seconds.
          </p>
          <a className="primary-cta" href="#markets">Trade a live market <ChevronRight size={18} /></a>

          <div className="proof-strip" aria-label="Product highlights">
            <div><strong>{chainMarkets.length || 3}</strong><span>live markets</span></div>
            <div><strong>{totalActions}</strong><span>on-chain actions</span></div>
            <div><strong>&lt;30s</strong><span>to first trade</span></div>
          </div>
        </section>

        <section className="market-section" id="markets">
          <div className="section-heading">
            <div>
              <p className="section-kicker"><Radio size={15} /> Live now</p>
              <h2>What does the crowd know?</h2>
            </div>
            <span className="refresh-note">Prices refresh every 20 seconds</span>
          </div>

          {MARKETS.length === 0 ? (
            <div className="empty-state"><LoaderCircle className="spin" /> Markets are being seeded on devnet.</div>
          ) : (
            <div className="market-grid">
              {chainMarkets.map((market, index) => {
                const state = market.account ? marketState(market.account) : null;
                const yes = Math.round((state?.price ?? [0.58, 0.71, 0.46][index] ?? 0.5) * 100);
                const no = 100 - yes;
                return (
                  <article className="market-card" key={market.id} id={`market-${market.id}`}>
                    <div className="card-topline">
                      <span className="market-kicker"><Flame size={14} /> {market.kicker}</span>
                      <button className="icon-button" type="button" onClick={() => void shareMarket(market)} aria-label="Share market">
                        {copied === market.id ? <Check size={17} /> : <Share2 size={17} />}
                      </button>
                    </div>
                    <h3>{market.question}</h3>
                    <p className="market-detail">{market.detail}</p>

                    <div className="probability-row">
                      <span><b>{yes}%</b> YES</span>
                      <span><b>{no}%</b> NO</span>
                    </div>
                    <div className="probability-bar" aria-label={`${yes}% yes, ${no}% no`}>
                      <span style={{ width: `${yes}%` }} />
                    </div>

                    <div className="trade-buttons">
                      <button className="yes-button" type="button" onClick={() => openTrade(market, "yes")} disabled={!market.account || status !== "ready" || !gasReady}>
                        Buy YES <span>{yes}¢</span>
                      </button>
                      <button className="no-button" type="button" onClick={() => openTrade(market, "no")} disabled={!market.account || status !== "ready" || !gasReady}>
                        Buy NO <span>{no}¢</span>
                      </button>
                    </div>

                    <div className="card-meta">
                      <span><Clock3 size={14} /> {state ? timeLeft(state.secondsLeft) : market.closes}</span>
                      <a href={`https://solscan.io/account/${market.pda}?cluster=devnet`} target="_blank" rel="noreferrer">
                        {market.actions} actions <ExternalLink size={13} />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {status === "ready" && !gasReady && publicKey && (
            <div className="gas-banner" role="status">
              <div>
                <strong>Devnet gas reserve is recharging</strong>
                <p>Your 1,000 mUSDC is ready. Add a small amount of devnet SOL to enable trades while the PREDICT faucet's gas reserve is depleted.</p>
              </div>
              <div className="gas-actions">
                <button type="button" onClick={() => void copyWallet()}>
                  {copied === "wallet" ? <Check size={16} /> : <Copy size={16} />}
                  {copied === "wallet" ? "Address copied" : "Copy wallet address"}
                </button>
                <a href="https://faucet.solana.com" target="_blank" rel="noreferrer">Open SOL faucet <ExternalLink size={14} /></a>
              </div>
            </div>
          )}

          {error && <p className="inline-error">Devnet wallet setup: {error}</p>}
        </section>

        <section className="how-it-works">
          <div className="section-heading centered">
            <p className="section-kicker"><CircleDollarSign size={15} /> Built for outcome markets</p>
            <h2>Prediction markets without the friction</h2>
          </div>
          <div className="feature-grid">
            <article><span><WalletCards /></span><h3>No wallet required</h3><p>A funded devnet wallet is created in your browser. No extensions, popups, or setup.</p></article>
            <article><span><Activity /></span><h3>Prices that adapt</h3><p>PREDICT's pm-AMM concentrates liquidity where outcome markets need it most.</p></article>
            <article><span><ShieldCheck /></span><h3>Provably on-chain</h3><p>Every trade settles through the open-source pm-AMM program on Solana.</p></article>
          </div>
        </section>

        <section className="pmamm-story">
          <div>
            <p className="section-kicker">Why pm-AMM</p>
            <h2>Liquidity designed for uncertainty.</h2>
          </div>
          <p>
            Generic AMMs lose liquidity unevenly as outcomes become certain. pm-AMM uses a time-decaying curve built specifically for YES/NO tokens—giving PulseCast useful pricing from the first hunch to the final result.
          </p>
          <a href="https://predict-pm-amm.dev" target="_blank" rel="noreferrer">Explore the protocol <ExternalLink size={15} /></a>
        </section>
      </main>

      <footer>
        <a className="brand" href="#top"><span className="brand-mark"><Activity size={18} /></span><span>PulseCast</span></a>
        <p>Built for the Solana Perps &amp; Prediction Markets Hackathon.</p>
        <span>Devnet only · Test tokens have no value</span>
      </footer>

      {trade && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.currentTarget === event.target && setTrade(null)}>
          <section className="trade-modal" role="dialog" aria-modal="true" aria-labelledby="trade-title">
            <button className="modal-close" type="button" onClick={() => setTrade(null)} aria-label="Close"><X /></button>
            {tradeStatus === "confirmed" ? (
              <div className="success-state">
                <span className="success-icon"><Check /></span>
                <p className="section-kicker">Trade confirmed</p>
                <h2>Your hunch is on-chain.</h2>
                <p>You bought {trade.side.toUpperCase()} on Solana devnet. Share the market and see who agrees.</p>
                {signature && <a href={`https://solscan.io/tx/${signature}?cluster=devnet`} target="_blank" rel="noreferrer">View transaction <ExternalLink size={15} /></a>}
                <button className="share-confirm" type="button" onClick={() => void shareMarket(trade.market)}><Share2 size={17} /> Share this market</button>
              </div>
            ) : (
              <>
                <p className="section-kicker">Buy {trade.side.toUpperCase()}</p>
                <h2 id="trade-title">{trade.market.question}</h2>
                <div className="amount-header"><span>Your position</span><span>Balance: {balances?.usdc.toFixed(2) ?? "—"} mUSDC</span></div>
                <div className="amount-grid">
                  {amounts.map((value) => <button className={amount === value ? "selected" : ""} type="button" key={value} onClick={() => setAmount(value)}>{value}</button>)}
                </div>
                <div className="trade-summary">
                  <span>Side</span><strong className={trade.side}>{trade.side.toUpperCase()}</strong>
                  <span>Spend</span><strong>{amount} mUSDC</strong>
                  <span>Network</span><strong>Solana devnet</strong>
                </div>
                <button className={`confirm-button ${trade.side}`} type="button" onClick={() => void submitTrade()} disabled={tradeStatus === "signing"}>
                  {tradeStatus === "signing" ? <><LoaderCircle className="spin" /> Confirming on Solana</> : <>Confirm {trade.side.toUpperCase()} for {amount} mUSDC</>}
                </button>
                {tradeError && <p className="inline-error">{tradeError}</p>}
                <p className="fine-print"><ShieldCheck size={14} /> Signed automatically by your local devnet wallet. No real funds.</p>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
