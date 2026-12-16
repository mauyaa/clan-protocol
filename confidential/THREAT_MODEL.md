# Threat model

Scope: [`WeepConfidentialPay.sol`](src/WeepConfidentialPay.sol), the private page ([`frontend/src/app/confidential`](../frontend/src/app/confidential)) and its use of Zama's SDK. Testnet preview; not audited.

## Assets

1. Each payer's cUSDC held in the contract (their treasury).
2. The confidentiality of every amount, total, treasury, budget and reserve.
3. Payers' intent: a payout either matches what they reviewed, or nothing moves.

## Trust assumptions

- **Zama Protocol.** FHE computation by the coprocessors, decryption by the threshold key management network (KMS), and the ACL contract enforcing who may decrypt. If a KMS threshold colluded, confidentiality (not funds) would be lost. That is the protocol's assumption, not one clan adds.
- **The token.** cUSDC is Zama's ERC-7984 wrapper over a mock USDC on testnet. clan records the amount the token reports as transferred, so a token that moves less than asked can't make clan's books wrong.
- **The browser.** Amounts are typed and encrypted on the payer's device. Malware on that device sees what the payer sees.
- **No admin.** There is no owner, pause, upgrade or rescue function. Nobody, including the team, can move a payer's treasury or grant access to anyone's data.

## Threats and mitigations

| # | Threat | Mitigation | Test or evidence |
|---|---|---|---|
| T1 | Someone opens an amount they weren't paid | ACL grants each row only to payer and recipient; KMS refuses others | `test_pay_happyPath_eachSeesOnlyTheirOwn`, e2e steps "tries to open" |
| T2 | A co-recipient learns others' pay | Rows are separate handles with separate permissions | same |
| T3 | Auditor overreach | Auditor gets the total handle only | same, plus e2e "Auditor tries to open Ama's row" |
| T4 | Observer infers a held payout from a revert or missing transfers | No plaintext branch; held payouts send encrypted zeros to every row, with identical events | `test_pay_shortTreasury_paysNobody` (recipient sees $0) |
| T5 | Paying more than the treasury holds, or than the budget allows | Encrypted checks (`FHE.le`), all-or-nothing via `FHE.select` | `test_pay_shortTreasury_paysNobody`, `test_policy_overBudget_paysNobody`, `test_policy_belowReserve_paysNobody` |
| T6 | Partial payment (some rows paid, others not) | One `ok` for the whole payout; every row is `select(ok, amount, 0)` | fuzz `testFuzz_conservation_allOrNothing` |
| T7 | Overflow wraps a huge row into a small total | Each row ≤ 1,000,000 tokens, ≤ 10 rows: totals stay far below 2⁶⁴; any wrap only happens when `ok` is already false | `test_pay_rowAboveCap_paysNobody`, fuzz |
| T8 | Zero-amount rows used to probe or spam | Any zero row holds the whole payout | `test_pay_zeroRow_paysNobody` |
| T9 | Double payment from a retried click or replayed transaction | Per-payer reference, refused if reused (`RefAlreadyUsed`) | `test_reverts_onRepeatedRef_noDoublePay`, e2e replay step |
| T10 | Ciphertext lifted from one wallet's transaction and replayed by another | `FHE.fromExternal` binds the proof to sender and contract | `test_proofBoundToSender_rejectsReplayByAnotherWallet` |
| T11 | Draining someone else's treasury | Treasuries are keyed by `msg.sender`; withdraw is select-capped to the caller's own | `test_withdraw_cannotTouchSomeoneElsesTreasury` |
| T12 | Accounting drift if the token moves less than asked | Treasury and receipts use the token's returned `transferred` amount | `test_deposit_moreThanWalletHolds_movesNothing`, fuzz conservation |
| T13 | Payout too large for the coprocessor's per-transaction budget | At most 10 recipients; measured at 10.4M of 20M HCU and 3.8M of 5M depth | `test_hcu_fullPayout_fitsOneTransaction` |
| T14 | Duplicate, zero, self, contract or token recipients | Reverts before any FHE work | `test_reverts_onBadRecipientLists` |
| T15 | Re-entrancy through the token | `nonReentrant` on every function that calls the token (`deposit`, `withdraw`, `pay`) | design |
| T16 | Amounts leaking through the app (analytics, model, logs) | Private page parses on-device with fixed rules, makes no clan server calls, never stores opened values | [`parse.ts`](../frontend/src/app/confidential/parse.ts), [`fhe.ts`](../frontend/src/app/confidential/fhe.ts) |
| T17 | Wrong network or wallet switches mid-session | Session is keyed to wallet and chain 97; any change drops it | [`ConfidentialApp.tsx`](../frontend/src/app/confidential/ConfidentialApp.tsx) |

## Known limits

- Addresses, counts and timing are public (see [PRIVACY.md](PRIVACY.md)).
- The operator approval (`setOperator`) lets the contract pull cUSDC only through `deposit`, which only credits the caller's own treasury. Approvals expire (30 days in the app, 24 hours in the e2e run).
- Testnet tokens and testnet Zama infrastructure. Before mainnet: an independent audit, a real cUSDC, and a relayer API key served through a backend proxy as Zama recommends.
