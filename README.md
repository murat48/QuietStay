<img src="./logo.png" alt="QuietStay" width="150" align="right">
<br>

# QuietStay — Phase 3

**Rent, sell or swap a timeshare week you cannot use, and get paid in USDC, while
the buyer verifies the week is real without learning who you are, where the
resort is, or what your deed says.**

A timeshare owner who cannot travel this year has no simple way to pass the week on.
Transfers are slow, depend on brokers and cost a lot in fees. A buyer cannot check
who really holds the week or whether it carries unpaid maintenance fees. QuietStay
puts the week on Stellar, so those checks take seconds, and keeps the deed, the name
and the address off the ledger.

**Phase 3, live on Stellar Mainnet as a small pilot.**

- **Proofs in the browser.** The holder's browser proves ownership with a
  zero-knowledge proof (Groth16 over BLS12-381), and the contract verifies it on
  chain. No file upload and no command line.
- **A sale in one transaction.** The week and the buyer's USDC change hands
  together.
- **A rental held in escrow.** The rent is paid out from 24 hours after
  check-in. A renter can report a problem before then, and a pilot arbiter
  decides, with the evidence fingerprints on chain.
- **A swap.** Two owners exchange weeks in one transaction, both or neither.
- **Passkey wallets.** A smart wallet approved with the device's passkey, with
  no seed phrase and no XLM of its own.

The pilot uses sample weeks and the builder's own test accounts, at 1 USDC a
payment.

