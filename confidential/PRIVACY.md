# Privacy model

What clan's private payouts keep secret, from whom, and what they don't. Everything here is enforced by the contract ([`WeepConfidentialPay.sol`](src/WeepConfidentialPay.sol)) and Zama's access control list (ACL), and each row is checked by a test ([`test/WeepConfidentialPay.t.sol`](test/WeepConfidentialPay.t.sol)) and by the live run ([`evidence/bsc-testnet-e2e.md`](evidence/bsc-testnet-e2e.md)).

## Would it break if the data were public?

Yes. A team payout made in public tells everyone, permanently, what each person is paid. That includes the people being paid alongside you, a competing employer, and anyone who ever learns your address. Salaries, bonuses, tip shares and prize splits are exactly the numbers people keep private off-chain. On a public chain clan could only offer them in the open, and most teams wouldn't use it. Encrypted amounts are the condition for the product to exist on-chain at all.

## Who can open what

| Data | Payer | Each recipient | Other recipients in the same payout | Named auditor | Anyone else |
|---|---|---|---|---|---|
| Each person's amount | ✅ all rows | ✅ **own row only** | ❌ | ❌ | ❌ |
| The payout's total | ✅ | ❌ | ❌ | ✅ | ❌ |
| Whether it paid or was held (`ok`) | ✅ | ❌ (sees a $0 row when held) | ❌ | ❌ | ❌ |
| Payer's treasury balance | ✅ | ❌ | ❌ | ❌ | ❌ |
| Payer's budget and reserve | ✅ | ❌ | ❌ | ❌ | ❌ |
| cUSDC balance (token) | own | own | own | own | ❌ |
| Who paid whom (addresses) | public | public | public | public | **public** |
| How many people, when, policy version, reference | public | public | public | public | **public** |

✅ means the contract grants that wallet ACL permission on the handle (`FHE.allow`). Opening it also needs the wallet's own EIP-712 signature, checked by Zama's key management network, which re-encrypts the value to a key only that browser holds. ❌ means no permission exists: the network refuses, whoever asks.

Tests that prove each ❌: `test_pay_happyPath_eachSeesOnlyTheirOwn` (co-recipient, auditor and outsider denied a row; outsider denied `ok`), `test_deposit_movesActualAmount_andOnlyPayerCanRead` (outsider denied the treasury), `test_policy_readableByPayerOnly_andClearable` (outsider denied the budget).

## What stays public, by design

- **Addresses.** Who paid whom is visible, here and in the token's own `ConfidentialTransfer` events. clan is confidential, not anonymous. Hiding the graph needs stealth addresses or a mixer, which is out of scope and legally different.
- **Head count and timing.** The number of recipients and when the payout happened.
- **That a payout happened.** A held payout still sends an encrypted zero to every row, so it costs the same, emits the same events and looks the same as a paid one. Observers cannot tell paid from held.

## What never leaves the browser in plain form

- The payout sentence and every amount. On the private page, sentences are read by fixed rules on the device ([`parse.ts`](../frontend/src/app/confidential/parse.ts)). The rest of clan uses a model to read sentences; the private page does not, so no amount reaches any server, model or analytics.
- Amounts are encrypted by Zama's SDK in the browser, with one zero-knowledge proof per payout that binds them to this wallet and this contract. Nobody can replay the ciphertext from another wallet: `FHE.fromExternal` rejects it (`test_proofBoundToSender_rejectsReplayByAnotherWallet`).
- Opened values are shown on screen only. They are never sent anywhere or written to storage by clan. Zama's SDK caches decryptions in the browser's own IndexedDB, per wallet.

## Least privilege, line by line

| Handle | Allowed | Why |
|---|---|---|
| treasury | contract, payer | The payer manages it; nobody else needs it |
| budget, reserve | contract, payer | Same |
| row amount (as transferred) | contract, payer, that recipient | The payer keeps a receipt; the recipient knows what they got |
| total | contract, payer, auditor (if named) | An auditor checks spend without seeing salaries |
| ok | contract, payer | Only the payer needs to know a payout was held |
| amount sent to the token | token, **transiently** (this transaction only) | The token needs it to transfer; it is not kept |

The contract has no owner and no admin. No key can grant itself access to anyone's data later.
