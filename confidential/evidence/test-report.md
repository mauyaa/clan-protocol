# Test report

`npm test` (forge test, @fhevm/forge 0.14.2, solc 0.8.27 via-IR), 2026-12-16.

**18 passed, 0 failed.**

| | Test | Gas |
|---|---|---|
| ✅ | `testFuzz_conservation_allOrNothing` | 256 fuzz runs, mean 3,274,495 |
| ✅ | `test_deposit_moreThanWalletHolds_movesNothing` | 745,941 |
| ✅ | `test_deposit_movesActualAmount_andOnlyPayerCanRead` | 755,702 |
| ✅ | `test_hcu_fullPayout_fitsOneTransaction` | 8,506,269 |
| ✅ | `test_pay_happyPath_eachSeesOnlyTheirOwn` | 3,338,701 |
| ✅ | `test_pay_rowAboveCap_paysNobody` | 3,542,179 |
| ✅ | `test_pay_shortTreasury_paysNobody` | 3,267,928 |
| ✅ | `test_pay_zeroRow_paysNobody` | 3,254,240 |
| ✅ | `test_policy_belowReserve_paysNobody` | 3,796,283 |
| ✅ | `test_policy_overBudget_paysNobody` | 3,810,290 |
| ✅ | `test_policy_readableByPayerOnly_andClearable` | 489,410 |
| ✅ | `test_policy_withinBudgetAndReserve_pays` | 3,796,920 |
| ✅ | `test_proofBoundToSender_rejectsReplayByAnotherWallet` | 209,027 |
| ✅ | `test_reads_indexesAndUnknownIds` | 3,262,735 |
| ✅ | `test_reverts_onBadRecipientLists` | 792,874 |
| ✅ | `test_reverts_onRepeatedRef_noDoublePay` | 3,570,254 |
| ✅ | `test_withdraw_cannotTouchSomeoneElsesTreasury` | 1,502,859 |
| ✅ | `test_withdraw_returnsFunds_andOverdrawMovesNothing` | 2,100,366 |

## FHE budget for a full payout (10 recipients, policy on)

| Meter | Used | Limit |
|---|---|---|
| HCU per tx | 10,369,672 | 20,000,000 |
| HCU depth | 3,777,032 | 5,000,000 |

The fuzz test checks, for random treasuries and amounts, that the treasury plus everything paid equals what was deposited, that the contract holds exactly the treasury, and that a payout pays every row in full or nobody.
