import { useCallback, useEffect, useMemo, useState } from "react";
import { Connection, type Keypair } from "@solana/web3.js";
import type { PmAmmClient } from "@pm-amm/sdk";
import {
  DEVNET,
  type Balances,
  createBurnerClient,
  ensureFunded,
  getBalances,
  loadOrCreateBurner,
} from "./burner";

export type BurnerStatus = "loading" | "funding" | "ready" | "error";

export function useBurnerWallet() {
  const connection = useMemo(() => new Connection(DEVNET.rpc, "confirmed"), []);
  const [keypair, setKeypair] = useState<Keypair | null>(null);
  const [balances, setBalances] = useState<Balances | null>(null);
  const [status, setStatus] = useState<BurnerStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setKeypair(loadOrCreateBurner()), []);

  const client: PmAmmClient | null = useMemo(
    () => (keypair ? createBurnerClient(connection, keypair) : null),
    [connection, keypair],
  );

  useEffect(() => {
    if (!keypair) return;
    let active = true;
    setStatus("funding");
    ensureFunded(connection, keypair.publicKey)
      .then((next) => {
        if (!active) return;
        setBalances(next);
        setError(null);
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : String(cause));
        setStatus("error");
      });
    return () => { active = false; };
  }, [connection, keypair]);

  const refresh = useCallback(async () => {
    if (keypair) setBalances(await getBalances(connection, keypair.publicKey));
  }, [connection, keypair]);

  return {
    client,
    connection,
    publicKey: keypair?.publicKey ?? null,
    balances,
    status,
    error,
    refresh,
  };
}
