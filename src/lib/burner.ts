import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  Transaction,
  VersionedTransaction,
} from "@solana/web3.js";
import { AnchorProvider } from "@anchor-lang/core";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { PmAmmClient } from "@pm-amm/sdk";
import bs58 from "bs58";

export const DEVNET = {
  rpc: "https://api.devnet.solana.com",
  programId: new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y"),
  usdcMint: new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ"),
  faucetUrl: "https://pm-amm-devnet.vercel.app/api/faucet",
};

const STORAGE_KEY = "pulsecast-devnet-burner";

export type Balances = { sol: number; usdc: number };

export function loadOrCreateBurner(): Keypair {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return Keypair.fromSecretKey(bs58.decode(saved));
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
  const keypair = Keypair.generate();
  localStorage.setItem(STORAGE_KEY, bs58.encode(keypair.secretKey));
  return keypair;
}

export async function getBalances(connection: Connection, owner: PublicKey): Promise<Balances> {
  const ata = getAssociatedTokenAddressSync(DEVNET.usdcMint, owner);
  const [lamports, usdc] = await Promise.all([
    connection.getBalance(owner),
    connection.getTokenAccountBalance(ata).then((b) => Number(b.value.uiAmount ?? 0)).catch(() => 0),
  ]);
  return { sol: lamports / LAMPORTS_PER_SOL, usdc };
}

export async function ensureFunded(connection: Connection, owner: PublicKey) {
  const before = await getBalances(connection, owner);
  if (before.sol >= 0.003 && before.usdc >= 10) return before;
  const response = await fetch(DEVNET.faucetUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ wallet: owner.toBase58(), role: "player" }),
  });
  const body = await response.json();
  if (!response.ok) {
    if (before.sol > 0 && before.usdc > 0) return before;
    throw new Error(body.error ?? "The devnet faucet is temporarily unavailable.");
  }
  await connection.confirmTransaction(body.signature, "confirmed");
  return getBalances(connection, owner);
}

function keypairWallet(keypair: Keypair) {
  const sign = <T extends Transaction | VersionedTransaction>(transaction: T): T => {
    if (transaction instanceof VersionedTransaction) transaction.sign([keypair]);
    else transaction.partialSign(keypair);
    return transaction;
  };
  return {
    publicKey: keypair.publicKey,
    payer: keypair,
    signTransaction: async <T extends Transaction | VersionedTransaction>(tx: T) => sign(tx),
    signAllTransactions: async <T extends Transaction | VersionedTransaction>(txs: T[]) => txs.map(sign),
  };
}

export function createBurnerClient(connection: Connection, keypair: Keypair): PmAmmClient {
  const provider = new AnchorProvider(connection, keypairWallet(keypair), { commitment: "confirmed" });
  return PmAmmClient.fromProvider(provider, DEVNET.programId, DEVNET.usdcMint);
}
