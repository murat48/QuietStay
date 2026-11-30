# A funded test account for a reviewer

The mainnet app is open to everyone for browsing and for checking weeks on
`/verify`, with no wallet. Transactions that move money or a right are
limited to test accounts the builder controls. A reviewer who wants to try
the full flow can ask for one of these accounts. This page says how that
works.

**No secret key is handed over.** The reviewer makes their own passkey
wallet in the app, and the key stays on their device. The builder only sends
that wallet a small amount of test money and issues it a sample week.

## For the reviewer

You need a desktop Chrome with passkeys (Windows Hello, or Google Password
Manager). It takes about 10 minutes, plus the builder's reply.

1. **Make your wallet.**
   - Open <https://quietstay-mainnet.vercel.app>.
   - Choose **Use a passkey**, then **Create a passkey wallet**.
   - Your device asks you to create a passkey. The wallet is created on
     mainnet, and the app's fee account pays for it.
   - Use the same browser for everything after this: the app finds your
     wallet only in the browser that created it.
2. **Send the builder your wallet's address.** Copy the `C…` address from
   the **Wallet** page, and send it through the channel you asked on.
3. **Ask for a week**, if you want to sell, rent out or swap. On **Issue**,
   fill in **Request issuance** with any sample details. The builder issues
   the week to your wallet and signs its description.
4. **Try the flows.** The builder confirms when your wallet holds its USDC
   and week. Then you can:
   - **Rent** one of the builder's listed weeks: make an offer on `/stays`
     and approve it with your passkey. The 1 USDC waits in escrow, and you
     can report a problem until 24 h after check-in.
   - **Sell or rent out** your own week. You approve your acceptance with
     your passkey, and your browser makes the ownership proof.
   - **Swap** your week for one of the builder's weeks on `/swap`.

   Every transaction you approve shows on Stellar Expert. Your wallet
   `C…` is in its authorization, and the fee account `GAFUKNHZ…7NS4` pays
   the fee.

**Good to know:**
- The money is real USDC, but only 1 USDC, and it stays inside QuietStay:
  the Wallet screen has no send-out, so it leaves your wallet only as a
  QuietStay payment.
- The weeks are sample rights with no legal or resort standing.
- See the [known limitations](./DESIGN.md#phase-3-pilot-known-limitations).

## For the builder

The builder runs every mainnet command in their own terminal, as in the rest
of the pilot. Before sending anything, check that the pilot total stays
within 5 USDC.

1. **Fund the reviewer's wallet with 1 USDC** from the buyer account. Build
   the envelope, review it, then sign and send it:

   ```bash
   cd ~/QuietStay/QuietStay
   source ~/qs-main/step6/env.sh
   R=C...                      # the reviewer's wallet address
   stellar contract invoke --id CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75 \
     --source-account "$QS_MAIN_BUYER" --network mainnet --build-only \
     -- transfer --from "$QS_MAIN_BUYER" --to "$R" --amount 10000000 \
     > ~/qs-main/pilot/fund-reviewer.raw.xdr
   stellar tx simulate --network mainnet --source-account "$QS_MAIN_BUYER" \
     "$(cat ~/qs-main/pilot/fund-reviewer.raw.xdr)" > ~/qs-main/pilot/fund-reviewer.xdr
   export QS_PILOT_ACCOUNTS="$QS_PILOT_ACCOUNTS,$R"
   scripts/mainnet-sign-submit.sh ~/qs-main/pilot/fund-reviewer.xdr qs-main-buyer --network mainnet
   ```

   The review must show one `transfer` of `10000000` (1 USDC) to the
   reviewer's `C…`, not to the rights contract (`tx-review` refuses that).
2. **Issue the reviewer's week**, if they asked for one. On `/issue`, sign in
   as the issuer with the CLI, pick the reviewer's request, save the
   envelope and sign it with `mainnet-sign-submit.sh … qs-main-issuer`. Then
   sign its attestation with `stellar message sign`, as for the pilot weeks.
3. **List a week for them to rent**, at 1 USDC, from the owner account.
4. **Record the account** in PHASE3_PROGRESS.md: the reviewer's address, the
   funding hash and what they did.

The fee account pays for the reviewer's passkey transactions. Check its
balance first; it holds a few XLM, and the app's rate limits apply.
