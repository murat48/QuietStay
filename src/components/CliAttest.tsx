"use client";

/**
 * The issuer signs a week's attestation with the Stellar CLI (2026-11-29), on a
 * deployment that holds no issuer key (`cli` mode, mainnet), or, signed in
 * with a browser wallet that holds the issuer key (Freighter), in that wallet
 * (2026-12-01). Both sign the same bytes as a SEP-53 message.
 *
 * The week's record and the owner's h come from this browser's vault, where
 * issuing left them (`putIssued`). The server builds the payload from them,
 * after checking they make the right's commitment on chain, and returns the
 * bytes to sign. The issuer runs `stellar message sign --base64` in their own
 * terminal and pastes what it printed. The server checks the signature against
 * the contract's issuer and keeps the attestation. From then on the listing
 * shows the town, what the place offers and the fee status, as on the testnet
 * demo. Nothing is signed for a transaction and nothing is sent to the network.
 */

import { useCallback, useEffect, useState } from "react";

import { useWallet } from "@/components/WalletProvider";
import type { AttestationPayload } from "@/lib/attestation";
import { cliAttestCommand, signatureFromCliOutput } from "@/lib/cli-attest";
import { NETWORK } from "@/lib/config";
import { describeError } from "@/lib/format";
import { getIssued } from "@/lib/vault";
import { signMessageWithWallet } from "@/lib/wallet-kit";

