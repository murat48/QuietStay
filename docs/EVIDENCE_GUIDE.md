# QuietStay Phase 3: evidence guide

**Start here.** Every claim below links to its mainnet transaction on Stellar Expert, or to the
file that shows it. You do not need a wallet or the command line to check any of it.

- **Live app (mainnet):** <https://quietstay-mainnet.vercel.app>. Anyone can browse the weeks and
  check them on `/verify` without a wallet.
- **Demo video (~3 min):** _link added when published_.
- **Full detail:** [EVIDENCE.md](./EVIDENCE.md) has the testnet runs, including every rejected case,
  and [DESIGN.md](./DESIGN.md) has the payment rules and the [known limitations](./DESIGN.md#phase-3-pilot-known-limitations).

All the weeks are **sample rights**, and every account that moves money or a right is a test
account the builder controls. The amounts are 1 USDC each, 5 USDC in total at most.

## The system on mainnet

| What | Address |
| --- | --- |
| Rights contract (weeks, offers, escrow, swaps, proof check) | [`CCX2EEVM…PO3C`](https://stellar.expert/explorer/public/contract/CCX2EEVMWOWHY65NOZBZACBIVR2ICNE2G4F56Z5Q2RHAADS5QW7ZPO3C) |
| Passkey (WebAuthn) verifier | [`CCKJLWZ4…DT6F`](https://stellar.expert/explorer/public/contract/CCKJLWZ4FNJR4TUE2UKML33Z64Q4MTHSKRZQMRZRPEL53KA7BSAUDT6F) |
| SEP-45 web-auth (passkey sign-in) | [`CBB42IY7…I5NM`](https://stellar.expert/explorer/public/contract/CBB42IY74EUFEDFIPO5CJD5K2KGUT4I3WZK3ISG74PA6V3FB3OPZI5NM) |
| USDC (Circle) | [`CCW67TSZ…MI75`](https://stellar.expert/explorer/public/contract/CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75) |
| Issuer / arbiter | [`GA6IZVBL…QO2M`](https://stellar.expert/explorer/public/account/GA6IZVBLAAOXPC3LAG4NPU242RAY4DV52QOA7R2STHJWY6EOWXTPQO2M) / [`GARCWM5F…F7II`](https://stellar.expert/explorer/public/account/GARCWM5F3DSFZIVDRUEJGXI2M57PQVI2SSWUA2QDMTMESSAPTVTUF7II) |

The deployment ([upload](https://stellar.expert/explorer/public/tx/f9302ebec809c504bbba526cb9df20651574e82293ddad06fb0961979f46dcf7), [deploy](https://stellar.expert/explorer/public/tx/7f0259a2b936f5b9e632eca8df017983ac564ea17cef83860f796374336940b7)) was checked against the reviewed build:
[check-deployment](../evidence/step6/check-deployment-mainnet-2026-11-28.txt),
[check-app-config](../evidence/step7/check-app-config-mainnet-2026-11-29-attestations.txt).
The pre-launch checklist, all PASS, is [PRELAUNCH_CHECKLIST.md](./PRELAUNCH_CHECKLIST.md).

## The mainnet pilot: one claim, one transaction

| Claim | Transaction | What to look for on Stellar Expert |
| --- | --- | --- |
| **A sale moves the week and the USDC in one transaction** | [`f40ea79d…`](https://stellar.expert/explorer/public/tx/f40ea79d93de0beeaef2e266673a03589814074cf7de64014643f403e5c31850) | `accept_sale` on week #3. One transaction holds the USDC `transfer` (1 USDC, buyer → seller) and the rights contract's `transfer` and `sale` events |
| **A passkey approves a real transaction**, not just a sign-in | the same [`f40ea79d…`](https://stellar.expert/explorer/public/tx/f40ea79d93de0beeaef2e266673a03589814074cf7de64014643f403e5c31850) | The seller is the smart wallet `CCJ5…RX6Y`. Its `__check_auth` calls the WebAuthn verifier, and `verify` returns `true` |
| **The seller proves ownership with a zero-knowledge proof**, and the record never goes on chain | the same [`f40ea79d…`](https://stellar.expert/explorer/public/tx/f40ea79d93de0beeaef2e266673a03589814074cf7de64014643f403e5c31850) | A Groth16 proof (`a`, `b`, `c`) and 11 public signals. The week gets a new commitment, and a nullifier is stored so the proof cannot be used again |
| **A rental is paid out at least 24 h after check-in** | offer [`070d03ba…`](https://stellar.expert/explorer/public/tx/070d03ba91c0a348506d5c45b94671965b8ae8c8e9d32a4215a7c36b7adf8803), accept [`3c0171cf…`](https://stellar.expert/explorer/public/tx/3c0171cf47815810a45dc4f4b6d15110cca70024d479840eaf8d861d80cf53c5), collect [`0f2006c3…`](https://stellar.expert/explorer/public/tx/0f2006c3d4ba039e0ee994395eed81c118a18ef7bde850ff12c770b52d8d8534) | Escrow #1 has check-in 2026-11-29 19:00 UTC. The `collect` is at 2026-11-30 20:59:45 UTC, 26 h later, and the escrow ends `PaidOut`. A `collect` sent before check-in + 24 h is refused (`TooEarlyToCollect`, #48; [detail](../evidence/step7/rental-week1-payout-mainnet-2026-11-30.txt)) |
| **A disputed rental is held until the pilot arbiter decides**, and the evidence fingerprints are on chain | report [`79ad8091…`](https://stellar.expert/explorer/public/tx/79ad8091168e15973ca1cbb35da4d4d571ab99aa9ab2a8886f7d33e1c9c00714), evidence [`f9b74171…`](https://stellar.expert/explorer/public/tx/f9b7417187d9155dd6a3b118f7989ba1ff8e9484e5c3b547072624855f8bc8f2) and [`355895e9…`](https://stellar.expert/explorer/public/tx/355895e9de831250a3723439daf5a60e33ced8ee7b176aa7788e6cf90fadea7a), decision [`31d924fb…`](https://stellar.expert/explorer/public/tx/31d924fb4758c12e2bb6760ec7618e7b7bb9d3e4e7e522216d3b5ed9da7be68d) | Escrow #2: `report_problem`, then both sides' `submit_evidence`, then the arbiter's `resolve` (RefundRenter), which returns 1 USDC to the renter. Every hash on chain is the SHA-256 of a file in [dispute-escrow2/](../evidence/step7/dispute-escrow2/) ([SHA256SUMS](../evidence/step7/dispute-escrow2/SHA256SUMS)) |
| **A swap moves both weeks at once, or neither** | [`890857c4…`](https://stellar.expert/explorer/public/tx/890857c4f5ac3e2513b5206ab6ed06b56839cbf2ddd5887bbac1702bf811ba00) | `complete_swap`: two proofs are checked and there are two `transfer` events (#4 → `CAOMRQ…`, #5 → `CCJ5…`) in one transaction. Both sides are passkey wallets: offer [`28fc8c01…`](https://stellar.expert/explorer/public/tx/28fc8c011b16b4441a09537a2b5b72838a158f2bd0b3857a364e8bd956e6d0bc), accept [`43352dbd…`](https://stellar.expert/explorer/public/tx/43352dbdfe4d25778622ab281ce7a87c4e0b2c57e6277a718b22547a4b47c1b8) |
| **Passkey wallets need no XLM of their own** | e.g. [`d864b0ec…`](https://stellar.expert/explorer/public/tx/d864b0ec078702a3faea82ae4a1301c0af31d91157fcbd8b3909ed7911d09b42) (wallet created) | The source of every passkey transaction is the fee account `GAFUKNHZ…7NS4`. The passkey signs only its wallet's own authorization |
| **Nothing private reaches the ledger** | all 17 pilot transactions | [check-privacy, mainnet](../evidence/privacy/2026-11-30-mainnet-pilot.txt) and [sample-string scan](../evidence/privacy/2026-11-30-mainnet-pilot-sample-strings.txt): no record contents, and no evidence-file contents (their hashes only) |
| **Weeks carry a signed description** (town, size, fees) | e.g. [`/api/attestation/3`](https://quietstay-mainnet.vercel.app/api/attestation/3) | Signed by the issuer's key with `stellar message sign` (SEP-53). `/verify` checks it against the contract's `issuer()` |

The pilot, step by step with every hash: [evidence/step7/](../evidence/step7/) and the Step 7 entries in [PHASE3_PROGRESS.md](./PHASE3_PROGRESS.md).

## What is rejected (testnet, same contract code)

Each rejected case was run on testnet against the same WASM. The failed transactions and their
error codes are in [EVIDENCE.md](./EVIDENCE.md):

- **Proofs:** tampered, replayed, from the wrong account, or expired proofs are refused
  ([Phase 2 runs](./EVIDENCE.md#phase-2-the-seven-transactions), [swap runs](./EVIDENCE.md#phase-3-a-swap-of-two-weeks-and-every-way-it-must-fail)).
- **Money:**
  - an expired or unaccepted offer moves no money ([entry](./EVIDENCE.md#phase-3-an-offer-nobody-accepts-moves-no-money));
  - the wrong token cannot be named ([entry](./EVIDENCE.md#phase-3-no-function-accepts-a-token-so-a-wrong-token-cannot-be-named));
  - early payouts, double payouts and refunds, arbiter actions on undisputed escrows, and outsiders are refused (the Step 3 runs in [evidence/privacy/](../evidence/privacy/), `*-escrow-rejections.txt` and `*-sale-rejections.txt`).
- **Swaps:** expired, rented-out and reused rights are refused ([entry](./EVIDENCE.md#phase-3-a-swap-of-two-weeks-and-every-way-it-must-fail)).

## Proofs in the browser (Deliverable 1)

- **Proof made in the app, with no file upload.** The holder's browser makes it in a Web Worker
  ([prover-worker/](../prover-worker/)). The demo video shows this.
- **Only the proof leaves the device.** `e2e/no-leak.spec.ts` records every network request the
  app makes during a proof and fails if a record or secret appears in any of them. The kept runs
  are the `*-no-leak-*.txt` files in [evidence/privacy/](../evidence/privacy/).
- **Proof times:** [PROOF_TIMES.md](./PROOF_TIMES.md), a median of about 0.5 s on a laptop.
- **Supported browsers:**
  - proving: current desktop Chromium and Firefox;
  - passkeys: Chrome with a platform passkey (Windows Hello or Google Password Manager), used on
    two devices in this pilot.

  Other browsers get the regular-wallet fallback ([screenshot](../evidence/step7/passkey-fallback-unsupported-browser.png),
  taken on the mainnet app in a browser without WebAuthn; [how](../evidence/step7/passkey-fallback-unsupported-browser.txt)).

## Try it yourself

- **Without a wallet:** open `/verify` on the live app and check any week.
- **With a funded test account:** a reviewer can ask for one. See [REVIEWER_ACCOUNT.md](./REVIEWER_ACCOUNT.md).
