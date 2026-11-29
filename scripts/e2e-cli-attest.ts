/**
 * End to end, on testnet: an attestation signed with the Stellar CLI
 * (POST /api/attestation/sign, 2026-11-29), against a real right on a `cli`
 * contract. Run it in a `cli` testnet environment:
 *
 *   NEXT_PUBLIC_QUIETSTAY_SIGNING=cli NEXT_PUBLIC_QUIETSTAY_CONTRACT_ID=C… \
 *   QUIETSTAY_SESSION_SECRET=<random> QUIETSTAY_DATA_DIR=<scratch dir> \
 *   npx tsx scripts/e2e-cli-attest.ts --right <id> --record <record.json> \
 *     --secret <owner-secret.json> --identity <testnet issuer identity>
 *
 * It calls the route handler in process with an issuer session, signs the
 * returned message with `stellar message sign --base64 --sign-with-key
 * <identity>` (testnet only: it refuses on mainnet), keeps the attestation,
 * and checks it as the registry would. It also checks the two refusals: the
 * wrong h, and a signature by another key. Secrets are read, never printed.
 */

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { Keypair } from "@stellar/stellar-sdk";

import { POST } from "../src/app/api/attestation/sign/route";
import { attestationIsAuthentic, type Attestation, type AttestationPayload } from "../src/lib/attestation";
import { signatureFromCliOutput } from "../src/lib/cli-attest";
import { CONTRACT_ID, DATA_ROOT, IS_MAINNET, NETWORK_PASSPHRASE } from "../src/lib/config";
import { readIssuer } from "../src/lib/contract";
import { issueSession } from "../src/lib/sep10";
import { secretHash } from "./lib/zk";

const { values: a } = parseArgs({
  options: { right: { type: "string" }, record: { type: "string" }, secret: { type: "string" }, identity: { type: "string" } },
});
if (IS_MAINNET) throw new Error("testnet only");
for (const k of ["right", "record", "secret", "identity"] as const) if (!a[k]) throw new Error(`--${k} is required`);

async function main() {
  let failed = 0;
  const check = (ok: boolean, label: string) => {
    console.log(`  ${ok ? "PASS" : "FAIL"}  ${label}`);
    if (!ok) failed++;
  };

  const rightId = Number(a.right);
  const record = JSON.parse(readFileSync(a.record!, "utf8")) as unknown;
  const h = (await secretHash(BigInt(JSON.parse(readFileSync(a.secret!, "utf8")).secret))).toString();
  const issuer = await readIssuer();
  const token = await issueSession(issuer);
  const call = async (body: unknown, as = token) => {
    const res = await POST(
      new Request("http://local/api/attestation/sign", {
        method: "POST",
        headers: { authorization: `Bearer ${as}`, "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
    return { status: res.status, body: (await res.json()) as Record<string, unknown> };
  };

  console.log(`e2e-cli-attest on ${NETWORK_PASSPHRASE}, contract ${CONTRACT_ID}, right #${rightId}, issuer ${issuer}`);

  // Refusals first.
  const notIssuer = await call({ right_id: rightId, record, secret_hash: h }, await issueSession(Keypair.random().publicKey()));
  check(notIssuer.status === 403, `another account is refused (${notIssuer.status})`);
  const wrongH = await call({ right_id: rightId, record, secret_hash: "12345" });
  check(wrongH.status === 409, `the wrong h is refused (${wrongH.status}: ${String(wrongH.body.error).slice(0, 80)}…)`);

  // 1. Prepare.
  const prepared = await call({ right_id: rightId, record, secret_hash: h });
  check(prepared.status === 200, `prepare: HTTP ${prepared.status}${prepared.body.error ? ` ${String(prepared.body.error)}` : ""}`);
  const payload = prepared.body.payload as AttestationPayload;
  const message = prepared.body.message_base64 as string;
  check(payload?.right_id === rightId && payload.issuer === issuer && payload.contract === CONTRACT_ID, "the payload names this right, issuer and contract");
  console.log(`        property ${JSON.stringify(payload?.property)}; fees current ${payload?.maintenance_fees_current}`);

  // A signature by another key is refused.
  const other = Keypair.random();
  const forged = await call({ attestation: { payload, signature: { alg: "ed25519-sep53", key: issuer, value: other.sign(Buffer.alloc(32)).toString("base64") } } });
  check(forged.status === 400, `a signature by another key is refused (${forged.status})`);

  // 2. Sign with the CLI, as the issuer would in their terminal.
  const printed = execFileSync("stellar", ["message", "sign", "--base64", "--sign-with-key", a.identity!, message], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const signature = signatureFromCliOutput(printed);
  check(signature !== null, "the CLI printed a signature");

  // 3. Keep.
  const kept = await call({ attestation: { payload, signature: { alg: "ed25519-sep53", key: issuer, value: signature } } });
  check(kept.status === 200, `keep: HTTP ${kept.status}${kept.body.error ? ` ${String(kept.body.error)}` : ` → ${String(kept.body.saved)}`}`);

  // As the registry checks it.
  const saved = JSON.parse(readFileSync(join(DATA_ROOT, "inventory/phase2/attestations", `right-${rightId}.attestation.json`), "utf8")) as Attestation;
  check(
    attestationIsAuthentic(saved, { contract: CONTRACT_ID, network: NETWORK_PASSPHRASE, rightId, contractIssuer: issuer }),
    "the kept attestation is authentic for this right, contract and network",
  );
  check(saved.signature.alg === "ed25519-sep53", "it is marked as signed with the CLI (ed25519-sep53)");

  console.log(failed === 0 ? "\nall checks passed" : `\n${failed} check(s) failed`);
  process.exit(failed === 0 ? 0 : 1);
}

void main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
