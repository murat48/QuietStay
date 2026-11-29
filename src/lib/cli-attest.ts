/**
 * The two strings of the CLI attestation flow (src/components/CliAttest.tsx):
 * the command the issuer runs, and the signature read back from what it printed.
 */

/** The command that signs `messageBase64` as a SEP-53 message. Base64, so no shell quoting can change it. */
export function cliAttestCommand(messageBase64: string, identity: string): string {
  return `stellar message sign --base64 --sign-with-key ${identity} ${messageBase64}`;
}

/**
 * The signature in what `stellar message sign` printed: the last 64-byte
 * base64 value (88 characters ending in `==`). The CLI prints a
 * "Signer: G…" line first, which has none.
 */
export function signatureFromCliOutput(text: string): string | null {
  const found = text.match(/[A-Za-z0-9+/]{86}==/g);
  return found ? found[found.length - 1]! : null;
}
