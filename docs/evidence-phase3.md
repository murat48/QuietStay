<!--
  The Phase 3 part of docs/EVIDENCE.md. `npm run evidence-doc` copies this file
  into EVIDENCE.md as it is, so edit the entries here, not in EVIDENCE.md. The
  generator refuses to write EVIDENCE.md if that would remove any heading the
  current EVIDENCE.md has.
-->
## Phase 3 — browser proofs, passkeys and USDC payments

**Start with the one-page [evidence guide](./EVIDENCE_GUIDE.md).** This part
has the detail behind it:
- the mainnet pilot, every transaction;
- then the testnet runs, with the cases that must fail.

### Phase 3 on mainnet: the pilot, every transaction

**Claim:** on Stellar Mainnet, the deployed contracts carried out a sale
where the week and the USDC moved in one transaction, a rental paid out
after the first night, a disputed rental resolved by the pilot arbiter with
the evidence hashes on chain, and a swap of two weeks. Passkey wallets
approved the sale and every step of the swap. All the weeks are sample
rights, all the accounts are the builder's test accounts, and every payment
is 1 USDC.

| Contract | Address |
| --- | --- |
| Rights | [`CCX2EEVMWOWHY65NOZBZACBIVR2ICNE2G4F56Z5Q2RHAADS5QW7ZPO3C`](https://stellar.expert/explorer/public/contract/CCX2EEVMWOWHY65NOZBZACBIVR2ICNE2G4F56Z5Q2RHAADS5QW7ZPO3C), deployed in [`7f0259a2…40b7`](https://stellar.expert/explorer/public/tx/7f0259a2b936f5b9e632eca8df017983ac564ea17cef83860f796374336940b7) |
| WebAuthn verifier | [`CCKJLWZ4FNJR4TUE2UKML33Z64Q4MTHSKRZQMRZRPEL53KA7BSAUDT6F`](https://stellar.expert/explorer/public/contract/CCKJLWZ4FNJR4TUE2UKML33Z64Q4MTHSKRZQMRZRPEL53KA7BSAUDT6F), deployed in [`b2028cf6…9a86`](https://stellar.expert/explorer/public/tx/b2028cf670e11c428fda78ab2cbfe8af977cfe4497717407bbfdf6162dbc9a86) |
| SEP-45 web-auth | [`CBB42IY74EUFEDFIPO5CJD5K2KGUT4I3WZK3ISG74PA6V3FB3OPZI5NM`](https://stellar.expert/explorer/public/contract/CBB42IY74EUFEDFIPO5CJD5K2KGUT4I3WZK3ISG74PA6V3FB3OPZI5NM), deployed in [`c99af456…e9fa`](https://stellar.expert/explorer/public/tx/c99af4568e53b82a8127b7e22e18b202c6bf0567afb7d7e2f7f1a6111bc7e9fa) |
| Deployment check | [check-deployment-mainnet-2026-11-28.txt](../evidence/step6/check-deployment-mainnet-2026-11-28.txt): the WASM hashes, issuer, arbiter, Circle USDC, the 1 USDC cap and the verification key |

| Account | Role |
| --- | --- |
| [`GA6IZVBL…QO2M`](https://stellar.expert/explorer/public/account/GA6IZVBLAAOXPC3LAG4NPU242RAY4DV52QOA7R2STHJWY6EOWXTPQO2M) | issuer; signs with the Stellar CLI |
| [`GARCWM5F…F7II`](https://stellar.expert/explorer/public/account/GARCWM5F3DSFZIVDRUEJGXI2M57PQVI2SSWUA2QDMTMESSAPTVTUF7II) | pilot arbiter; signs with the Stellar CLI |
| [`GCOZRJHT…A4SN`](https://stellar.expert/explorer/public/account/GCOZRJHTJCFIM6ANUB3KF7JPZ2QZUP6TUSEHNH3HAZCV5EDYJXAYA4SN) | owner (Freighter) |
| [`GCITTASS…Y35C`](https://stellar.expert/explorer/public/account/GCITTASSRWQK7NZAUPDNJGN2E3PZTGQM25CAQTNB2YJP4NCOFKS5Y35C) | buyer (Freighter) |
| [`GCLWFIHS…PFXW`](https://stellar.expert/explorer/public/account/GCLWFIHSNIJTJCEPUZBJKH77EHCQOLLZ75SU7PXWIEUZAIHNUZYKPFXW) | renter (Freighter) |
| [`CCJ5THXR…RX6Y`](https://stellar.expert/explorer/public/contract/CCJ5THXRWTPIZKTP53ZFQZPE2VGRGEWVYCMPNB2F3HQWJVUL32G6RX6Y) | passkey wallet A, created in [`d864b0ec…9b42`](https://stellar.expert/explorer/public/tx/d864b0ec078702a3faea82ae4a1301c0af31d91157fcbd8b3909ed7911d09b42) |
| [`CAOMRQRE…G4GIG`](https://stellar.expert/explorer/public/contract/CAOMRQREO33XBJW5F3Y6KS5M5B3RN4UT7GE6BV2XIGJ7AV5EAJXG4GIG) | passkey wallet B, created on a second device in [`221c88ae…925d`](https://stellar.expert/explorer/public/tx/221c88aecae67acf5269bd081e461e62c388918f4f45faf99830a388241b925d) |
| [`GAFUKNHZ…7NS4`](https://stellar.expert/explorer/public/account/GAFUKNHZH75WFSKROERLTKGBXRDP7ZYHKMIQPVJ5CICSYX32VFB67NS4) | fee account; the source of every passkey transaction |

**The sale (week #3), passkey seller.**

| Step | Transaction |
| --- | --- |
| Issued to wallet A | [`49c63441…eada`](https://stellar.expert/explorer/public/tx/49c63441d0b796212bbd76243535002751fda69b125d5cccec02d1adb588eada) |
| Listed for sale at 1 USDC (passkey) | [`375cae61…51d9`](https://stellar.expert/explorer/public/tx/375cae61f8523dfd3d739eaa5ebb7d76126439d5cdcd317c1f55e901ca7a51d9) |
| Buyer asks for the record | [`7dbce967…bbb4`](https://stellar.expert/explorer/public/tx/7dbce96795dc912c826bae3ba0068e8c2b98bd8cd07439ebcece157316fb9bb4) |
| Buyer's offer | [`c15f5dba…bcdf`](https://stellar.expert/explorer/public/tx/c15f5dba51e6bd2143cd36ac2d6983a1fc81d82093eae0a1211a9bc1d86ebdcf) |
| **Accepted by the passkey with a proof: the week and 1 USDC in one transaction** | [`f40ea79d…1850`](https://stellar.expert/explorer/public/tx/f40ea79d93de0beeaef2e266673a03589814074cf7de64014643f403e5c31850) |

**What to look for:**
- the wallet's `__check_auth` calls the WebAuthn verifier, whose `verify`
  returns `true`;
- USDC `transfer_from` moves 1 USDC from the buyer to wallet A;
- the `transfer` and `sale` events show the week moving to the buyer, with
  a new commitment.

The proof's signals match the chain: the old commitment
`0x03c4d0f3…4079`, the new one `0x4b867544…35fa` and the stored nullifier.
Detail: [sale-week3-passkey-seller-mainnet-2026-11-29.txt](../evidence/step7/sale-week3-passkey-seller-mainnet-2026-11-29.txt).

**The rental paid out after the first night (week #1, escrow #1).**

| Step | Transaction |
| --- | --- |
| Issued to the owner | [`48e19bb0…0dc1`](https://stellar.expert/explorer/public/tx/48e19bb0bbe316f60a8357a8d5bddbe9e6cbd7479403edff5d4cd79888630dc1) |
| Listed for rent | [`bcb848ac…8c94`](https://stellar.expert/explorer/public/tx/bcb848acba17636bfc28c6218ac08a734b14f5ddd5895028b6a56b1795b28c94) |
| Renter's offer, check-in 2026-11-29 19:00 UTC | [`070d03ba…8803`](https://stellar.expert/explorer/public/tx/070d03ba91c0a348506d5c45b94671965b8ae8c8e9d32a4215a7c36b7adf8803) |
| Accepted with a proof; 1 USDC into escrow #1 | [`3c0171cf…53c5`](https://stellar.expert/explorer/public/tx/3c0171cf47815810a45dc4f4b6d15110cca70024d479840eaf8d861d80cf53c5) |
| **Collected by the owner, after check-in + 24 h** | [`0f2006c3…8534`](https://stellar.expert/explorer/public/tx/0f2006c3d4ba039e0ee994395eed81c118a18ef7bde850ff12c770b52d8d8534), 2026-11-30 20:59:45 UTC |

**What to look for:** check-in is 2026-11-29 19:00 UTC, in the offer's
arguments. The `collect` closed 26 hours later and paid 1 USDC to the owner,
and the escrow is `PaidOut`. Detail:
[rental-week1-payout-mainnet-2026-11-30.txt](../evidence/step7/rental-week1-payout-mainnet-2026-11-30.txt).

**The disputed rental (week #2, escrow #2), resolved by the arbiter.**

| Step | Transaction | Hash on chain |
| --- | --- | --- |
| Issued to the owner | [`8fb3d276…ba0f`](https://stellar.expert/explorer/public/tx/8fb3d2769f2c42859f6be23396469361881c2885dbda5113f999dfd1dc42ba0f) | |
| Listed for rent | [`c98ac6e8…38f1`](https://stellar.expert/explorer/public/tx/c98ac6e89b6b81895e09f7f659411929d2dbc385ebcf6ad31da57a36c63738f1) | |
| Renter's offer, check-in 2026-11-29 19:30 UTC | [`d0afb5f4…9e90`](https://stellar.expert/explorer/public/tx/d0afb5f4c3ba4d3df1c397b42e72ed2d55ee5ca6d625eca7cdaf687bef9a9e90) | |
| Accepted with a proof; 1 USDC into escrow #2 | [`1f5fe891…63bc`](https://stellar.expert/explorer/public/tx/1f5fe8914e43ef9145377a5f3df3b23fe6ab45e755e1fb8bcc34ea07773b63bc) | |
| Renter reports a problem | [`79ad8091…0714`](https://stellar.expert/explorer/public/tx/79ad8091168e15973ca1cbb35da4d4d571ab99aa9ab2a8886f7d33e1c9c00714) | `a2f2b070…d31b` |
| Renter's evidence | [`f9b74171…c8f2`](https://stellar.expert/explorer/public/tx/f9b7417187d9155dd6a3b118f7989ba1ff8e9484e5c3b547072624855f8bc8f2) | `91b2b04e…6f18` |
| Owner's evidence | [`355895e9…ea7a`](https://stellar.expert/explorer/public/tx/355895e9de831250a3723439daf5a60e33ced8ee7b176aa7788e6cf90fadea7a) | `35674fb0…b5a5` |
| **The arbiter's `resolve`: refund the renter** | [`31d924fb…e68d`](https://stellar.expert/explorer/public/tx/31d924fb4758c12e2bb6760ec7618e7b7bb9d3e4e7e522216d3b5ed9da7be68d) | `6b3d831b…1d4b` |

**What to look for:** each hash is the SHA-256 of a file in
[evidence/step7/dispute-escrow2/](../evidence/step7/dispute-escrow2/)
(listed in its `SHA256SUMS`). The files are marked as pilot samples. The
escrow ends `Refunded`, and the 1 USDC is back with the renter. Detail:
[onchain-mainnet-2026-11-29.txt](../evidence/step7/dispute-escrow2/onchain-mainnet-2026-11-29.txt).

**The swap (weeks #4 and #5), both sides passkey wallets.**

| Step | Transaction |
| --- | --- |
| #4 issued to wallet A, #5 to wallet B | [`aef50c04…dcce`](https://stellar.expert/explorer/public/tx/aef50c046137916140bd2435aeb27ac1d324ed80aee88130dba8b0aa3c68dcce), [`d27a9b0d…2a8f`](https://stellar.expert/explorer/public/tx/d27a9b0dfcfce5f0942090ed133130e5e40c7af4ca983d5c97490bbfbff12a8f) |
| A asks for #5's record | [`53a29f0e…74ec`](https://stellar.expert/explorer/public/tx/53a29f0e9b7fd255cdf7b620f7c54a87674ee6fd92fb8f8b883b85e2ee0d74ec) |
| A offers #4 for #5 (swap #1) | [`28fc8c01…0bc`](https://stellar.expert/explorer/public/tx/28fc8c011b16b4441a09537a2b5b72838a158f2bd0b3857a364e8bd956e6d0bc) |
| B asks for #4's record | [`68a27cdb…982f`](https://stellar.expert/explorer/public/tx/68a27cdb12c6db077c74128de280ccf6fb969b8b5bc6ccc990bb9895f1a7982f) |
| B accepts with its proof | [`43352dbd…c1b8`](https://stellar.expert/explorer/public/tx/43352dbdfe4d25778622ab281ce7a87c4e0b2c57e6277a718b22547a4b47c1b8) |
| **A completes: both proofs checked, both weeks move** | [`890857c4…ba00`](https://stellar.expert/explorer/public/tx/890857c4f5ac3e2513b5206ab6ed06b56839cbf2ddd5887bbac1702bf811ba00) |

**What to look for:** one transaction carries two `transfer` events (#5 to
wallet A, #4 to wallet B) and a `swap` event with both new commitments. No
USDC moves. Detail:
[swap-weeks4-5-passkeys-mainnet-2026-11-30.txt](../evidence/step7/swap-weeks4-5-passkeys-mainnet-2026-11-30.txt).

**Nothing private on chain.** All 17 pilot transactions were checked while
their events were still served:
- [check-privacy](../evidence/privacy/2026-11-30-mainnet-pilot.txt): no
  record contents, and of the dispute files only their hashes;
- a [raw-byte scan](../evidence/privacy/2026-11-30-mainnet-pilot-sample-strings.txt)
  for the sample details typed into the issuance forms.

**Week descriptions.** Each pilot week has an attestation, signed by the
issuer with `stellar message sign` (SEP-53), for example
[`/api/attestation/3`](https://quietstay-mainnet.vercel.app/api/attestation/3).
`/verify` checks it against the contract's `issuer()`.

### Phase 3: the SEP-45 web-auth contract (passkey sign-in)

**Claim:** the one contract QuietStay reuses rather than writes has an
`upgrade` function, but nobody can ever call it. It holds no rights and no
money, and the rights contract never calls it.

| | |
| --- | --- |
| Contract (testnet) | [`CBCDSOZPADHMM742JKTM7RBEYJQ7ZPDP6AZ4TU4LFHJ5WHMGCMWF5KGM`](https://stellar.expert/explorer/testnet/contract/CBCDSOZPADHMM742JKTM7RBEYJQ7ZPDP6AZ4TU4LFHJ5WHMGCMWF5KGM), deployed in [`31f48041…`](https://stellar.expert/explorer/testnet/tx/31f480413f355f51a545a2817ccdb1a8e163eab5a49d6f59a92debda5b825ff1) |
| Source | stellar/java-stellar-anchor-sdk @ `dc5817fb`, `soroban/contracts/web-auth`, unmodified ([contracts/vendor/anchor-web-auth/](../contracts/vendor/anchor-web-auth/PINNED.md)) |
| WASM hash | `708cacdcb458f9790bb27da0c706aefe40f299e25cd97798e24547792ef4cbc1`, the same as a build of the pinned source |
| Stored `Admin` | `CDA2IFOTJJMMIKRIP33B4KOUZQMU7FR6SEYNBHY3LQQCBXYJB73C33G2` |
| Contract at that address | **none**. Its id is SHA-256("QuietStay SEP-45 web-auth: no admin"), and putting a contract there would need a SHA-256 preimage |

**What to look for:** on the contract's Stellar Expert page, the instance
storage shows `Admin` equal to `CDA2IFOT…33G2`. The page for
[`CDA2IFOT…33G2`](https://stellar.expert/explorer/testnet/contract/CDA2IFOTJJMMIKRIP33B4KOUZQMU7FR6SEYNBHY3LQQCBXYJB73C33G2)
shows no contract. `upgrade` requires that address's authorization, which can
never be given.

To check from a terminal, on either network:

```
$ npx tsx scripts/check-web-auth.ts --network testnet
testnet web-auth contract CBCDSOZPADHMM742JKTM7RBEYJQ7ZPDP6AZ4TU4LFHJ5WHMGCMWF5KGM (2026-11-19T20:10:11.795Z)
  ✓ WASM 708cacdcb458f9790bb27da0c706aefe40f299e25cd97798e24547792ef4cbc1 = the pinned build
  ✓ stored Admin CDA2IFOTJJMMIKRIP33B4KOUZQMU7FR6SEYNBHY3LQQCBXYJB73C33G2 = the unauthorizable CDA2IFOTJJMMIKRIP33B4KOUZQMU7FR6SEYNBHY3LQQCBXYJB73C33G2
  ✓ no contract instance at CDA2IFOTJJMMIKRIP33B4KOUZQMU7FR6SEYNBHY3LQQCBXYJB73C33G2
upgrade() can never be authorized.
```

The pre-launch checklist repeats it with `--network mainnet`.

### Phase 3: a signing bug caught on testnet, before mainnet

**Claim:** testnet did its job. The first Step 3 deployment had a bug that
made every offer call fail on chain. It was found by the first real
transaction, fixed, covered by tests with real signatures, and the contract
was redeployed. It never reached mainnet.

| | |
| --- | --- |
| Failed transaction | [`32ee3532…5f42`](https://stellar.expert/explorer/testnet/tx/32ee35321401a80e5b1e6752f275febcbcb029fa2317f7eadd74711214dc5f42): `create_rental_offer`, refused with `Error(Auth, InvalidAction)`. Nothing moved; only the fee was charged |
| Superseded contract | [`CDC6XD3WK4GZSJWNBJELDBHAHNPHLS7WL6RZG2KEACC2RGJWCRTGKMZO`](https://stellar.expert/explorer/testnet/contract/CDC6XD3WK4GZSJWNBJELDBHAHNPHLS7WL6RZG2KEACC2RGJWCRTGKMZO), WASM `db92ae3e…b38f`. Left on testnet unchanged; not used |
| Fixed contract | [`CA4B3MIZLWO6NLDOBOZGGXLFTERQN6A76CCYZYGAR7FHJ56I74APPV73`](https://stellar.expert/explorer/testnet/contract/CA4B3MIZLWO6NLDOBOZGGXLFTERQN6A76CCYZYGAR7FHJ56I74APPV73), WASM `c7473e8e…6b6b` |

**The cause.** An offer call sets the buyer's USDC allowance with a call to
`approve` inside the same transaction, and the buyer's signature covers that
call's arguments. One argument was the allowance's expiration, computed as
"the current ledger + 120,960". The buyer signs when the transaction is
simulated; it lands a few ledgers later, when that sum is a different number,
so the signed arguments no longer matched and the network refused it. The unit
tests mocked every signature, and a mock cannot notice a changed argument.

**The fix.** The expiration is now the latest last ledger among the buyer's
live offers, a value fixed by what the buyer signed and by stored state, so it
is the same at simulation and at inclusion (PHASE3_SPEC.md, Step 3
implementation note 10). The tests that would have caught it now exist: they
sign with real ed25519 keys at one ledger and land the call ledgers later
(`real_signature_*` in `contracts/quietstay-rights/src/test_payments.rs`). On
the old rule they fail with the same `Error(Auth, InvalidAction)`.

**What to look for:** on the failed transaction's page, the operation's
authorization holds `approve` with an expiration of 5,957,168, the ledger at
simulation (5,836,208) plus 120,960, and the result is `Error(Auth,
InvalidAction)`. On the fixed contract, the same kind of offer,
[`8d42b704…a529`](https://stellar.expert/explorer/testnet/tx/8d42b704495844beec607290d7f497d4be7b24679372290dbfa26ded2bc9a529),
succeeds; its `approve` expires at the offer's own last ledger.

### Phase 3: no function accepts a token, so a wrong token cannot be named

**Claim:** the contract pays and is paid only in the USDC fixed at
deployment. There is no transaction to show for "wrong token rejected",
because no function takes a token address: a caller has no way to name
another token at all.

| | |
| --- | --- |
| Contract (testnet) | [`CA4B3MIZLWO6NLDOBOZGGXLFTERQN6A76CCYZYGAR7FHJ56I74APPV73`](https://stellar.expert/explorer/testnet/contract/CA4B3MIZLWO6NLDOBOZGGXLFTERQN6A76CCYZYGAR7FHJ56I74APPV73), WASM `c7473e8e…6b6b` |
| `usdc()` read back | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, Circle's testnet USDC (source in [PHASE3_PROGRESS.md, Addresses](./PHASE3_PROGRESS.md#addresses)) |
| The only token address in the interface | `usdc`, an argument of `__constructor` alone. No setter |
| In the source | the contract builds a token client in one place, `payment.rs`, from the stored constructor value ([`payment.rs`](../contracts/quietstay-rights/src/payment.rs)) |
| Unit test | `only_the_constructors_usdc_can_be_moved` ([`test_payments.rs`](../contracts/quietstay-rights/src/test_payments.rs)): a buyer holds a second token and approves it to the contract, then holds no USDC. The seller's acceptance is refused with `BalanceTooLow` (54), nothing moves, and the second token stays in the buyer's account |

The contract's 42 functions, as the network serves them:

```
__constructor  accept_rental  accept_sale  arbiter  balance  burn  cancel_offer
cancel_record_request  collect  commitment  confirm  create_rental_offer
create_sale_offer  decimals  extend_escrow  get_escrow  get_listing  get_offer
get_record_request  get_right  holder  holding  holdings  is_active  issue
issuer  list  max_payment  name  next_escrow_id  next_id  next_offer_id
next_request_id  refund  report_problem  request_record  resolve
submit_evidence  symbol  transfer  unlist  usdc
```

Every `address` argument outside the constructor names a party, never a
token: `accept_rental(owner)`, `accept_sale(seller)`, `balance(id)`,
`burn(from)`, `cancel_offer(buyer)`, `cancel_record_request(requester)`,
`collect(owner)`, `confirm(renter)`, `create_rental_offer(renter)`,
`create_sale_offer(buyer)`, `issue(owner)`, `list(by)`, `refund(owner)`,
`report_problem(renter)`, `request_record(requester)`, `resolve(arbiter)`,
`submit_evidence(by)`, `transfer(from, to)`, `unlist(by)`.

**What to look for:** on the contract's Stellar Expert page, the contract's
code lists the same 42 functions, and only `__constructor` has a `usdc`
argument. From a terminal (2026-11-21):
`stellar contract info interface --id CA4B3MIZLWO6NLDOBOZGGXLFTERQN6A76CCYZYGAR7FHJ56I74APPV73 --network testnet --output json`,
and `stellar contract invoke --id CA4B3MIZ…PPV73 --network testnet --send=no -- usdc`.

### Phase 3: an offer nobody accepts moves no money

**Claim:** making an offer moves no USDC. The money stays in the buyer's
account until the holder accepts with a proof, and if nobody accepts, the
offer expires and nothing has moved at all.

| | |
| --- | --- |
| Record request | [`de2c9d88…0e30`](https://stellar.expert/explorer/testnet/tx/de2c9d883e3789cfba07e055ec35a5a2a8aa79303f5620f45f7aaec2f35d0e30), by `qs-buyer` for week #4 |
| Sale offer #8 | [`b8d98645…dfbb`](https://stellar.expert/explorer/testnet/tx/b8d98645606a3c57f745ef51773d9f0d025aa13692723527c4b9ec62c99adfbb): 1 USDC, open until ledger 5,838,157. Never accepted |
| Contract | [`CA4B3MIZ…PPV73`](https://stellar.expert/explorer/testnet/contract/CA4B3MIZLWO6NLDOBOZGGXLFTERQN6A76CCYZYGAR7FHJ56I74APPV73) (testnet), 2026-11-20 |

USDC balances, read from the USDC contract at each point (7 decimals, so
10,000,000 = 1 USDC):

| When | Ledger | Buyer `GB3VDHPH…UWVQ` | Owner `GBCETLZR…4AYR` | QuietStay contract | Buyer's allowance to the contract |
| --- | --- | --- | --- | --- | --- |
| Before the offer | 5,838,126 | 190,000,000 | 20,000,000 | 10,000,000 | 0 |
| Offer #8 open | 5,838,128 | 190,000,000 | 20,000,000 | 10,000,000 | 10,000,000 |
| Offer #8 expired, never accepted | 5,838,159 | 190,000,000 | 20,000,000 | 10,000,000 | 0 |

The contract's 10,000,000 throughout is escrow #1, the Funded rental from an
earlier run, which this offer does not touch.

**What to look for:** the offer transaction has three events on Stellar
Expert: USDC's `approve` from the buyer to the contract for 10,000,000,
expiring at ledger 5,838,157, and the contract's `allow` and `sale_off`.
There is no `transfer` event: the offer gave the contract permission to take
1 USDC on acceptance, and moved nothing. Neither of the buyer's two
operations changed a balance, and the buyer's account has no operation after
them (Horizon `accounts/GB3VDHPH…UWVQ/operations`, 2026-11-20). The allowance
lapses at the offer's own last ledger, so it reads 0 afterwards.

Reproduce: `npx tsx scripts/step3-evidence.ts unaccepted-offer --contract <C…>`
(the readings are kept in `evidence/step3-testnet-CA4B3MIZ.json`, under
`readings`). Privacy record:
[`evidence/privacy/2026-11-20-step3-CA4B3MIZ-unaccepted-offer.txt`](../evidence/privacy/2026-11-20-step3-CA4B3MIZ-unaccepted-offer.txt).

### Phase 3: a swap of two weeks, and every way it must fail

**Claim:** two holders exchange weeks in one transaction that verifies both
ownership proofs. Both weeks move with new commitments, or neither moves.
Every refusal below was sent on purpose and refused by the contract's own
check, with nothing moved.

| | |
| --- | --- |
| Contract (testnet) | [`CCSL6J5X…ITK7`](https://stellar.expert/explorer/testnet/contract/CCSL6J5X6ZAZETYNFDJK47W7Z6KEGDTSVWMKEO6GSN227UEC4C5FITK7), WASM `76d69e79…dddde`, 2026-11-20 |
| A completed swap (two proofs, one transaction) | [`bafd6e6f…9eb5`](https://stellar.expert/explorer/testnet/tx/bafd6e6fee71169c5258eec7b4ee250d756bf98d306d4ca97bd975c9f1a19eb5): 174,763,775 instructions simulated, 43.7% of the 400 M limit; fee 82,477 stroops |
| The record requests, both directions, before the swap (D4a) | maker's for the taker's week [`249de4e9…adad`](https://stellar.expert/explorer/testnet/tx/249de4e9172069353b9d90f52305a3513b34dcef519f32edc68c71897331adad), taker's for the maker's week [`99d19c8e…0152`](https://stellar.expert/explorer/testnet/tx/99d19c8e82a38788aadc098682abbf0ccdbcff4c461e91d9fe3a848925730152). The offer [`891cb669…a65a`](https://stellar.expert/explorer/testnet/tx/891cb669fc5e79b952e27f3e4fe7dab0078a09d0e67290882d1c7c0e1985a65a) consumes the first, the acceptance [`a6591c4b…365c`](https://stellar.expert/explorer/testnet/tx/a6591c4b822faf82f9e365fc5bb063c4916fe6c604da7700c162c102a220365c) the second |

| Refused | Error | Transaction |
| --- | --- | --- |
| The taker rents the week out after accepting (D5: nothing is locked), then the maker completes | `#4` NotHolder | [`fd6a040f…070d`](https://stellar.expert/explorer/testnet/tx/fd6a040f7b4e869a0232198fb322539d4c94855080cad96d162df3b19798070d) (rental [`60d31006…2c52`](https://stellar.expert/explorer/testnet/tx/60d31006ef16b73c352697ded51b94718e7646d5929c0bd0ef0a8d7c566f2c52)) |
| Completing after the taker withdrew ([`c70fc6e7…4b5b`](https://stellar.expert/explorer/testnet/tx/c70fc6e703de6e2d207d9ca5d1462c2a5cf9e680a08feb5301564522eafe4b5b)) | `#59` AcceptanceNotFound | [`0b55c8ee…ddf6`](https://stellar.expert/explorer/testnet/tx/0b55c8ee99b2b2c3dd6a983412b2df34a66af4dcaecdc44b19c7e6015e45ddf6) |
| The taker's week already transferred: sold ([`f2ac186c…a611`](https://stellar.expert/explorer/testnet/tx/f2ac186c85bf2000e9ec668accdefb6a531e4c3896be83d63531d028a55ba611)) after accepting | `#19` CommitmentMismatch | [`3152ea4a…7a12`](https://stellar.expert/explorer/testnet/tx/3152ea4a301e7ff24915a2726786ce2a4a90759d1f634f97534c75b101ac7a12) |
| Someone else accepts with the holder's proof | `#21` WrongAccount | [`8b8ef24a…c47c`](https://stellar.expert/explorer/testnet/tx/8b8ef24ab833874c6527252f7e4157d6db0c7949d6eb84c7a8df72fb0a40c47c) |
| Someone else accepts with a proof of their own | `#19` CommitmentMismatch | [`7e675e57…562c`](https://stellar.expert/explorer/testnet/tx/7e675e577c47fc9d9deebe3434041b56931ae23643b11801bb56e94324c2562c) |
| An acceptance with a record request for the wrong week | `#61` RequestRightMismatch | [`b24582e8…6202`](https://stellar.expert/explorer/testnet/tx/b24582e8cc18ad9c199cbd7f5ebe588f18adc44192b1ae803158e157ceea6202) |
| A reused proof: swap ([`a9d3b3e1…2d7c`](https://stellar.expert/explorer/testnet/tx/a9d3b3e1b207bc5fa04829e7a37a8a63b7da34728bf1396fdfbb776a38d82d7c)), swap back to the original secrets ([`172e7553…d7db`](https://stellar.expert/explorer/testnet/tx/172e7553afcb026068d27690974f755ba84415d3c354cad369f94920b5c8d7db)), then the first swap's proof replayed | `#27` NullifierUsed | [`5902f48a…dc15`](https://stellar.expert/explorer/testnet/tx/5902f48a580fe3843686b5153de72c82496678e3888255c9969e9420fa90dc15) |
| One side expired: the maker's week reached the end of its validity while the swap was pending | `#6` RightExpired | [`78106396…e8d5`](https://stellar.expert/explorer/testnet/tx/7810639603ca63c8855022b17de7a9b570e888cbd1da16b11043f3449e26e8d5) |
| One side expired: the maker's proof past its window | `#24` ProofExpired | [`8b7b21e3…8273`](https://stellar.expert/explorer/testnet/tx/8b7b21e3a4b9191be819cc82cd528e2846edfee29287488916ad8097cee88273) |

**What to look for:** on the completed swap's page, one `complete_swap`
call, two `transfer` events (one each way, each with the week's new
commitment) and one `swap` event. On each refused transaction, the result
is `invokeHostFunctionTrapped` and the diagnostic events carry the error in
the table. For the replay, the two commitments after the swap back are the
ones the weeks were issued with, so only the nullifier stands between the old
proof and a second swap.

Reproduce: `npx tsx scripts/step4-swap-measure.ts` and
`npx tsx scripts/step4-evidence.ts <requests-rented|sold|replay|expired>`,
each with `--contract <C…>`. The log, with readings, is
[`evidence/step4-testnet-CCSL6J5X.json`](../evidence/step4-testnet-CCSL6J5X.json).
The privacy records are `evidence/privacy/2026-11-20-step4-CCSL6J5X-*.txt`.
