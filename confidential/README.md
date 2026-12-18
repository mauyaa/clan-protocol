# clan private payouts

**Pay your team in one transaction. Nobody else sees the amounts.**

clan works out every share to the cent, encrypts each amount in the payer's browser with the [Zama Protocol](https://docs.zama.org), and pays everyone at once in confidential USDC on BNB Smart Chain. The contract checks the payer's treasury, budget and reserve without ever seeing a number. Each person can open only what they were paid; a named auditor can open the total and nothing else.

[Open the app](https://clanprotocol.vercel.app/confidential) · [Privacy model](PRIVACY.md) · [Threat model](THREAT_MODEL.md) · [Live run with transactions](evidence/bsc-testnet-e2e.md) · [Contract](src/WeepConfidentialPay.sol)

Built for the BNB Chain Privacy Hackathon, Zama track (Confidential Onchain Finance).

---

## Why it has to be private

A group payout on a public chain publishes what each person earns, permanently, to their co-workers, competitors and anyone who knows their address. Salaries, tip shares, bonuses and prize splits are exactly what people keep private off-chain. Tools that pay many addresses at once in public (batch senders, streaming payroll) work, but every amount stays on the record. Encrypted amounts are what make on-chain group pay usable for real teams. [PRIVACY.md](PRIVACY.md) has the full who-can-see-what matrix.

## Judge path: 5 minutes

1. **Watch it work with no setup.** [evidence/bsc-testnet-e2e.md](evidence/bsc-testnet-e2e.md) is a real run on BNB Smart Chain testnet. Every step links to its transaction, covering a valid payout, an over-budget payout that pays nobody, a refused replay, and three refused decryptions.
2. **See it with no wallet.** [clanprotocol.vercel.app/confidential](https://clanprotocol.vercel.app/confidential) shows the live run's two payouts, read from the chain: one paid everyone, one went over budget and paid nobody. Nothing on-chain says which; *Which one paid?* gives the published answer.
3. **Try it.** Open the same page with MetaMask (or any browser wallet) and some [testnet tBNB](https://www.bnbchain.org/en/testnet-faucet).
   - **Send:** *+ Add money* (type an amount, swipe; one gesture mints test dollars, wraps them into cUSDC and deposits them encrypted) → tap *+* to add each person, or paste a list → type how much → *Check it* → swipe to pay → *Show amounts*. *What everyone else sees* shows the same payment as the chain shows it: ciphertext.
   - **Received:** switch to a recipient wallet and press *Show my amounts*. Only your own opens.
4. **Run the tests** (no wallet, about a minute):
   ```bash
   cd confidential && npm ci && npm test
   ```

## What stays encrypted, and who can decrypt

| | Payer | Recipient | Auditor | Anyone |
|---|---|---|---|---|
| Each amount | all | **own only** | – | – |
| Payout total | ✅ | – | ✅ | – |
| Paid or held | ✅ | – | – | – |
| Treasury, budget, reserve | ✅ | – | – | – |
| Addresses, count, time | public | public | public | public |

A held payout sends an encrypted zero to every row, so it looks exactly like a paid one.

## How it works

```mermaid
flowchart LR
  subgraph Browser["Payer's browser"]
    S["'Split $90 between 0xA, 0xB, 0xC'"] --> P["parse.ts + allocate.ts<br/>exact cents, on device"]
    P --> E["Zama SDK<br/>encrypt 3 × euint64<br/>one ZK proof"]
  end
  E -->|"handles + proof"| C
  subgraph BSC["BNB Smart Chain testnet"]
    C["WeepConfidentialPay<br/>ok = rows > 0 ∧ total ≤ treasury<br/>∧ total ≤ budget ∧ reserve kept"]
    C -->|"select(ok, amount, 0)"| T["cUSDC (ERC-7984)<br/>confidentialTransfer × 3"]
    C -->|"FHE.allow"| ACL["Zama ACL"]
  end
  subgraph Zama["Zama Protocol"]
    CO["Coprocessors<br/>FHE compute"]
    KMS["KMS<br/>threshold decryption"]
  end
  C -.->|"symbolic ops"| CO
  R["Recipient's browser"] -->|"EIP-712 signature"| KMS
  KMS -->|"checks ACL,<br/>re-encrypts to their key"| R
```

```mermaid
sequenceDiagram
  actor Payer
  participant App as clan (browser)
  participant Pay as WeepConfidentialPay
  participant Token as cUSDC
  actor Ama as Recipient
  Payer->>App: Write the payout, check the exact amounts
  App->>App: Encrypt every amount (Zama SDK, WASM)
  Payer->>Pay: pay(recipients, handles, proof, ref, auditor)
  Pay->>Pay: Encrypted checks → ok (no branch on secrets)
  loop each row
    Pay->>Token: confidentialTransfer(row, select(ok, amount, 0))
    Token-->>Pay: amount actually transferred
    Pay->>Pay: allow(row amount → payer, recipient)
  end
  Pay-->>Payer: PayoutCreated(id, payer, count, ref) — no amounts
  Ama->>App: Reveal my amount (sign once)
  App-->>Ama: $30.00 (Kai's row: refused)
```

## Contract

[`WeepConfidentialPay.sol`](src/WeepConfidentialPay.sol) is one contract, one token per deployment, with no owner and no admin.

| Function | What it does |
|---|---|
| `deposit(encAmount, proof)` | Pulls cUSDC into the caller's treasury (needs `setOperator` on the token first); credits what actually moved |
| `withdraw(encAmount, proof)` | Returns up to the treasury; more than it holds moves nothing |
| `setPolicy(encBudget, encReserve, proof)` / `clearPolicy()` | Encrypted most-per-payout and must-keep amounts, versioned |
| `pay(recipients, encAmounts[], proof, ref, auditor)` | Up to 10 people, all-or-nothing, one proof for every amount, refuses a reused `ref` |
| `payout(id)`, `paidTo(id, who)`, `paidAll(id)`, `treasuryOf`, `policyOf`, `payoutsSentBy`, `payoutsReceivedBy` | Handles for the app to open, according to the ACL |

Design notes:
- **All or nothing, without revealing which.** One encrypted `ok` gates every row through `FHE.select`. Nothing branches on a secret, so a held payout costs the same and emits the same events.
- **Actual, not requested.** Treasury and receipts use the amount the token reports as transferred.
- **Exact to the cent, off-chain.** Shares are worked out in the browser ([`allocate.ts`](../frontend/src/app/allocate.ts)) and encrypted as exact amounts. We measured the alternative, splitting an encrypted pool by encrypted percentages on-chain: each encrypted × encrypted multiply-divide lengthens one dependent chain, and two people already exceeded the coprocessor's 5M per-transaction depth limit (5.26M). Exact amounts pay 10 people at 3.78M depth.
- **Bounded.** 10 recipients and $1,000,000 per row keep totals far from 64-bit wraparound and the whole payout inside one transaction's FHE budget.

### Coprocessor budget (HCU)

Measured in the Foundry tests with Zama's cleartext stack (`test_hcu_fullPayout_fitsOneTransaction`), with an active policy, 10 recipients:

| | Used | Limit per transaction | Headroom |
|---|---|---|---|
| Total HCU | 10,369,672 | 20,000,000 | 48% |
| Deepest chain (depth) | 3,777,032 | 5,000,000 | 24% |

## Tests

```bash
npm test            # 18 tests incl. a 256-run fuzz of conservation and all-or-nothing
npm run gas         # gas report
```

The tests run on [`@fhevm/forge`](https://www.npmjs.com/package/@fhevm/forge), Zama's Foundry kit, which runs real ACL checks, per-wallet user decryption and HCU metering in memory. The suite covers deposits, withdrawals (including overdraw and someone else's treasury), the policy (over budget, below reserve, exactly at both), zero and oversized rows, the recipient-list rules, replayed references, proofs replayed by another wallet, denied decryption for a co-recipient, the auditor and an outsider, the HCU budget, and a fuzz test that tokens are conserved and every payout is all-or-nothing. Latest run: [evidence/test-report.md](evidence/test-report.md).

## Run and deploy

```bash
npm ci
cp .env.example .env           # PRIVATE_KEY of a funded BSC testnet wallet
npm run deploy:bsc-testnet     # prints the WeepConfidentialPay address
npm run verify:bsc-testnet     # Sourcify, with WEEP_CONFIDENTIAL_PAY set in .env
npm run e2e                    # full live run; writes evidence/bsc-testnet-e2e.{json,md}
```

The app: set `NEXT_PUBLIC_CONFIDENTIAL_PAY` in `frontend/.env.local` and run `npm run dev` in `frontend/`, then open `/confidential`. The Zama testnet relayer needs no API key.

## Deployment (BNB Smart Chain testnet, chain 97)

| | Address |
|---|---|
| WeepConfidentialPay | [`0x521aBbdF46051848f3B0a9D9a0B960c02eb96d8A`](https://testnet.bscscan.com/address/0x521aBbdF46051848f3B0a9D9a0B960c02eb96d8A) · [source verified on Sourcify](https://repo.sourcify.dev/97/0x521aBbdF46051848f3B0a9D9a0B960c02eb96d8A) (exact match) · [deploy transaction](https://testnet.bscscan.com/tx/0x73da35904ded3bd39678c5319b0934b4571afb201d038d92414defa31996f178) |
| cUSDC (Zama, ERC-7984 wrapper) | [`0xbD875FBC6048461f703691793049Da082CeF9e78`](https://testnet.bscscan.com/address/0xbD875FBC6048461f703691793049Da082CeF9e78) |
| USDCMock (underlying, open mint) | [`0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc`](https://testnet.bscscan.com/address/0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc) |
| Zama ACL | [`0x9Adac873Ae2f737AF011f0778305Cff0B220ac36`](https://testnet.bscscan.com/address/0x9Adac873Ae2f737AF011f0778305Cff0B220ac36) |

## Mainnet readiness

What's done: no admin keys, re-entrancy guards, actual-amount accounting, bounded FHE cost measured against the per-transaction limits, a fuzz-tested conservation property, a threat model with a test per threat, CI. What's left before mainnet: an independent audit, real cUSDC, a relayer API key served through a backend proxy (Zama's recommendation for mainnet browser apps), and the payer-side recurring schedule.

## Roadmap

1. **Now:** private group payouts with encrypted budget and reserve, recipient and auditor views.
2. **Next:** recurring private payroll (same recipients, monthly), CSV import, and per-auditor scopes over a date range.
3. **Then:** private tip pools for clan's business side, where staff see their own share and the owner sees the total.

## Business model

The same as clan's public side: a small fee on each payout, shown before signing and paid on top so recipients get 100%. Private payouts are the premium tier, for teams whose pay must not be public.

## License

[MIT](../LICENSE)
