/**
 * The testnet fee route (docs/PHASE3_SPEC.md §13, D6): pay for and submit a
 * passkey-authorized transaction, or a smart wallet's creation.
 *
 *   POST /api/tx/sponsor  { xdr }           a transaction the app built, with
 *                                            the wallet's entries passkey-signed
 *   POST /api/tx/sponsor  { func, auth[] }  smart-account-kit's wallet creation
 *     → { hash, successful, failure?, explorer, ledger?, wallet? }
 *
 * Only the host function and its authorization entries are taken from the
 * request. The route builds a new transaction from the fee account, checks
 * it against src/lib/sponsor.ts, simulates it with the signatures in place,
 * adds headroom, signs it with the fee key (`QUIETSTAY_FEE_SECRET`; on
 * mainnet too since D18) and submits it.
 * No session is needed: a wallet is created before it can sign in, and the
 * contract authorizes every call on its own. Each sponsored transaction
 * counts against the rate limits, whatever its outcome, and its fee, at its
 * most, against the day's XLM budget before it is sent (2026-11-28).
 */

import {
  Keypair,
  Operation,
  rpc,
  SorobanDataBuilder,
  TransactionBuilder,
  xdr,
  type Transaction,
} from "@stellar/stellar-sdk";

import { ConfigurationError, FEE_ACCOUNT, NETWORK_PASSPHRASE, feeSecret } from "@/lib/config";
import { explainSimulationFailure, invokedContract, readInventory, readIssuer, server, submit } from "@/lib/contract";
import { inclusionFee } from "@/lib/inclusion-fee";
import { countInWindow } from "@/lib/once-store";
import { serverAccount } from "@/lib/sep10";
import { assertFeeKeyIsolated, checkSponsored, LIMITS, MAX_FEE_STROOPS, SponsorRefusal, weekActedOn, type Checked } from "@/lib/sponsor";

export const dynamic = "force-dynamic";

let isolated: Promise<void> | null = null;

function feeKeypair(): Keypair {
  let kp: Keypair;
  try {
    kp = Keypair.fromSecret(feeSecret());
  } catch (error) {
    if (error instanceof ConfigurationError) throw error;
    throw new ConfigurationError("QUIETSTAY_FEE_SECRET is not a Stellar secret seed");
  }
  // The browser builds passkey transactions with the public fee account as
  // their source: a key for another account would pay for nothing it built.
  if (FEE_ACCOUNT && kp.publicKey() !== FEE_ACCOUNT) {
    throw new ConfigurationError("QUIETSTAY_FEE_SECRET is not the key of NEXT_PUBLIC_QUIETSTAY_FEE_ACCOUNT");
  }
  return kp;
}

function parseBody(body: { xdr?: unknown; func?: unknown; auth?: unknown }): {
  func: xdr.HostFunction;
  auth: xdr.SorobanAuthorizationEntry[];
} {
  if (typeof body.xdr === "string") {
    const tx = TransactionBuilder.fromXDR(body.xdr, NETWORK_PASSPHRASE) as Transaction;
    if (tx.operations.length !== 1 || tx.operations[0]!.type !== "invokeHostFunction") {
      throw new SponsorRefusal("exactly one InvokeHostFunction operation is sponsored", 400);
    }
    const op = tx.operations[0] as Operation.InvokeHostFunction;
    return { func: op.func, auth: op.auth ?? [] };
  }
  if (typeof body.func === "string" && Array.isArray(body.auth)) {
    return {
      func: xdr.HostFunction.fromXDR(body.func, "base64"),
      auth: body.auth.map((a) => xdr.SorobanAuthorizationEntry.fromXDR(String(a), "base64")),
    };
  }
  throw new SponsorRefusal("expected { xdr } or { func, auth }", 400);
}

async function rateLimit(ip: string, checked: Checked): Promise<void> {
  const wallet = checked.wallet;
  const creating = checked.kind === "wallet-deployment";
  const week = weekActedOn(checked.func);
  let counts: number[];
  try {
    counts = await Promise.all([
      countInWindow(`sponsor:ip:${ip}`, 3600),
      countInWindow("sponsor:all", 86_400),
      wallet ? countInWindow(`sponsor:wallet:${wallet}`, 86_400) : Promise.resolve(0),
      creating ? countInWindow(`sponsor:create:ip:${ip}`, 86_400) : Promise.resolve(0),
      creating ? countInWindow("sponsor:create:all", 86_400) : Promise.resolve(0),
      week !== null ? countInWindow(`sponsor:week:${week}`, 86_400) : Promise.resolve(0),
    ]);
  } catch {
    throw new SponsorRefusal("the rate-limit store cannot be reached, so nothing is sponsored", 503);
  }
  const [perIp, total, perWallet, createIp, createAll, perWeek] = counts as [number, number, number, number, number, number];
  if (perIp > LIMITS.perIpPerHour) throw new SponsorRefusal(`more than ${LIMITS.perIpPerHour} sponsored transactions from this address this hour`, 429);
  if (total > LIMITS.totalPerDay) throw new SponsorRefusal(`the daily limit of ${LIMITS.totalPerDay} sponsored transactions is reached`, 429);
  if (perWallet > LIMITS.perWalletPerDay) throw new SponsorRefusal(`more than ${LIMITS.perWalletPerDay} sponsored transactions for this wallet today`, 429);
  if (createIp > LIMITS.walletsPerIpPerDay) throw new SponsorRefusal(`more than ${LIMITS.walletsPerIpPerDay} passkey wallets created from this address today`, 429);
  if (createAll > LIMITS.walletsPerDay) throw new SponsorRefusal(`the daily limit of ${LIMITS.walletsPerDay} new passkey wallets is reached`, 429);
  if (perWeek > LIMITS.perWeekPerDay) throw new SponsorRefusal(`more than ${LIMITS.perWeekPerDay} listing changes or offers on week #${week} today`, 429);
}

