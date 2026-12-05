/**
 * The inclusion fee to bid on a Soroban transaction (2026-12-05).
 *
 * Every transaction the app builds for sending bid the minimum, 100 stroops.
 * When the Soroban lane is full the network takes the higher bids first, and a
 * minimum bid waits until its time bound passes: a passkey's transaction
 * "did not settle in time" while the network's Soroban inclusion fees stood at
 * 200 stroops (p50 to p99). The bid now follows the network: twice the p90 of
 * recent Soroban inclusion fees, at least 100 and at most 10,000 stroops
 * (0.001 XLM). The resource fee is separate and comes from simulation; the
 * fee route's per-transaction cap still applies to the total.
 *
 * Isomorphic: it takes the RPC client it is given, so the browser and the
 * server each use their own.
 */

export const MIN_INCLUSION_FEE = 100;
export const MAX_INCLUSION_FEE = 10_000;
/** Bid when the network's fee statistics cannot be read. */
export const FALLBACK_INCLUSION_FEE = 1_000;

type FeeStatsSource = {
  getFeeStats(): Promise<{ sorobanInclusionFee: { p90: string } }>;
};

/** The bid for a given p90, as a string for `TransactionBuilder`'s `fee`. */
export function inclusionFeeFor(p90: string | number): string {
  const n = Number(p90);
  if (!Number.isFinite(n) || n <= 0) return String(FALLBACK_INCLUSION_FEE);
  return String(Math.min(MAX_INCLUSION_FEE, Math.max(MIN_INCLUSION_FEE, Math.ceil(n * 2))));
}

/** The bid for the network as it is now; the fallback if it cannot be read. */
export async function inclusionFee(server: FeeStatsSource): Promise<string> {
  try {
    const stats = await server.getFeeStats();
    return inclusionFeeFor(stats.sorobanInclusionFee.p90);
  } catch {
    return String(FALLBACK_INCLUSION_FEE);
  }
}
