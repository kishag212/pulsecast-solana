export type MarketConfig = {
  id: string;
  pda: string;
  question: string;
  kicker: string;
  detail: string;
  closes: string;
};

export const MARKETS: MarketConfig[] = [
  {
    id: "submissions-150",
    pda: "FRaSd1ytpi5WDZDvQ4yc6VZ9zMnefkzn4cdAXpS3qBDB",
    question: "Will this hackathon reach 150 project submissions?",
    kicker: "Hackathon · Live",
    detail: "Resolves YES if the Solana Perps & Prediction Markets hackathon reaches 150 submitted projects.",
    closes: "Dec 6",
  },
  {
    id: "sol-75",
    pda: "FZ6xq82MpNRekJg5b1MiZWjs3SosjV43wws3fLPuiPmV",
    question: "Will SOL trade above $75 on December 8?",
    kicker: "Crypto · Dec 8",
    detail: "A liquid short-horizon market on SOL crossing $75 before the hackathon submission deadline.",
    closes: "Dec 8",
  },
  {
    id: "btc-62k",
    pda: "J4nJ66vwLBhvTYdiPhF3V5Tijm4XTCBoZBXcJvqB6PhV",
    question: "Will BTC trade above $62,000 on December 8?",
    kicker: "Crypto · Dec 8",
    detail: "Trade the crowd's probability for BTC finishing above $62,000 on hackathon deadline day.",
    closes: "Dec 8",
  },
];
