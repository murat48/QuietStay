import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { Keypair } from "@stellar/stellar-sdk";

import {
  attestationIsAuthentic,
  attestationPayload,
  sep53Digest,
  signAttestation,
  signingInput,
  verifyAttestation,
  type Attestation,
  type AttestationTerms,
} from "./attestation";
import { cliAttestCommand, signatureFromCliOutput } from "./cli-attest";

const CONTRACT = "CCX2EEVMWOWHY65NOZBZACBIVR2ICNE2G4F56Z5Q2RHAADS5QW7ZPO3C";
const NETWORK = "Public Global Stellar Network ; September 2015";
const issuer = Keypair.random();

const terms: AttestationTerms = {
  contract: CONTRACT,
  network: NETWORK,
  rightId: 1,
  recordDigest: "AB".repeat(32),
  weekValid: true,
  property: { region: "Marmaris, Mugla, Turkey", bedrooms: 1, sleeps: 2, features: ["sea view", "pool"] },
  feesCurrent: true,
  feesPaidThrough: "2026-12-31",
  validForDays: 365,
  now: new Date("2026-11-29T12:00:00Z"),
};
const expect = { contract: CONTRACT, network: NETWORK, rightId: 1, contractIssuer: issuer.publicKey(), now: new Date("2026-11-30T00:00:00Z") };

/** What `stellar message sign --base64` does: ed25519 over SHA-256("Stellar Signed Message:\n" || bytes). */
function cliSigned(kp: Keypair, t: AttestationTerms = terms): Attestation {
  const payload = attestationPayload(kp.publicKey(), t);
  const value = kp.sign(sep53Digest(signingInput(payload))).toString("base64");
  return { payload, signature: { alg: "ed25519-sep53", key: kp.publicKey(), value } };
}

describe("attestations signed with the Stellar CLI (ed25519-sep53)", () => {
  it("verify, and say how they were signed", () => {
    const a = cliSigned(issuer);
    const v = verifyAttestation(a, expect);
    assert.ok(v.ok, JSON.stringify(v.checks.filter((c) => !c.ok)));
    assert.match(v.checks.find((c) => c.id === "signature")!.detail, /SEP-53/);
    assert.equal(attestationIsAuthentic(a, expect), true);
  });

  it("match what the CLI signed: a signature from `stellar message sign` (qs-issuer, testnet) verifies", () => {
    // Made on 2026-11-29 with `stellar message sign --base64 --sign-with-key qs-issuer`
    // over the bytes of `QuietStay-Attestation-v2:{"a":1}`.
    const bytes = new TextEncoder().encode('QuietStay-Attestation-v2:{"a":1}');
    const sig = Buffer.from("dqXcTcEUoPAVByq48+Q18V4soKU/wQvm4H9e9zNpUIvjzH6yf5dhJQ1Gde5LWUcLObq86/Qc3gZldEFNyNGjDQ==", "base64");
    assert.equal(Keypair.fromPublicKey("GBNBWXSCEGJWGMNZ2GAOFG2RBZOCTGTI6SIJH3ZSU2AEPZWCFUA7YUBE").verify(sep53Digest(bytes), sig), true);
  });

  it("the payload is the one the server would sign: only the signature differs", () => {
    const server = signAttestation(issuer, terms);
    assert.deepEqual(cliSigned(issuer).payload, server.payload);
    assert.ok(verifyAttestation(server, expect).ok);
  });

  it("fail when the payload is edited after signing", () => {
    const a = cliSigned(issuer);
    a.payload = { ...a.payload, property: { ...a.payload.property!, region: "Bodrum, Mugla, Turkey" } };
    assert.equal(attestationIsAuthentic(a, expect), false);
  });

  it("fail when signed by another key, even one named as the issuer", () => {
    const other = Keypair.random();
    const a = cliSigned(other);
    a.payload = { ...a.payload, issuer: issuer.publicKey() };
    a.signature = { ...a.signature, key: issuer.publicKey() };
    assert.equal(attestationIsAuthentic(a, expect), false);
    assert.equal(attestationIsAuthentic(cliSigned(other), expect), false);
  });

  it("fail when the algorithm label does not match how it was signed, or is unknown", () => {
    const sep53 = cliSigned(issuer);
    assert.equal(attestationIsAuthentic({ ...sep53, signature: { ...sep53.signature, alg: "ed25519" } }, expect), false);
    const raw = signAttestation(issuer, terms);
    assert.equal(attestationIsAuthentic({ ...raw, signature: { ...raw.signature, alg: "ed25519-sep53" } }, expect), false);
    assert.equal(attestationIsAuthentic({ ...raw, signature: { ...raw.signature, alg: "rsa" as never } }, expect), false);
  });

  it("fail for another right, contract or network", () => {
    const a = cliSigned(issuer);
    assert.equal(attestationIsAuthentic(a, { ...expect, rightId: 2 }), false);
    assert.equal(attestationIsAuthentic(a, { ...expect, contract: "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" }), false);
    assert.equal(attestationIsAuthentic(a, { ...expect, network: "Test SDF Network ; September 2015" }), false);
  });
});

describe("the CLI flow's strings", () => {
  it("the command signs the base64 message with the named identity", () => {
    assert.equal(cliAttestCommand("UXVpZXQ=", "qs-main-issuer"), "stellar message sign --base64 --sign-with-key qs-main-issuer UXVpZXQ=");
  });

  it("reads the signature out of what the CLI printed, skipping the Signer line", () => {
    const sig = "dqXcTcEUoPAVByq48+Q18V4soKU/wQvm4H9e9zNpUIvjzH6yf5dhJQ1Gde5LWUcLObq86/Qc3gZldEFNyNGjDQ==";
    assert.equal(signatureFromCliOutput(`ℹ️  Signer: GBNBWXSCEGJWGMNZ2GAOFG2RBZOCTGTI6SIJH3ZSU2AEPZWCFUA7YUBE\n${sig}\n`), sig);
    assert.equal(signatureFromCliOutput(`  ${sig}  `), sig);
    assert.equal(signatureFromCliOutput("ℹ️  Signer: GBNBWXSCEGJWGMNZ2GAOFG2RBZOCTGTI6SIJH3ZSU2AEPZWCFUA7YUBE"), null);
    assert.equal(signatureFromCliOutput(""), null);
  });
});
