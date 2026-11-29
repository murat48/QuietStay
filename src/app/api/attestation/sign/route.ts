/**
 * An attestation the issuer signs with the Stellar CLI (2026-11-29), for a
 * deployment that holds no issuer key (`cli` mode, mainnet).
 *
 *   POST /api/attestation/sign { right_id, record, secret_hash }
 *     → { payload, message_base64 }    the payload to sign, and its signing input
 *   POST /api/attestation/sign { attestation }
 *     → { right_id, saved }            checked, then kept
 *
 * Between the two the issuer runs, in their own terminal,
 *
 *   stellar message sign --base64 --sign-with-key <issuer identity> <message_base64>
 *
 * which signs the payload as a SEP-53 message (`ed25519-sep53`,
 * src/lib/attestation.ts) and sends nothing anywhere.
 *
 * ## What ties it to the week
 *
 * The payload is built here, from the record, the same way the testnet demo's
 * server builds one at issuance. Before building it, the record and the
 * owner's h must make exactly the commitment the contract holds for the right:
 * C = Poseidon(d, holder, h). So an issuer cannot be handed another week's
 * record to sign by mistake. C changes when the week is sold, so this is done
 * right after issuing, while the first owner still holds it.
 *
 * The second call needs no such check: the signature is the issuer's own, read
 * from the contract, over a payload that binds the right, the contract and the
 * network. A payload edited after signing fails. Only the issuer, signed in,
 * may call either, so nobody else fills the store.
 */

import { attestationIsAuthentic, attestationPayload, signingInput, type Attestation } from "@/lib/attestation";
import { AttestationStoreUnavailable, attestationStoreIsWritable, saveAttestation } from "@/lib/attestation-store";
import { CLI_SIGNING, CONTRACT_ID, NETWORK_PASSPHRASE } from "@/lib/config";
import { parseSecretHash } from "@/lib/consent";
import { ContractCallError, readIssuer, readRight } from "@/lib/contract";
import { commitmentFor, issuanceAttestationTerms } from "@/lib/issuance";
import { RecordValidationError, recordCommitment, validateRecord } from "@/lib/record";
import { authenticatedAccount } from "@/lib/sep10";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  if (!CLI_SIGNING) {
    return Response.json({ error: "this deployment signs attestations on the server, at issuance" }, { status: 409 });
  }
  const caller = await authenticatedAccount(request);
  if (!caller) return Response.json({ error: "not authenticated — sign in as the issuer" }, { status: 401 });

  let body: { right_id?: unknown; record?: unknown; secret_hash?: unknown; attestation?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "expected a JSON body" }, { status: 400 });
  }

  try {
    const issuer = await readIssuer();
    if (caller !== issuer) return Response.json({ error: "only the issuer signs attestations" }, { status: 403 });
    return body.attestation !== undefined ? await keep(body.attestation, issuer) : await prepare(body, issuer);
  } catch (error) {
    if (error instanceof RecordValidationError) return Response.json({ error: `record is not valid: ${error.message}` }, { status: 400 });
    if (error instanceof ContractCallError) return Response.json({ error: error.message }, { status: 400 });
    if (error instanceof AttestationStoreUnavailable) return Response.json({ error: error.message }, { status: 503 });
    console.error("[/api/attestation/sign] unexpected failure:", error);
    return Response.json({ error: error instanceof Error ? error.message : "could not sign" }, { status: 500 });
  }
}

async function prepare(body: { right_id?: unknown; record?: unknown; secret_hash?: unknown }, issuer: string): Promise<Response> {
  const rightId = Number(body.right_id);
  if (!Number.isInteger(rightId) || rightId < 1) return Response.json({ error: "right_id must be a positive integer" }, { status: 400 });
  const record = validateRecord(body.record);
  let h: bigint;
  try {
    h = parseSecretHash(body.secret_hash);
  } catch {
    return Response.json({ error: "secret_hash is not a valid h" }, { status: 400 });
  }
  if (!(await attestationStoreIsWritable())) {
    return Response.json({ error: "this deployment has nowhere to keep attestations — see docs/VERCEL.md" }, { status: 503 });
  }

  const right = await readRight(rightId);
  if (right.issuer !== issuer) return Response.json({ error: `right #${rightId} was not issued by this issuer` }, { status: 400 });
  const holder = right.holdings[0]?.holder ?? null;
  const commitment = await commitmentFor(record, record.owner.stellar_account, h);
  if (holder !== record.owner.stellar_account || commitment !== right.commitment) {
    return Response.json(
      {
        error:
          `this record and h do not make right #${rightId}'s commitment on chain` +
          (holder !== record.owner.stellar_account ? ` (the week is now held by ${holder}, not the record's owner)` : "") +
          ". Sign the attestation right after issuing, with that week's own record.",
      },
      { status: 409 },
    );
  }

  const payload = attestationPayload(issuer, issuanceAttestationTerms(record, await recordCommitment(record), rightId));
  return Response.json({ payload, message_base64: Buffer.from(signingInput(payload)).toString("base64") });
}

async function keep(raw: unknown, issuer: string): Promise<Response> {
  const attestation = raw as Attestation;
  const rightId = attestation?.payload?.right_id;
  if (!Number.isInteger(rightId) || rightId < 1) return Response.json({ error: "the attestation names no right" }, { status: 400 });
  if (attestation.signature?.alg !== "ed25519-sep53") {
    return Response.json({ error: "expected a CLI signature (ed25519-sep53)" }, { status: 400 });
  }
  const authentic = attestationIsAuthentic(attestation, {
    contract: CONTRACT_ID,
    network: NETWORK_PASSPHRASE,
    rightId,
    contractIssuer: issuer,
  });
  if (!authentic) {
    return Response.json(
      { error: "the signature does not verify: sign the exact message shown, with the issuer's identity, and paste what the command printed" },
      { status: 400 },
    );
  }
  // The right must exist; the signature already binds it to this contract.
  await readRight(rightId);
  const saved = await saveAttestation(rightId, {
    payload: attestation.payload,
    signature: { alg: "ed25519-sep53", key: attestation.signature.key, value: attestation.signature.value },
  });
  return Response.json({ right_id: rightId, saved });
}
