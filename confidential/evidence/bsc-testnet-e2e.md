# End-to-end run on BNB Smart Chain testnet

Contract [`0x521aBbdF46051848f3B0a9D9a0B960c02eb96d8A`](https://testnet.bscscan.com/address/0x521aBbdF46051848f3B0a9D9a0B960c02eb96d8A) · token cUSDC [`0xbD875FBC6048461f703691793049Da082CeF9e78`](https://testnet.bscscan.com/address/0xbD875FBC6048461f703691793049Da082CeF9e78) · run 2026-12-18T17:38:25.391Z

Produced by `npm run e2e` (scripts/e2e.mjs) with real FHE: Zama's relayer, coprocessors and key management network.

| # | Step | Result | Transaction |
|---|---|---|---|
| 1 | Fund payer with 0.05 tBNB for fees | mined | [0x3ad510e2…](https://testnet.bscscan.com/tx/0x3ad510e24ac88dba008375acf80c84017a4f64700845a8d07bcc5fd0e4957e31) |
| 2 | Mint 1,000 USDCMock to payer (public, test token) | mined | [0x18ba2029…](https://testnet.bscscan.com/tx/0x18ba2029d70ea58066b73ae805d19c5e8f8882544fce5c8db35422bbb1bfb893) |
| 3 | Wrap 1,000 into confidential cUSDC | mined | [0x9ece978c…](https://testnet.bscscan.com/tx/0x9ece978cc3f99e7b9b5be6ee4b7a6e359a482fa597c5d813a5b78180882c84f4) |
| 4 | Payer sets WeepConfidentialPay as cUSDC operator (24h) | mined | [0x77e1011e…](https://testnet.bscscan.com/tx/0x77e1011e7bebc4926cc3bb471f3a71806f45cdd1079d7b7ab7bab1631d91e164) |
| 5 | Deposit 600 cUSDC into the treasury (amount encrypted in the input) | mined | [0x107ba56e…](https://testnet.bscscan.com/tx/0x107ba56e97d790e625a7489fb413db5ae18245a57441249c6c05f36313bfbdb4) |
| 6 | Set encrypted policy: budget $300 per payout, reserve $50 | mined | [0x0f218e07…](https://testnet.bscscan.com/tx/0x0f218e07840b79888ad6d2ab18604ea7b784045a90d43b7180db1599ee5c40b0) |
| 7 | Payout A (valid): Ama $120, Kai $100, Deployer $80, auditor named | payout #0, 2,519,281 gas | [0xe6c8b75e…](https://testnet.bscscan.com/tx/0xe6c8b75e9d58f06081422caa244d0975d972634cd77c78cb45e1a75c7f57f5da) |
| 8 | Payout B (over the $300 budget): Ama $200, Kai $150, Deployer $10 | payout #1, 2,389,115 gas | [0x6fab26b5…](https://testnet.bscscan.com/tx/0x6fab26b50c83c7379365e07e7c7121f6f576740dbc7bd0ef4bd4d58eab32c0f8) |
| 9 | Payout with payout A's reference again | refused with RefAlreadyUsed |  |
| 10 | Payer opens payout A | ok=true, total $300.00, rows $120.00 / $100.00 / $80.00 |  |
| 11 | Payer opens payout B | ok=false, total $0.00, rows $0.00 / $0.00 / $0.00 |  |
| 12 | Ama opens her own rows | payout A $120.00, payout B $0.00 |  |
| 13 | Ama tries to open Kai's row in payout A | denied |  |
| 14 | Auditor opens payout A's total | $300.00 |  |
| 15 | Auditor tries to open Ama's row in payout A | denied |  |
| 16 | Outsider tries to open Ama's row in payout A | denied |  |
| 17 | Outsider tries to open payout A's total | denied |  |
| 18 | Payer's treasury after both payouts | $300.00 |  |
| 19 | Ama's cUSDC balance (opened by Ama) | $120.00 |  |

## Checks

- ✅ validPaidInFull
- ✅ overBudgetHeld
- ✅ replayRefused
- ✅ recipientSeesOwn
- ✅ auditorSeesTotalOnly
- ✅ othersDenied
- ✅ treasuryConserved

## Wallets

- deployer: [`0xDa361E3aDa8DE22233704a04401bDb80eCa9d223`](https://testnet.bscscan.com/address/0xDa361E3aDa8DE22233704a04401bDb80eCa9d223)
- payer: [`0x0FC2962648fDb5180712CFA5D9C8b814F8C11c46`](https://testnet.bscscan.com/address/0x0FC2962648fDb5180712CFA5D9C8b814F8C11c46)
- ama: [`0x3Eeb3Cf83ba9088C828FB82940ac5E0003363962`](https://testnet.bscscan.com/address/0x3Eeb3Cf83ba9088C828FB82940ac5E0003363962)
- kai: [`0xEe049e92592C4dE41568776DaD6884b6042F4A94`](https://testnet.bscscan.com/address/0xEe049e92592C4dE41568776DaD6884b6042F4A94)
- auditor: [`0x18613767d6fA919cb385e6a6924e1c2E6b5Dc8B2`](https://testnet.bscscan.com/address/0x18613767d6fA919cb385e6a6924e1c2E6b5Dc8B2)
- outsider: [`0x0D9c11bFf998d7505a633FD16ae832fAD91fFdCC`](https://testnet.bscscan.com/address/0x0D9c11bFf998d7505a633FD16ae832fAD91fFdCC)
