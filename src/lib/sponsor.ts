/**
 * The testnet fee route's policy (docs/PHASE3_SPEC.md §13, decision D6).
 *
 * A smart wallet cannot be a transaction's source, so the builder-controlled
 * fee account (`qs-fee-testnet`) pays. This file decides what it will pay
 * for. `/api/tx/sponsor` applies it, then signs and submits.
 *
 * The route never signs what the client built. It takes only the host
 * function and its authorization entries, and builds a new transaction from
 * the fee account with its current sequence number. So the client controls
 * neither the source nor the fee nor the time bounds.
 *
 * Refused, unless every rule holds:
 * - the deployment's own network only (testnet, or mainnet since D18,
 *   2026-11-27), and only where a fee key is set (`QUIETSTAY_FEE_SECRET`);
 * - the host function is either
 *   - a call to the QuietStay rights contract (any function: the contract
 *     does its own authorization), or
 *   - the creation of a smart wallet: `CreateContractV2` of the pinned
 *     OpenZeppelin account WASM `c514d35e…`;
 * - every authorization entry's call tree stays inside the rights contract
 *   (or is that same wallet creation). The one exception (Step 3, spec §13,
 *   D12): directly under a rights-contract call, the wallet may authorize the
 *   fixed USDC contract's `approve` with the rights contract as spender, which
 *   is how an offer sets its allowance. No other USDC function, no other
 *   spender, and no USDC call at the top of a tree;
 * - the fee account appears nowhere but as source: not as an authorizing
 *   address, and not in any argument;
 * - the transaction sent carries exactly the authorizations the request
 *   did (the route, 2026-11-27): a call that needs one it lacks is refused
 *   before sending, rather than sent to fail on chain at the fee account's
 *   cost, and none can be the fee account's own as the source;
 * - the fee is at most 1 XLM on testnet, 0.5 XLM on mainnet;
 * - rate limits: 10 per IP per hour, 20 per smart wallet per day, 300 per day
 *   in total on testnet; 100, 200 and 1000 on mainnet (raised 2026-12-05 for
 *   the pilot, from 10, 10 and 50: every attempt counts, and the public RPC's
 *   429s were using them up). Kept in the deployment's store. If the store
 *   cannot be reached, the route refuses rather than run unlimited;
 * - and, against someone draining the fee account (2026-11-28):
 *   - a daily XLM budget: the fees of the day's sponsored transactions,
 *     counted at their most before each is sent, never pass 20 XLM on
 *     mainnet (100 on testnet; mainnet was 5 until 2026-12-05). This is the
 *     bound that holds whatever else is tried: the account can lose at most
 *     that in a day, and never more than it holds;
 *   - wallet creation, open to anyone and the costliest call, is limited on
 *     its own: 100 per IP and 100 in all a day on mainnet (was 2 and 10
 *     until 2026-12-05; 5 and 100 on testnet);
 *   - listing, unlisting, rental offers and record requests on one week: at
 *     most 100 a day on mainnet (was 6; 20 on testnet), so a week cannot be put up and
 *     taken down over and over. A call the contract would refuse (listing a
 *     week one does not hold, for one) fails its simulation and is never
 *     sent, so it costs nothing.
 *
 * The fee key has no other role. `assertFeeKeyIsolated` refuses to run if the
 * fee address is the issuer, the SEP-10/SEP-45 signing key, or a holder of
 * any right. `scripts/check-fee-account.ts` checks the same on chain.
 */

import { Address, hash, StrKey, xdr } from "@stellar/stellar-sdk";

import { CONTRACT_ID, IS_MAINNET, NETWORK_PASSPHRASE, SMART_ACCOUNT_WASM_HASH, USDC_CONTRACT_ID } from "./config";

