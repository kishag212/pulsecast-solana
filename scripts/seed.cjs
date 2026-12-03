// Creates PulseCast's three canonical markets on Solana devnet.
// The generated authority is stored locally and ignored by git.
const fs = require("fs");
const { AnchorProvider, Wallet } = require("@anchor-lang/core");
const { PmAmmClient } = require("@pm-amm/sdk");
const { getAssociatedTokenAddressSync } = require("@solana/spl-token");
const { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey } = require("@solana/web3.js");

const RPC = "https://api.devnet.solana.com";
const FAUCET = "https://pm-amm-devnet.vercel.app/api/faucet";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
const WALLET_FILE = "./devnet-wallet.json";

const definitions = [
  {
    id: "sol-250",
    name: "Will SOL close above $250 at the hackathon deadline?",
    question: "Will SOL close above $250 at the hackathon deadline?",
    kicker: "Crypto · Dec 8",
    detail: "Resolves YES if the SOL/USD spot price is above $250 at 4:00 PM ET on Dec 8, 2026.",
    closes: "Dec 8 · 4 PM ET",
    initialPriceBps: 4200,
  },
  {
    id: "submissions-150",
    name: "Will this hackathon reach 150 submissions by close?",
    question: "Will this hackathon reach 150 submissions by close?",
    kicker: "Hackathon · Live",
    detail: "Resolves YES if the official Solana hackathon page shows at least 150 submissions at close.",
    closes: "Dec 8 · 4 PM ET",
    initialPriceBps: 6800,
  },
  {
    id: "prediction-wins",
    name: "Will a prediction market project win first place?",
    question: "Will a prediction market project win first place?",
    kicker: "Builders · Finals",
    detail: "Resolves YES if the first-place main-track winner is primarily a prediction-market product.",
    closes: "Winner announcement",
    initialPriceBps: 5500,
  },
];

function loadWallet() {
  if (fs.existsSync(WALLET_FILE)) {
    return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"))));
  }
  const keypair = Keypair.generate();
  fs.writeFileSync(WALLET_FILE, JSON.stringify(Array.from(keypair.secretKey)));
  return keypair;
}

async function usdcBalance(connection, owner) {
  const ata = getAssociatedTokenAddressSync(USDC_MINT, owner);
  return connection.getTokenAccountBalance(ata).then((result) => Number(result.value.uiAmount ?? 0)).catch(() => 0);
}

async function ensureFunds(connection, owner) {
  const [sol, usdc] = await Promise.all([connection.getBalance(owner), usdcBalance(connection, owner)]);
  if (sol >= .15 * LAMPORTS_PER_SOL && usdc >= 350) return;
  const response = await fetch(FAUCET, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ wallet: owner.toBase58() }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(`Faucet ${response.status}: ${body.error}`);
  await connection.confirmTransaction(body.signature, "confirmed");
}

async function main() {
  const connection = new Connection(RPC, "confirmed");
  const keypair = loadWallet();
  console.log(`Authority ${keypair.publicKey.toBase58()}`);
  await ensureFunds(connection, keypair.publicKey);

  const provider = new AnchorProvider(connection, new Wallet(keypair), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);
  const deadline = Math.floor(Date.UTC(2026, 11, 15, 22, 0, 0) / 1000);
  const durationSecs = Math.max(300, deadline - Math.floor(Date.now() / 1000));
  const results = [];

  for (const definition of definitions) {
    const created = await client.send.createMarket({
      name: definition.name,
      durationSecs,
      initialPriceBps: definition.initialPriceBps,
      depositUsdc: 100,
    });
    results.push({ ...definition, marketId: created.marketId, pda: created.marketPda });
    console.log(`${definition.id} ${created.marketId} ${created.marketPda}`);
  }

  console.log("\nMARKET_CONFIG_JSON");
  console.log(JSON.stringify(results, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
