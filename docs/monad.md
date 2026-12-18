# clan on Monad testnet

The public payments and tip pools: how to try them, how they work, the contracts, fees and security.

## Try it in two minutes

1. **Open the live app.** Go to [clanprotocol.vercel.app](https://clanprotocol.vercel.app), choose **Get started**, keep **Individual**, and open **Send**.
2. **Describe a payment.** Paste `$100 split equally between ama@example.com, kai@example.com and sam@example.com` and press the arrow button. clan shows $33.34, $33.33 and $33.33, notes that one person gets 1¢ more so it's exact, and shows the $0.30 clan fee on top.
3. **Send it.** Sign in with any email. clan covers the network fee and adds test dollars if you're short, then pays all three in one transaction and shows the receipt, with the fee read back from Monad. If you connect your own wallet instead, it needs a little test MON from the [Monad faucet](https://faucet.monad.xyz).
4. **Check the chain.** Open the receipt link, or inspect our own run: [a $100.00 payment to three people, plus the $0.30 fee](https://testnet.monadexplorer.com/tx/0x6f4558cbc4837385f5d5b198cdf2059d571d223fb382d014ab9159786b71b3c0). The explorer shows $33.34, $33.33 and $33.33 arriving, and $0.30 going to clan.
5. **Try the business side.** Switch to **Business** and open the **Merchant Portal**. Describe a team, for example `Sam (sam@example.com) and Ama (ama@example.com) serve, Kai (kai@example.com) cooks, 70% floor 30% kitchen`. Save it, and one confirmation creates your own pool. **See what customers see** opens your table code.
   - Tip Sam by name, or tip the team. Each shows its 0.5% fee first.
   - Open **Split details** and pay the team out. Anyone can do this.
6. **Read the contracts.** Every contract's source is verified on MonadVision (see [Contracts](#contracts)).
7. **Run the tests.**
   - `cd contracts && npm install && npm test` gives 39 passing tests.
   - `npx hardhat coverage` reports 100% of contract lines and 92.98% of contract branches.
   - `cd frontend && npm test` gives 28 tests, including 5,000 random payment plans.

   See [Evidence](evidence.md) for what each covers.

## How it works

```mermaid
flowchart LR
  U["Person in the browser"] -->|"words"| P["/api/send/parse<br/>Gemini drafts rows"]
  P -->|"people + rules"| A["allocate.ts<br/>exact cents"]
  A -->|"review amounts and fee, then approve"| W["Wallet<br/>(Privy or own)"]
  U -->|"emails, signed"| L["/api/send/wallets<br/>Privy: email → wallet"]
  W -->|"one transaction"| C["WeepPay on Monad"]
  C -->|"exact amounts"| R["Each person's wallet"]
  C -->|"fee on top"| F["clan's fee recipient"]
  C -.->|"Transfer logs"| U
```

- **The AI reads; you decide.** Gemini turns words into rows: who, how to reach them, and whether their share is fixed, a percentage or equal. clan's own code does the maths, and you approve every payment.
- **Amounts are deterministic.** Fixed amounts come first, then percentages rounded down to the cent, then equal shares of the rest. Leftover cents go one each to the first people. ([allocate.ts](../frontend/src/app/allocate.ts))
- **Emails become wallets on request.** The sender signs one fresh message naming the emails, and the server asks Privy for each person's wallet, creating it if needed. ([route](../frontend/src/app/api/send/wallets/route.ts))
- **One transaction pays everyone.** Your wallet allows exactly the reviewed total plus the fee. `WeepPay.pay` moves each amount straight from you to each person, then the fee, and accepts exactly the total and fee you saw. ([WeepPay.sol](../contracts/contracts/WeepPay.sol))
- **Receipts come from the chain.** The receipt is built from the transaction's own `Transfer` logs, fee included, exactly as Monad recorded them.
- **Every business gets its own pool.** `WeepPools.create` makes a minimal clone of `TipPool` with the team and split in one transaction, owned by the business's wallet. The address is known in advance, so its team's wallets can be approved first. A named tip carries the wallet the guest saw, so it always reaches the person they chose. ([WeepPools.sol](../contracts/contracts/WeepPools.sol), [TipPool.sol](../contracts/contracts/TipPool.sol))

- **Team setup can be read by Chainlink CRE.** The [weep-policy workflow](../cre) reads a team description with Gemini through Chainlink's network and checks it by the pool's rules. It then records the first names, groups and split on Monad as a DON-signed report, with first names only. When the review matches that record, the Merchant Portal says *Read by Chainlink CRE · attested on Monad*. The business keeps full control of its pool. ([WeepPolicyRegistry.sol](../contracts/contracts/WeepPolicyRegistry.sol), [cre/README.md](../cre/README.md))

The full design, every flow, the trust boundaries and failure handling are in [docs/architecture.md](architecture.md).

## Contracts

| Contract | Purpose | Network | Address | Verified source |
|---|---|---|---|---|
| WeepPay | One payment to up to 100 people, exact and all at once; 0.3% fee on top, fixed. Ownerless. | Monad testnet (10143) | [`0x9F24A86a2d35CC9c281Ee87F6A6204aE782BF5F5`](https://testnet.monadexplorer.com/address/0x9F24A86a2d35CC9c281Ee87F6A6204aE782BF5F5) | [MonadVision](https://testnet.monadvision.com/address/0x9F24A86a2d35CC9c281Ee87F6A6204aE782BF5F5) · [WeepPay.sol](../contracts/contracts/WeepPay.sol) |
| WeepPools | Gives every business its own tip pool, in one transaction; 0.5% fee on tips, fixed. Ownerless. | Monad testnet (10143) | [`0xea18adEb9bc624d068eb5ec51fAd66a8FB744996`](https://testnet.monadexplorer.com/address/0xea18adEb9bc624d068eb5ec51fAd66a8FB744996) | [MonadVision](https://testnet.monadvision.com/address/0xea18adEb9bc624d068eb5ec51fAd66a8FB744996) · [WeepPools.sol](../contracts/contracts/WeepPools.sol) |
| TipPool | Each business's pool: team, split, named and team tips, payouts anyone can trigger. Cloned per business; owned by that business. | Monad testnet (10143) | template [`0x6823F868EB22510EE5d89bFF14D1BACea4256a06`](https://testnet.monadexplorer.com/address/0x6823F868EB22510EE5d89bFF14D1BACea4256a06) | [MonadVision](https://testnet.monadvision.com/address/0x6823F868EB22510EE5d89bFF14D1BACea4256a06) · [TipPool.sol](../contracts/contracts/TipPool.sol) |
| WeepPolicyRegistry | Records the team and split clan's Chainlink CRE workflow read from a description, as DON-signed reports. Written only by the Chainlink Forwarder; a public record of each team setup. | Monad testnet (10143) | [`0x6437a6BD79d388E70f726Fee9f15f3d0245ddc9c`](https://testnet.monadexplorer.com/address/0x6437a6BD79d388E70f726Fee9f15f3d0245ddc9c) | [MonadVision](https://testnet.monadvision.com/address/0x6437a6BD79d388E70f726Fee9f15f3d0245ddc9c) · [WeepPolicyRegistry.sol](../contracts/contracts/WeepPolicyRegistry.sol) |
| AUSD (test) | The 18-decimal test dollar clan pays in. Anyone can mint. | Monad testnet (10143) | [`0xcEF38D455529Dbc2e37654452C288C25e18ADea4`](https://testnet.monadexplorer.com/address/0xcEF38D455529Dbc2e37654452C288C25e18ADea4) | [MonadVision](https://testnet.monadvision.com/address/0xcEF38D455529Dbc2e37654452C288C25e18ADea4) · [MockAUSD.sol](../contracts/contracts/MockAUSD.sol) |

## Fees

clan charges a small fee on the money it moves. The payer pays it on top, so recipients and staff always receive 100% of the stated amount.

| Where | Fee | Example |
|---|---|---|
| Personal payments (Send, WeepPay) | **0.3%** | Paying $100.00 to three people costs the sender $100.30 |
| Business tips: named and team (TipPool) | **0.5%** | A $10.00 team tip costs the guest $10.05; the team receives $10.00 |

- **Fixed in code.** Each rate and its recipient are set when the contract is deployed and stay fixed, with rates capped at 1%. The fee is worked out on-chain (`amount × rate`, rounded down) and matches the fee the payer reviewed.
- **Revenue = fee × volume.** Illustration: 200 venues each passing $20,000 of tips a month would be $4 million a month in volume, or $20,000 a month in fees at 0.5%.
- **Planned next:**
  - business plans (exports, multiple venues);
  - fee-free payouts to staff in local currency, through a partner.

On testnet the fee is paid in test dollars.

## Security and trust

- **Your money stays yours.** Payments go straight from your wallet to each person. WeepPay is ownerless and passes every payment straight through, and your wallet allows exactly the reviewed total plus the fee.
- **Fixed fees.** Each contract's rate and recipient are set at deployment (capped at 1%), and every payment or tip carries exactly the fee the payer reviewed.
- **Each business runs its own pool.** A pool's owner sets its team and split. Team tips already waiting are paid out by the rules they arrived under before any change, and tokens sent to a pool directly are simply paid out with the next payout. Anyone can pay a pool out, always to the saved team by the saved split. A named tip goes to the wallet the guest saw. The factory is ownerless.
- **Guarded against re-entry.** Every function that moves tokens is guarded, and tested against a hostile token.
- **Signed requests.** An email lookup carries a fresh signature (under 10 minutes old) from the sender, naming the exact emails. Creating a team's wallets carries the signature of the pool's owner, or of the wallet whose pool will be created at that address.
- **Targeted fee cover.** clan covers the first network fee of new email and passkey accounts, checked with their Privy session, while keeping a reserve in the sponsor wallet.
- **CRE records are public records.** WeepPolicyRegistry accepts reports from the Chainlink Forwarder set at deployment, checks them by the pool's rules, and stores them for anyone to read.
- **Testnet preview.** The contracts are fully tested (39 tests, 100% of contract lines). An independent audit is the next step before mainnet.

Report vulnerabilities privately as described in [SECURITY.md](../SECURITY.md).

## Run it locally

**You need** Node.js 22.18 or later, a [Privy](https://dashboard.privy.io) app, and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/mauyaa/clan-protocol.git
cd clan-protocol/frontend
cp .env.example .env.local   # then fill in the values below
npm install
npm run dev                  # http://localhost:3000
```

| Variable | Needed for | Where it's used |
|---|---|---|
| `NEXT_PUBLIC_WEEP_PAY` | Required: the WeepPay contract | Browser and server |
| `NEXT_PUBLIC_WEEP_POOLS` | Required: the WeepPools contract | Browser and server |
| `NEXT_PUBLIC_PRIVY_APP_ID` | Sign-in and wallets | Browser and server |
| `PRIVY_APP_SECRET` | Paying by email; creating a team's wallets; first-fee cover | Server only |
| `GEMINI_API_KEY` | Reading descriptions in Send and the Merchant Portal | Server only |
| `GAS_SPONSOR_KEY` | Optional: a funded testnet wallet that covers the first fee of email sign-ins. Otherwise people use the faucet | Server only |
| `GEMINI_MODEL`, `NEXT_PUBLIC_AUSD`, `NEXT_PUBLIC_MONAD_RPC` | Optional overrides | Server / browser |

A production build on Vercel requires both contract addresses, so every live deploy is fully configured. Locally the app runs on its own, and adding the server keys switches on AI reading and email payments.

**Contracts:**

```bash
cd contracts
npm install
npm test                                       # 39 tests, local chain
npx hardhat coverage                           # line and branch coverage
FEE_RECIPIENT=0x… npx hardhat run scripts/deploy-all.js --network monadTestnet   # needs PRIVATE_KEY in contracts/.env
```

`deploy-all.js` prints the `NEXT_PUBLIC_*` lines to set and the `npx hardhat verify` commands for MonadVision. `contracts/.env` is git-ignored, so keys stay on your machine.

The routes the app calls, with tested examples, are in [docs/api.md](api.md).