export const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";
/** Lower on mainnet, where the fee account's few XLM are real (D18). */
export const LIMITS = IS_MAINNET
  ? ({
      // Raised 2026-12-05 for the pilot (see the header).
      perIpPerHour: 100,
      perWalletPerDay: 200,
      totalPerDay: 1000,
      maxFeeStroops: 5_000_000n,
      stroopsPerDay: 200_000_000,
      walletsPerIpPerDay: 100,
      walletsPerDay: 100,
      perWeekPerDay: 100,
    } as const)
  : ({
      perIpPerHour: 10,
      perWalletPerDay: 20,
      totalPerDay: 300,
      maxFeeStroops: 10_000_000n,
      stroopsPerDay: 1_000_000_000,
      walletsPerIpPerDay: 5,
      walletsPerDay: 100,
      perWeekPerDay: 20,
    } as const);
export const MAX_FEE_STROOPS = LIMITS.maxFeeStroops;

/** The rights-contract functions whose second argument is the week (right id) they act on. */
const WEEK_CALLS = new Set(["list", "unlist", "create_rental_offer", "request_record"]);

/**
 * The week a sponsored call acts on, for the per-week limit: `list`, `unlist`,
 * `create_rental_offer` and `request_record` name it as their second
 * argument. `null` for any other call.
 */
export function weekActedOn(func: xdr.HostFunction): number | null {
  if (func.switch().name !== "hostFunctionTypeInvokeContract") return null;
  const c = func.invokeContract();
  if (!WEEK_CALLS.has(c.functionName().toString())) return null;
  const id = c.args()[1];
  if (!id || id.switch().name !== "scvU64") return null;
  return Number(id.u64().toBigInt());
}

export class SponsorRefusal extends Error {
  constructor(
    message: string,
    readonly status = 403,
  ) {
    super(message);
    this.name = "SponsorRefusal";
  }
}

export type SponsoredKind = "call" | "wallet-deployment";

export interface Checked {
  kind: SponsoredKind;
  func: xdr.HostFunction;
  auth: xdr.SorobanAuthorizationEntry[];
  /** The smart wallet the transaction is for: the authorizing C… address, or the one being created. */
  wallet: string | null;
}

/** Every Address inside a value, depth first. */
function addressesIn(v: xdr.ScVal, out: string[] = []): string[] {
  switch (v.switch().name) {
    case "scvAddress":
      out.push(Address.fromScAddress(v.address()).toString());
      break;
    case "scvVec":
      for (const x of v.vec() ?? []) addressesIn(x, out);
      break;
    case "scvMap":
      for (const e of v.map() ?? []) {
        addressesIn(e.key(), out);
        addressesIn(e.val(), out);
      }
      break;
  }
  return out;
}

/** The address of a contract created from `preimage` on this network. */
export function createdContractId(preimage: xdr.ContractIdPreimage): string {
  const id = hash(
    xdr.HashIdPreimage.envelopeTypeContractId(
      new xdr.HashIdPreimageContractId({ networkId: hash(Buffer.from(NETWORK_PASSPHRASE)), contractIdPreimage: preimage }),
    ).toXDR(),
  );
  return StrKey.encodeContract(id);
}

function isWalletCreation(args: xdr.CreateContractArgsV2): boolean {
  const exe = args.executable();
  return exe.switch().name === "contractExecutableWasm" && Buffer.from(exe.wasmHash()).toString("hex") === SMART_ACCOUNT_WASM_HASH;
}

/**
 * The offer's allowance: `USDC.approve(from, CONTRACT_ID, amount, expiration)`,
 * directly under a rights-contract call. Its `from` is the authorizing wallet,
 * whose auth the token itself requires.
 */
function isOfferAllowance(c: xdr.InvokeContractArgs, parentIsRights: boolean): boolean {
  if (!parentIsRights) return false;
  if (Address.fromScAddress(c.contractAddress()).toString() !== USDC_CONTRACT_ID) return false;
  if (c.functionName().toString() !== "approve") return false;
  const spender = c.args()[1];
  return spender !== undefined && spender.switch().name === "scvAddress" &&
    Address.fromScAddress(spender.address()).toString() === CONTRACT_ID;
}

