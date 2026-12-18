# clan on Ethereum Sepolia: ENS and Uniswap

The same clan, deployed on Ethereum Sepolia with `NEXT_PUBLIC_NETWORK=sepolia`, settles in USDC. Two steps of the payout get stronger: **Resolve** (who is being paid, and how) runs on ENSv2, and **Fund** (having the payout token at all) runs on the Uniswap Trading API. Allocation, approval and the single WeepPay transaction are unchanged.

```mermaid
flowchart LR
  N["Recipients by ENS name"] -->|"addr + payment-preference"| R["Resolve<br/>ENSv2 · ENSIP-31"]
  G["Settlement agent name"] -->|"context · ERC-8004 link · signed accounts"| R
  R --> A["Allocate<br/>exact cents"]
  A --> F{"Payer holds enough USDC?"}
  F -->|"no"| U["Fund<br/>Uniswap EXACT_OUTPUT swap<br/>for the exact shortfall"]
  U -->|"balance verified"| P["Approve + Settle<br/>one WeepPay transaction"]
  F -->|"yes"| P
  P --> X["Receipt<br/>names · swap · payout"]
```

| Step | What happens | Code |
|---|---|---|
| **Resolve** | Pay `sam.eth` the way you'd pay an email or a wallet. Each name resolves live through the ENS Universal Resolver, and its `payment-preference` record (ENSIP-31) is checked against this payout's token and chain. A name that accepts USDC on Sepolia shows it; a name that prefers another asset blocks the payment until the sender confirms. Names are resolved again just before paying, and a name that now points elsewhere stops the payment. | [ens.ts](../frontend/src/app/ens.ts) · [SendFlow.tsx](../frontend/src/app/send/SendFlow.tsx) |
| **Settlement agent** | The agent that settles has its own ENS name. [/agent](../frontend/src/app/agent/AgentProfile.tsx) reads, live: what it does (`agent-context`, ENSIP-26), its ERC-8004 identity entry confirmed by the name (`agent-registration[…][…]`, ENSIP-25), the accounts it controls, each proven by that account's own EIP-712 signature (`accounts[…]`, ENSIP-28), and what it accepts (ENSIP-31). Send shows WeepPay's fee recipient as one of those proven accounts. Any other name can be looked up the same way. | [ens.ts](../frontend/src/app/ens.ts) · [scripts/ens-agent.js](../contracts/scripts/ens-agent.js) |
| **Fund** | Short of USDC? clan asks Uniswap for an `EXACT_OUTPUT` quote for exactly the shortfall (every share plus clan's fee, minus what you hold). You see what you pay, the most you could pay, price impact, slippage, route and network fee. Then the Permit2 approval and signature (for ERC-20 inputs) and the swap, all signed in your wallet. The payout unlocks only once the swapped balance is confirmed on-chain. | [uniswap.ts](../frontend/src/app/uniswap.ts) · [api/fund](../frontend/src/app/api/fund/route.ts) |
| **Settle** | Unchanged: one WeepPay transaction, up to 100 people, exact or nothing. | [WeepPay.sol](../contracts/contracts/WeepPay.sol) |
| **Receipt** | Each person by name and ENS name, the funding swap, the payout and the settlement agent, every hash linked to Etherscan. | [SendFlow.tsx](../frontend/src/app/send/SendFlow.tsx) |

Swap and payout are **two transactions**, never presented as one. If the swap lands and the payout doesn't, the USDC stays in the payer's wallet and the payout can be retried. The Uniswap API key stays on the server. The funding asset must be on clan's own list (`NEXT_PUBLIC_FUND_TOKENS`); no token is trusted because a record or a quote names it.

ENSIP-25, 26, 28 and 31 are **Draft** proposals; clan follows their published text as of December 2026. Details: [docs/payment-flow.md](payment-flow.md), [docs/ens-integration.md](ens-integration.md), [docs/uniswap-integration.md](uniswap-integration.md), [uniswap-feedback.md](uniswap-feedback.md).

**clan on Sepolia (11155111)** · full record: [contracts/deployments/sepolia.json](../contracts/deployments/sepolia.json)

| Contract | Address |
|---|---|
| WeepPay: one payment to many people, 0.3% fee on top | [`0xFf1AeA63B6d86F123814CBA016b232d8C4439879`](https://sepolia.etherscan.io/address/0xFf1AeA63B6d86F123814CBA016b232d8C4439879) |
| WeepPools: a tip pool for every business, 0.5% fee on tips | [`0x04f210443a44F485DA4862fe20b34A2EBF5D3Ac6`](https://sepolia.etherscan.io/address/0x04f210443a44F485DA4862fe20b34A2EBF5D3Ac6) |
| Settlement agent: [`weepprotocol.eth`](https://sepolia.app.ens.domains/weepprotocol.eth), ERC-8004 agent #11976, records live at [/agent](https://clanprotocol.vercel.app/agent) | [registration](https://sepolia.etherscan.io/tx/0x283176e01a39da16a1e353eeb8365d42d4194febd175a78520320a534fa44d49) · [records](https://sepolia.etherscan.io/tx/0x65021a3ec78dc3c7ef244ce54335dc6631ee3a14e99bcb001cea928452897e7f) |

**External contracts on Sepolia (11155111)**

| Contract | Address |
|---|---|
| USDC (Circle, 6 decimals) | [`0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`](https://sepolia.etherscan.io/address/0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238) |
| ENS Universal Resolver | [`0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe`](https://sepolia.etherscan.io/address/0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe) |
| ERC-8004 IdentityRegistry | [`0x8004A818BFB912233c491871b3d84c89A494BD9e`](https://sepolia.etherscan.io/address/0x8004A818BFB912233c491871b3d84c89A494BD9e) |
| Uniswap Universal Router 2.1.2 | [`0x7E4f6c5e954Da5c61B3423D81E2277431Ac043f3`](https://sepolia.etherscan.io/address/0x7E4f6c5e954Da5c61B3423D81E2277431Ac043f3) |

**Deploy the Sepolia build**

```bash
cd contracts
FEE_RECIPIENT=0x<agent account> npx hardhat run scripts/deploy-sepolia.js --network sepolia
AGENT_ENS=<name>.eth WEB_URL=https://<sepolia deployment> WEEP_PAY=0x<WeepPay> npx hardhat run scripts/ens-agent.js --network sepolia
```

The first prints WeepPay and WeepPools on Sepolia; the second registers the agent in ERC-8004, signs its account consent, writes every ENS record in one transaction and reads each one back. Register the name at [sepolia.app.ens.domains](https://sepolia.app.ens.domains) first. Then set the printed values, plus `UNISWAP_API_KEY`, on the Sepolia deployment (see [frontend/.env.example](../frontend/.env.example)).