export function CliAttest({ rightId }: { rightId: number }) {
  const { authFetch, kind, address } = useWallet();
  const [prepared, setPrepared] = useState<{ payload: AttestationPayload; message: string } | null>(null);
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [existing, setExisting] = useState<boolean | null>(null);
  const [inVault, setInVault] = useState<boolean | null>(null);
  const identity = NETWORK === "mainnet" ? "qs-main-issuer" : "qs-issuer";

  useEffect(() => {
    let cancelled = false;
    void getIssued(rightId).then((e) => !cancelled && setInVault(e !== undefined && e !== null));
    void fetch(`/api/attestation/${rightId}`).then((r) => !cancelled && setExisting(r.ok));
    return () => {
      cancelled = true;
    };
  }, [rightId, done]);

  const prepare = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const issued = await getIssued(rightId);
      if (!issued) throw new Error(`this browser holds no record for right #${rightId}: sign in the browser it was issued from`);
      const res = await authFetch("/api/attestation/sign", {
        method: "POST",
        body: JSON.stringify({ right_id: rightId, record: issued.record, secret_hash: issued.h }),
      });
      const body = (await res.json()) as { payload?: AttestationPayload; message_base64?: string; error?: string };
      if (!res.ok || !body.payload || !body.message_base64) throw new Error(body.error ?? "the attestation could not be prepared");
      setPrepared({ payload: body.payload, message: body.message_base64 });
      setPasted("");
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  }, [authFetch, rightId]);

  const signature = signatureFromCliOutput(pasted);
  const keepSignature = useCallback(async (value: string) => {
    if (!prepared) return;
    const res = await authFetch("/api/attestation/sign", {
      method: "POST",
      body: JSON.stringify({
        attestation: {
          payload: prepared.payload,
          signature: { alg: "ed25519-sep53", key: prepared.payload.issuer, value },
        },
      }),
    });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) throw new Error(body.error ?? "the attestation was not kept");
    setDone(true);
    setPrepared(null);
    setPasted("");
  }, [authFetch, prepared]);

  const keep = useCallback(async () => {
    if (!prepared || !signature) return;
    setBusy(true);
    setError(null);
    try {
      await keepSignature(signature);
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  }, [prepared, signature, keepSignature]);

  /** The wallet signs the same bytes as a SEP-53 message (the message is UTF-8 text). */
  const signInWallet = useCallback(async () => {
    if (!prepared || !address) return;
    setBusy(true);
    setError(null);
    try {
      const bytes = Uint8Array.from(atob(prepared.message), (c) => c.charCodeAt(0));
      const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      const value = await signMessageWithWallet(text, address);
      if (!/^[A-Za-z0-9+/]{86}==$/.test(value)) throw new Error("the wallet did not return a 64-byte base64 signature");
      await keepSignature(value);
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  }, [prepared, address, keepSignature]);

  const command = prepared ? cliAttestCommand(prepared.message, identity) : "";
  const p = prepared?.payload;

  return (
    <div className="card" data-testid={`cli-attest-${rightId}`}>
      <h3 style={{ marginTop: 0 }}>Attestation for right #{rightId}</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        What the listing shows about the place — the town, bedrooms, how many it sleeps, what it offers — and
        the fee status come from your signed attestation. Never the resort, the unit or the deed. You sign it in
        your wallet or your own terminal as a message (SEP-53): it is not a transaction and nothing is sent to the network.
      </p>
      {done ? (
        <div className="note accent" data-testid="cli-attest-done">
          Signed and kept. The listing for right #{rightId} now shows the town and the fee status, and /verify
          checks the signature against the contract&apos;s issuer.
        </div>
      ) : existing ? (
        <p className="muted">This week already has an attestation. Signing again replaces it.</p>
      ) : null}
      {inVault === false ? (
        <div className="note warn">
          This browser holds no record for right #{rightId}. Use the browser it was issued from.
        </div>
      ) : null}

      {!prepared ? (
        <button className="primary" disabled={busy || inVault !== true} onClick={() => void prepare()} data-testid="cli-attest-prepare">
          {busy ? "preparing…" : "1. Prepare the attestation"}
        </button>
      ) : (
        <>
          <dl className="facts">
            <dt>Where</dt>
            <dd>{p?.property?.region ?? "—"}</dd>
            <dt>Bedrooms · sleeps</dt>
            <dd>
              {p?.property?.bedrooms ?? "—"} · {p?.property?.sleeps ?? "—"}
            </dd>
            <dt>Features</dt>
            <dd>{p?.property?.features?.join(", ") || "—"}</dd>
            <dt>Fees</dt>
            <dd>{p?.maintenance_fees_current ? `current, paid through ${p.fees_paid_through}` : "NOT current: the record shows fees outstanding"}</dd>
            <dt>Valid</dt>
            <dd>until {p?.expires_at.slice(0, 10)}</dd>
          </dl>
          {kind === "wallet" ? (
            <div className="note" data-testid="cli-attest-wallet">
              <p style={{ marginTop: 0 }}>
                <strong>Sign it in your wallet.</strong> Your wallet shows the message: it starts with{" "}
                <code>QuietStay-Attestation-v2:</code> and names this right, the contract and the network.
              </p>
              <button className="primary" disabled={busy} onClick={() => void signInWallet()} data-testid="cli-attest-wallet-sign">
                {busy ? "waiting for your wallet…" : "Sign with my wallet and keep it"}
              </button>
              <p className="muted" style={{ marginBottom: 0 }}>Or sign it with the CLI:</p>
            </div>
          ) : null}
          <div>
            <strong>2.</strong> Run this in your terminal:
            <textarea readOnly className="mono" value={command} style={{ minHeight: "5rem", width: "100%" }} onFocus={(e) => e.currentTarget.select()} data-testid="cli-attest-command" />
            <button onClick={() => void navigator.clipboard?.writeText(command)}>Copy the command</button>
          </div>
          <label>
            <strong>3.</strong> Paste what it printed (the &quot;Signer&quot; line is ignored)
            <textarea className="mono" value={pasted} onChange={(e) => setPasted(e.target.value)} style={{ minHeight: "4rem", width: "100%" }} placeholder="dqXc…==" data-testid="cli-attest-signature" />
          </label>
          {pasted.trim() !== "" && !signature ? (
            <span className="note warn">That does not contain a signature: it should end with a line of 88 letters, digits, + and /, ending in ==.</span>
          ) : null}
          <div className="row" style={{ gap: "0.5rem" }}>
            <button className="primary" disabled={busy || !signature} onClick={() => void keep()} data-testid="cli-attest-keep">
              {busy ? "checking…" : "4. Check and keep it"}
            </button>
            <button disabled={busy} onClick={() => setPrepared(null)}>
              Start again
            </button>
          </div>
        </>
      )}
      {error ? <div className="note bad">{error}</div> : null}
    </div>
  );
}

/** Pick a week issued from this browser and attest it (for one issued before this panel existed). */
export function CliAttestAny() {
  const [typed, setTyped] = useState("");
  const [rightId, setRightId] = useState<number | null>(null);
  const n = Number(typed);
  return (
    <div className="card" data-testid="cli-attest-any">
      <h3 style={{ marginTop: 0 }}>Attest a week already issued</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        For a week issued from this browser that has no attestation yet, or whose attestation you want to sign
        again.
      </p>
      <div className="row" style={{ gap: "0.5rem", alignItems: "end" }}>
        <label>
          Right #
          <input value={typed} onChange={(e) => setTyped(e.target.value.trim())} inputMode="numeric" style={{ width: "6rem" }} data-testid="cli-attest-right" />
        </label>
        <button disabled={!Number.isInteger(n) || n < 1} onClick={() => setRightId(n)}>
          Open
        </button>
      </div>
      {rightId !== null ? <CliAttest key={rightId} rightId={rightId} /> : null}
    </div>
  );
}
