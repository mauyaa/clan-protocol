<div align="center">
  <img src="./frontend/public/logo.png" alt="clan" width="88" />
  <h1>clan</h1>
  <p><b>Pay a whole team in one transaction. Each person sees only their own amount.</b></p>
  <p>
    <a href="https://clanprotocol.vercel.app/confidential">Live app</a> ·
    <a href="confidential/evidence/bsc-testnet-e2e.md">Live run</a> ·
    <a href="confidential/PRIVACY.md">Privacy model</a> ·
    <a href="https://clanprotocol.vercel.app/docs">Docs</a> ·
    <a href="https://x.com/clan_protocol">@clan_protocol</a>
  </p>
  <p><sub>BNB Privacy Hackathon · Zama track · BNB Smart Chain testnet</sub></p>
</div>

---

## The problem

Pay a team on a public chain and everyone can see what everyone earns, permanently: co-workers, competitors, anyone who learns an address. That is why salaries, tip shares and bonuses stay off-chain.

## What clan does

clan pays up to ten people in one transaction, with every amount encrypted by [Zama](https://docs.zama.org)'s FHE on BNB Smart Chain. The contract checks the payout without reading it: every amount above zero and under the cap, the total within the payer's treasury and encrypted budget. If any check fails, nobody is paid, and from outside a held payout looks the same as a paid one.

| | Sees |
|---|---|
| The payer | Every amount |
| Each person paid | Only their own |
| A named auditor | The total, nothing else |
| Everyone else | Nothing |

Addresses, head count and timing stay public by design: clan is confidential, not anonymous. The full matrix, and the test behind each row, is in [PRIVACY.md](confidential/PRIVACY.md).

## Check it in five minutes

1. **Read the live run.** [bsc-testnet-e2e.md](confidential/evidence/bsc-testnet-e2e.md): a valid payout, an over-budget payout that pays nobody, a refused replay, and refused decryptions for a co-recipient, the auditor and an outsider. Every step is a transaction on BNB Smart Chain testnet. 7 of 7 checks passed.
2. **Try it.** Open [clanprotocol.vercel.app/confidential](https://clanprotocol.vercel.app/confidential) with any browser wallet and a little [testnet tBNB](https://www.bnbchain.org/en/testnet-faucet). Add money, write who you're paying, check it, swipe to pay, then open a recipient's own amount from their wallet.
3. **Run the 18 tests** (no wallet needed).
   ```bash
   cd confidential && npm ci && npm test
   ```

## Deployment

| | BNB Smart Chain testnet (97) |
|---|---|
| WeepConfidentialPay | [`0x521aBbdF46051848f3B0a9D9a0B960c02eb96d8A`](https://testnet.bscscan.com/address/0x521aBbdF46051848f3B0a9D9a0B960c02eb96d8A) · [verified on Sourcify](https://repo.sourcify.dev/97/0x521aBbdF46051848f3B0a9D9a0B960c02eb96d8A) (exact match) |
| cUSDC (Zama, ERC-7984) | [`0xbD875FBC6048461f703691793049Da082CeF9e78`](https://testnet.bscscan.com/address/0xbD875FBC6048461f703691793049Da082CeF9e78) |

One contract, no owner, no admin. Design, coprocessor budget and threat model: [confidential/README.md](confidential/README.md).

## How it works

```mermaid
flowchart TD
  W["Maya writes who she's paying<br/>(read on her device)"] --> E["Each amount encrypted in her browser<br/>(Zama, proof bound to her wallet)"]
  E --> C["One transaction to WeepConfidentialPay<br/>checked without being read"]
  C --> P["Each person receives encrypted cUSDC"]
  P --> O["They open their own amount<br/>with their own signature"]
```

- **Nothing in plain text leaves the browser.** The private page reads amounts with fixed rules on the device; no amount reaches a server or a model.
- **All or nothing, invisibly.** A held payout still sends an encrypted zero to every row, so it costs and looks the same as a paid one.
- **Least privilege.** Each encrypted value is shared only with the wallets that must open it (`FHE.allow`), and opening it takes that wallet's own signature.

## Built for the Zama track

**Zama — Confidential Onchain Finance**, on BNB Smart Chain testnet. A payout has to be checked without anyone reading it, which needs computation on encrypted data. That is what FHE does, and why each piece below is load-bearing.

| Zama piece | What it does in clan |
|---|---|
| Zama SDK | Encrypts each amount in the browser with a proof bound to the payer's wallet, and opens amounts with the viewer's own signature |
| `euint64`, `FHE.fromExternal` | Amounts, totals, treasury, budget and reserve stay encrypted on-chain; inputs replayed from another wallet are refused |
| `FHE.sum`, `FHE.le`, `FHE.gt`, `FHE.and` | Add the rows and check the cap, treasury, budget and reserve without decrypting |
| `FHE.select` | All or nothing: if a check fails, every row becomes an encrypted zero, so a held payout looks like a paid one |
| `FHE.allow` and Zama key management | Who can open what: the payer, each recipient (their own row), a named auditor (the total) |
| cUSDC (ERC-7984, OpenZeppelin Confidential Contracts) | The confidential dollar the payout moves, from Zama's token registry |

## The rest of clan

The same app also handles public group payments and team tips, live on testnet:

- **Send:** describe a payment in words, check every cent, pay up to 100 people in one transaction (0.3% fee on top).
- **Team tips:** each business gets its own tip pool with a saved split; guests tip one person or the team (0.5% fee on top).

How they work, their contracts and evidence: [docs/monad.md](docs/monad.md) (Monad testnet), [docs/sepolia.md](docs/sepolia.md) (Ethereum Sepolia with ENS and Uniswap), [docs/evidence.md](docs/evidence.md).

## Repository

| Path | What |
|---|---|
| [`confidential/`](confidential) | Private payouts: the Zama contract, tests, live run, privacy and threat models |
| [`frontend/`](frontend) | The web app (Next.js), including the private payouts page |
| [`contracts/`](contracts) | Public payments and tip pools (Hardhat) |
| [`cre/`](cre) | Chainlink CRE workflow for reading team setups |
| [`docs/`](docs) | Architecture, API, integrations, evidence |

Run the app locally:

```bash
cd frontend && cp .env.example .env.local && npm install && npm run dev
```

Set `NEXT_PUBLIC_CONFIDENTIAL_PAY` to the address above to use private payouts. Every variable is described in [frontend/.env.example](frontend/.env.example).

## Status

Testnet preview. Before mainnet: an independent audit, real cUSDC, and a relayer key served through a backend proxy, as Zama recommends for browser apps. Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## Team

[mauyaa](https://github.com/mauyaa) and [Joseph-hackathon](https://github.com/Joseph-hackathon). News on X at [@clan_protocol](https://x.com/clan_protocol).

## License

[MIT](LICENSE). Using the hosted service is covered by the [Terms of use](https://clanprotocol.vercel.app/terms).