function checkInvocation(inv: xdr.SorobanAuthorizedInvocation, feeAccount: string, parentIsRights = false): void {
  const f = inv.function();
  let isRights = false;
  switch (f.switch().name) {
    case "sorobanAuthorizedFunctionTypeContractFn": {
      const c = f.contractFn();
      const target = Address.fromScAddress(c.contractAddress()).toString();
      if (target === CONTRACT_ID) {
        isRights = true;
      } else if (!isOfferAllowance(c, parentIsRights)) {
        throw new SponsorRefusal(
          target === USDC_CONTRACT_ID
            ? "the only USDC call sponsored is an offer's approve, with the rights contract as spender"
            : "an authorization reaches a contract other than QuietStay's",
        );
      }
      for (const a of c.args()) {
        if (addressesIn(a).includes(feeAccount)) throw new SponsorRefusal("the fee account appears in an argument");
      }
      break;
    }
    case "sorobanAuthorizedFunctionTypeCreateContractV2HostFn":
      if (!isWalletCreation(f.createContractV2HostFn())) throw new SponsorRefusal("an authorization creates a contract other than a smart wallet");
      break;
    default:
      throw new SponsorRefusal(`an authorization of kind ${f.switch().name} is not sponsored`);
  }
  for (const sub of inv.subInvocations()) checkInvocation(sub, feeAccount, isRights);
}

/** Apply the rules above to a host function and its authorization entries. */
export function checkSponsored(
  func: xdr.HostFunction,
  auth: xdr.SorobanAuthorizationEntry[],
  feeAccount: string,
  networkPassphrase: string = NETWORK_PASSPHRASE,
): Checked {
  // Only the deployment's own network: a transaction for another can never be paid here.
  if (networkPassphrase !== NETWORK_PASSPHRASE) throw new SponsorRefusal("the fee route pays on this deployment's network only", 404);

  let kind: SponsoredKind;
  let wallet: string | null = null;
  switch (func.switch().name) {
    case "hostFunctionTypeInvokeContract": {
      const c = func.invokeContract();
      if (Address.fromScAddress(c.contractAddress()).toString() !== CONTRACT_ID) {
        throw new SponsorRefusal("only calls to the QuietStay rights contract are sponsored");
      }
      for (const a of c.args()) {
        if (addressesIn(a).includes(feeAccount)) throw new SponsorRefusal("the fee account appears in an argument");
      }
      kind = "call";
      break;
    }
    case "hostFunctionTypeCreateContractV2": {
      const args = func.createContractV2();
      if (!isWalletCreation(args)) throw new SponsorRefusal("only smart wallets of the pinned account WASM are created");
      for (const a of args.constructorArgs()) {
        if (addressesIn(a).includes(feeAccount)) throw new SponsorRefusal("the fee account appears in the wallet's constructor");
      }
      kind = "wallet-deployment";
      wallet = createdContractId(args.contractIdPreimage());
      break;
    }
    default:
      throw new SponsorRefusal(`a host function of kind ${func.switch().name} is not sponsored`);
  }

  for (const entry of auth) {
    const cred = entry.credentials();
    if (cred.switch().name !== "sorobanCredentialsAddress") {
      // Source-account credentials would make the fee account authorize the call.
      throw new SponsorRefusal("an authorization would be signed by the fee account itself");
    }
    const who = Address.fromScAddress(cred.address().address()).toString();
    if (who === feeAccount) throw new SponsorRefusal("the fee account is asked to authorize something");
    if (kind === "call" && who.startsWith("C")) wallet ??= who;
    checkInvocation(entry.rootInvocation(), feeAccount);
  }
  return { kind, func, auth, wallet };
}

/** Refuse to run if the fee key could be anything but a fee key. */
export function assertFeeKeyIsolated(feeAccount: string, others: { issuer: string; signingKey: string; holders: string[] }): void {
  if (feeAccount === others.issuer) throw new SponsorRefusal("the fee account is the issuer; refusing to run", 503);
  if (feeAccount === others.signingKey) throw new SponsorRefusal("the fee account is the sign-in key; refusing to run", 503);
  if (others.holders.includes(feeAccount)) throw new SponsorRefusal("the fee account holds a right; refusing to run", 503);
}