/**
 * Count the fee, at its most, against the day's XLM budget before sending
 * (2026-11-28). Counted at the cap the transaction declares, not what it ends
 * up charging, so the budget is a bound the fee account cannot pass.
 */
async function spendBudget(stroops: bigint): Promise<void> {
  let spent: number;
  try {
    spent = await countInWindow("sponsor:stroops", 86_400, Number(stroops));
  } catch {
    throw new SponsorRefusal("the rate-limit store cannot be reached, so nothing is sponsored", 503);
  }
  if (spent > LIMITS.stroopsPerDay) {
    throw new SponsorRefusal(`the fee account's daily budget of ${LIMITS.stroopsPerDay / 10_000_000} XLM is spent; try again tomorrow`, 429);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const fee = feeKeypair();
    const feeAccount = fee.publicKey();
    isolated ??= (async () => {
      const [issuer, rows] = await Promise.all([readIssuer(), readInventory()]);
      assertFeeKeyIsolated(feeAccount, {
        issuer,
        signingKey: serverAccount(),
        holders: rows.flatMap((r) => r.right.holdings.map((h) => h.holder)),
      });
    })().catch((e) => {
      isolated = null;
      throw e;
    });
    await isolated;

    const { func, auth } = parseBody((await request.json()) as Record<string, unknown>);
    const checked = checkSponsored(func, auth, feeAccount);
    const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "local";
    await rateLimit(ip, checked);

    const account = await server.getAccount(feeAccount);
    // The network's current bid, not the minimum: a minimum bid waits out its
    // time bound when the Soroban lane is full (src/lib/inclusion-fee.ts).
    const tx = new TransactionBuilder(account, { fee: await inclusionFee(server), networkPassphrase: NETWORK_PASSPHRASE })
      .addOperation(Operation.invokeHostFunction({ func: checked.func, auth: checked.auth }))
      .setTimeout(120)
      .build();
    const sim = await server.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) {
      // Explained by the contract the failure started in: a USDC token error
      // must not be read as one of QuietStay's codes.
      return Response.json({ error: `the network refuses this transaction: ${explainSimulationFailure(sim, invokedContract(tx))}` }, { status: 400 });
    }
    const ok = sim as rpc.Api.SimulateTransactionSuccessResponse;
    // Headroom: a passkey signature was already in place for this simulation,
    // but resource estimates still move a little before inclusion.
    const data = ok.transactionData.build();
    data.resources().instructions(Math.ceil(data.resources().instructions() * 1.1));
    const resourceFee = (BigInt(ok.minResourceFee) * 115n) / 100n;
    data.resourceFee(xdr.Int64.fromString(resourceFee.toString()));
    const assembled = rpc
      .assembleTransaction(tx, { ...ok, minResourceFee: resourceFee.toString(), transactionData: new SorobanDataBuilder(data) })
      .build();
    // Only the authorizations the request carried, already signed. Assembling
    // from a simulation adds the ones a call still needs (found 2026-11-27: a
    // call with none was sent, to fail on chain at the fee account's cost),
    // and one for the source would be the fee account itself authorizing.
    const sent = (assembled.operations[0] as Operation.InvokeHostFunction).auth ?? [];
    const carried = checked.auth.map((a) => a.toXDR("base64"));
    if (sent.length !== carried.length || sent.some((a, i) => a.toXDR("base64") !== carried[i])) {
      return Response.json(
        { error: "this call needs authorizations the request does not carry (signed by the wallet); nothing was sent" },
        { status: 403 },
      );
    }
    if (BigInt(assembled.fee) > MAX_FEE_STROOPS) {
      return Response.json({ error: `the fee ${assembled.fee} exceeds the ${MAX_FEE_STROOPS}-stroop cap` }, { status: 403 });
    }
    await spendBudget(BigInt(assembled.fee));
    assembled.sign(fee);
    const result = await submit(assembled);
    let ledger: number | undefined;
    if (result.successful) {
      const got = await server.getTransaction(result.hash);
      if (got.status === rpc.Api.GetTransactionStatus.SUCCESS) ledger = got.ledger;
    }
    return Response.json({ ...result, ledger, kind: checked.kind, wallet: checked.wallet });
  } catch (error) {
    if (error instanceof SponsorRefusal) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof ConfigurationError) {
      return Response.json({ error: `this deployment does not sponsor transactions: ${error.message}` }, { status: 503 });
    }
    return Response.json({ error: error instanceof Error ? error.message : "could not sponsor this transaction" }, { status: 500 });
  }
}