| | |
| --- | --- |
| **Evidence guide** | **[docs/EVIDENCE_GUIDE.md](./docs/EVIDENCE_GUIDE.md)** — one page, every claim linked to its mainnet transaction. Start here |
| Live app, mainnet | **[quietstay-mainnet.vercel.app](https://quietstay-mainnet.vercel.app)** — browse and verify weeks without a wallet. It moves to `quietstay.app` at the end of the pilot |
| Testnet demo | [quietstay-rehearsal.vercel.app](https://quietstay-rehearsal.vercel.app) — the same app on testnet, with test USDC |
| Rights contract, mainnet | [`CCX2EEVMWOWHY65NOZBZACBIVR2ICNE2G4F56Z5Q2RHAADS5QW7ZPO3C`](https://stellar.expert/explorer/public/contract/CCX2EEVMWOWHY65NOZBZACBIVR2ICNE2G4F56Z5Q2RHAADS5QW7ZPO3C) — weeks, offers, escrow, swaps and the proof check; no `upgrade`, verification key fixed at deployment |
| Network | `Public Global Stellar Network ; September 2015` (USDC: Circle's) |
| The proof | [CIRCUIT.md](./docs/CIRCUIT.md); circuit in [`circuits/gpl/transfer.circom`](./circuits/gpl/transfer.circom); [proof times](./docs/PROOF_TIMES.md), about 0.5 s in a laptop browser |
| Tests | [160 contract tests](./contracts/quietstay-rights/src/) (transfers, payments, escrow, swaps), each transfer with a real proof · 102 app tests · 6 browser end-to-end suites ([e2e/](./e2e/)) |
| Demo video, Phase 3 | _add link after recording_ |

## Reviewing this?

Everything below is links to open. There is nothing to clone, install or build.

1. **[docs/EVIDENCE_GUIDE.md](./docs/EVIDENCE_GUIDE.md)**: the mainnet pilot,
   one claim and one transaction per line.
   - a sale where the week and 1 USDC moved in one transaction, approved by a
     passkey wallet;
   - a rental paid out 26 hours after check-in;
   - a disputed rental refunded by the pilot arbiter, with the evidence
     hashes on chain;
   - a swap between two passkey wallets.
2. **[`/verify` on the mainnet app](https://quietstay-mainnet.vercel.app/verify)**,
   with no account. Try these weeks:
   - **`3`**: sold by proof, from a passkey wallet to a regular wallet.
   - **`4`** or **`5`**: swapped.
   - **`2`**: rented, disputed and refunded.

   Each shows the holder read from the contract and the issuer's signed
   description (town, size, fee status), checked against the issuer key the
   contract names.
3. **[docs/DESIGN.md](./docs/DESIGN.md#phase-3-pilot-known-limitations)**: the
   payment rules and the pilot's known limitations:
   - no independent audit;
   - a development trusted setup;
   - sample weeks with no resort or legal standing;
   - an arbiter the builder controls.
4. **[docs/EVIDENCE.md](./docs/EVIDENCE.md)**:
   - every mainnet transaction;
   - the testnet runs of every case the contract must **refuse**: tampered,
     replayed, wrong-account and expired proofs, early or double payouts,
     outsiders, and swaps of expired, rented-out or reused weeks.

A reviewer can be given a funded test account on request:
[REVIEWER_ACCOUNT.md](./docs/REVIEWER_ACCOUNT.md).

**Phases 1 and 2** stay checkable as delivered, in the second half of
[EVIDENCE.md](./docs/EVIDENCE.md#phase-2--proof-gated-transfers). Each phase's links
are pinned to its last commit. Phase 1's demo video:
[~3 min](https://youtu.be/7hhtiG_yGFY).

## How it works

The ownership record (deed reference, resort, unit, owner name) stays **off
chain**. Its SHA-256, `d`, is what the issuer attests. The ledger holds a
**commitment** `C = Poseidon(d, holder, h)`, where `h` is the hash of a secret only
the holder has.

**Proving, in the browser.** The owner's browser makes the secret when they ask
for a week, and keeps it with the record in that browser's storage. To rent the
week out, sell it or swap it, the browser makes a **proof** in a Web Worker. The
proof shows the holder knows the secret, and it is bound to this exact transfer:
- this week and this recipient;
- a sale, a rental with its end, or a swap for a named week;
- a deadline about an hour away;
- a one-time nullifier.

The contract checks every public value against its own state, verifies the proof
and records the nullifier. Only the proof and its public values leave the device,
which [`e2e/no-leak.spec.ts`](./e2e/no-leak.spec.ts) checks for every request.

**Payments** use USDC through an allowance the buyer's own offer sets:

- **Sale:** `accept_sale` checks the seller's proof, moves the week, and pulls
  exactly the offer's price from the buyer to the seller, all in one
  transaction.
- **Rental:** `accept_rental` moves the rent into an escrow held by the
  contract.
  - The owner collects from check-in + 24 h. The renter can release it
    earlier.
  - A renter who reports a problem before check-in + 24 h freezes the escrow.
    Both sides add evidence hashes, and the pilot arbiter refunds the renter
    or pays the owner.
  - The arbiter can pay only that escrow's own parties its own amount.
- **Swap:** the maker offers, the taker accepts with a proof, and the maker
  completes with theirs. `complete_swap` checks both proofs in one
  transaction, so both weeks move with new commitments, or neither does.

**Records between people.** A buyer or swapper asks for the record on chain,
binding a key made in their browser. The holder's browser seals the record to
that key and returns it through a link. The buyer checks it against the
on-chain commitment before paying.

**Passkey wallets** are smart contracts (OpenZeppelin smart accounts) whose
signer is a WebAuthn passkey. Signing in is SEP-45. A small, rate-limited fee
account pays their network fees, so a passkey user needs no XLM.

**What the ledger shows.** It shows account addresses, the week's dates, prices,
check-in times, a rental's end, and the hashes of evidence files. It shows no
name, resort, unit, deed or fee history. All 17 mainnet pilot transactions were
checked for that ([check](./evidence/privacy/2026-11-30-mainnet-pilot.txt)).
[DESIGN.md § what the ledger reveals](./docs/DESIGN.md#what-the-ledger-reveals).

## What the issuer and the arbiter can and cannot do

**The issuer cannot** (enforced by the contract):
- move, freeze or burn a week someone holds;
- approve or block a transfer, sale, rental or swap;
- touch any USDC;
- change the contract's code: there is no `upgrade`;
- replace the verification key.

**The issuer can:** issue new weeks, and sign a description of a week, which
could be false. On mainnet the issuer key is on no server. The issuer signs on
`/issue`, in their terminal with the Stellar CLI or in Freighter.

**The pilot arbiter** acts only on a disputed escrow, and only to refund that
escrow's renter or pay its owner the escrow's own amount. It never touches a
week. It is a builder-controlled account, a stated limitation of the pilot.
[The full table](./docs/DESIGN.md#privileged-surface-enumerated).

## The screens

| | |
| --- | --- |
| **Issue** | An owner asks for a week. The issuer issues it from the owner's request and signs its description. |
| **List** | The marketplace: weeks for sale or rent, with each week's attested description. |
| **Stays** | Make and accept offers. Accepting runs the proof in the browser. Rentals in escrow: collect, release, report a problem, add evidence. |
| **Swap** | Offer one of your weeks for another, accept, complete. |
| **Verify** | Check any week without an account: holder, dates, the issuer's signed description, the proofs the contract accepted. |
| **Wallet** | Balances, and funding a passkey wallet from a regular wallet. |

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000; the landing page needs no configuration
```

Keys, contracts and the proving tools: see [SETUP.md](./docs/SETUP.md). Deploying:
[VERCEL.md](./docs/VERCEL.md); mainnet: [MAINNET_SETUP.md](./docs/MAINNET_SETUP.md).

```bash
cd contracts && cargo test              # the contract tests, with real proofs
npm run test:app                        # app and library tests
npm run e2e:browser                     # builds the in-browser prover, then the browser end-to-end tests (testnet)
npm run check-privacy -- --network mainnet --tx label=<hash>   # what a transaction exposes
```

Wallets: **Freighter, xBull, Albedo, Rabet, Hana**, through
[Stellar Wallets Kit](https://github.com/Creit-Tech/Stellar-Wallets-Kit), or a
**passkey** in current desktop Chrome. Other browsers get the regular-wallet
fallback.

## Documentation

| | |
| --- | --- |
| [EVIDENCE_GUIDE.md](./docs/EVIDENCE_GUIDE.md) | One page: each claim and its mainnet transaction. Start here. |
| [EVIDENCE.md](./docs/EVIDENCE.md) | Every transaction, mainnet and testnet, Phase 3 then 2 then 1, with what to look for. |
| [DESIGN.md](./docs/DESIGN.md) | The protocol, the trust model, the payment rules, escrow and swaps, known limitations. |
| [PHASE3_SPEC.md](./docs/PHASE3_SPEC.md) | The Phase 3 specification: proofs in the browser, sale, escrow, swap, passkeys, fees. |
| [PRELAUNCH_CHECKLIST.md](./docs/PRELAUNCH_CHECKLIST.md) | The pre-launch checklist completed before mainnet. |
| [CIRCUIT.md](./docs/CIRCUIT.md) | The proof: summary, specification, Poseidon parameters, trusted setup, cost. |
| [ATTESTATION.md](./docs/ATTESTATION.md) | The signed week description, and how it is checked. |
| [PROOF_TIMES.md](./docs/PROOF_TIMES.md) | How long the browser takes to prove. |
| [REVIEWER_ACCOUNT.md](./docs/REVIEWER_ACCOUNT.md) | How a reviewer gets a funded test account. |
| [SETUP.md](./docs/SETUP.md), [VERCEL.md](./docs/VERCEL.md), [MAINNET_SETUP.md](./docs/MAINNET_SETUP.md) | Running and deploying it. |
| [PHASE3_PROGRESS.md](./docs/PHASE3_PROGRESS.md) | The build log, step by step, with every decision. |

```
contracts/quietstay-rights/src/
  lib.rs        the contract surface
  auth.rs       the single authorization boundary: the proof check
  verifier.rs   the Groth16 pairing check (soroban-examples)
  offers.rs     sale and rental offers, record requests
  payment.rs    the USDC allowance and transfers
  escrow.rs     the rental escrow and the arbiter
  swap.rs       swaps
  store.rs      storage, TTL, the holding-chain rules
  test*.rs      160 tests
contracts/vendor/anchor-web-auth/   SEP-45 web-auth, Anchor Platform's, unmodified
prover-worker/  the in-browser prover (GPL-3.0, built separately)
circuits/gpl/   the circuit and Poseidon (GPL-3.0)
scripts/        CLI signing and review, arbiter, evidence, privacy checks
src/            the web app and its API routes
e2e/            browser end-to-end tests
evidence/       the kept outputs: checks, privacy scans, the pilot
```

## Built on

Ecosystem standards and audited building blocks, with **no custom cryptography.**

- **Groth16 over BLS12-381**, verified with Soroban's native BLS12-381 host functions
  (CAP-0059), from [soroban-examples' verifier](https://github.com/stellar/soroban-examples/tree/main/groth16_verifier).
- **circom 2.2.2 + circomlib** and **snarkjs 0.7.5**, which also runs in the
  browser prover. **Poseidon** over BLS12-381:
  [how its constants were made, and checked](./docs/CIRCUIT.md#poseidon-parameters-over-bls12-381).
- **USDC** through its Stellar Asset Contract (SEP-41 `approve` / `transfer_from`).
- **OpenZeppelin smart accounts** (stellar-accounts v0.8.0) with a WebAuthn verifier,
  driven by **smart-account-kit 0.10.0**; **SEP-45** sign-in through Anchor
  Platform's web-auth contract.
- **SEP-10** wallet sign-in; **SEP-53** signed messages for the week descriptions.
- **Soroban authorization** for every holder's, buyer's and wallet's signature.
- **RFC 8785** canonical JSON and **SHA-256** for `d`.

`soroban-sdk` 27.0.6 · `stellar-cli` 27.0.0 · `@stellar/stellar-sdk` 16.2.0 ·
`@creit.tech/stellar-wallets-kit` 2.5.0 · Next.js 16 · Node 24

## Out of scope for Phase 3

- an independent security audit;
- a public launch or open sign-ups;
- KYC/AML, tax and payment compliance;
- a production multi-party trusted-setup ceremony;
- real resorts, legal title or check-in guarantees;
- an independent arbitration service;
- fiat payments and on/off ramps;
- group or chained swaps;
- passkeys on every browser, and account recovery beyond the basic passkey.

The sample weeks are fictional. Names, resorts, unit numbers and deed references
were made up for the pilot.

## License

[Apache-2.0](./LICENSE). Copyright 2026 murat48.

Apache rather than MIT for the patent grant: a contributor cannot hand over code and
later assert a patent against the people using it. That matters more than usual for a
repository whose whole subject is a transfer of rights.

**The exceptions are GPL-3.0, each with its own LICENSE:**

- [`circuits/gpl/`](./circuits/gpl/): the ownership circuit, circomlib's Poseidon
  template, iden3's constant optimizer and the JavaScript Poseidon. These derive
  from iden3's circomlib and circomlibjs. Server-side, `/api/issue` imports the
  Poseidon module to compute `C`. That route is never sent to a browser.
- [`prover-worker/`](./prover-worker/): the in-browser prover (snarkjs,
  ffjavascript, Poseidon, the circuit and its key). It is built as one separate
  file, `public/zk/prover.worker.js`. The app talks to it only by
  `postMessage` and never imports it.

`npm run build && npm run zk:check-bundle` checks that GPL code appears in that
worker and nowhere in the app's own bundle. That rule also keeps out the Lobstr
wallet module, whose signer library is GPL-3.0, so the app offers five wallets
rather than six.
