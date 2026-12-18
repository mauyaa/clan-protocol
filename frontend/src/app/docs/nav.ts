/**
 * The docs, in reading order. One list feeds the sidebar, search, each page's heading and its previous / next links,
 * so they can't drift apart. Groups follow what the reader needs: start, do a task, understand it, look it up.
 */
export type DocMeta = { slug: string; title: string; description: string; keywords?: string };
export type DocGroup = { label: string; pages: DocMeta[] };

export const GROUPS: DocGroup[] = [
  {
    label: "Get started",
    pages: [
      { slug: "", title: "Introduction", description: "What clan is, what it does, and where to begin.", keywords: "overview about what is clan" },
      { slug: "quickstart", title: "Quickstart", description: "Pay three people in one transaction, in about two minutes.", keywords: "first payment try demo" },
    ],
  },
  {
    label: "Guides",
    pages: [
      { slug: "send", title: "Pay several people", description: "Describe a payment, check every amount, and pay everyone at once.", keywords: "send split group payout" },
      { slug: "pay-with-eth", title: "Pay with ETH", description: "Short of USDC? Swap exactly what's missing through Uniswap, then pay.", keywords: "uniswap swap fund shortfall usdc" },
      { slug: "ens", title: "Pay an ENS name", description: "Pay name.eth the way you'd pay an email or a wallet.", keywords: "ens name .eth resolve payment-preference" },
      { slug: "receive", title: "Receive money", description: "See what you've been paid, and share a link or QR code to get paid.", keywords: "my money balance link qr code" },
      { slug: "business", title: "Set up team tips", description: "Create your business's tip pool, share your table code, and pay the team out.", keywords: "merchant venue pool split staff payout" },
      { slug: "private", title: "Pay privately", description: "Pay a group with every amount encrypted. Each person sees only their own.", keywords: "private confidential zama fhe encrypted bnb payroll" },
      { slug: "tip", title: "Leave a tip", description: "Tip one person by name, or the whole team.", keywords: "customer table code tip" },
    ],
  },
  {
    label: "Concepts",
    pages: [
      { slug: "amounts", title: "How amounts are worked out", description: "Fixed, percentage and equal shares, to the exact cent.", keywords: "allocate rounding cents shares" },
      { slug: "fees", title: "Fees", description: "What clan charges, who pays it, and how it's fixed in code.", keywords: "fee price cost 0.3% 0.5%" },
      { slug: "guarantees", title: "What the contracts guarantee", description: "The rules the chain enforces, whatever any website sends.", keywords: "security weeppay atomic trust" },
      { slug: "accounts", title: "Accounts and wallets", description: "Signing in, wallets made from an email, and network fees.", keywords: "privy passkey email wallet gas sign in" },
      { slug: "ai", title: "What the AI does", description: "It reads your words. It never decides an amount or moves money.", keywords: "gemini parse ai model" },
      { slug: "agent", title: "Settlement agent", description: "Who settles your payment, proven on ENS and ERC-8004.", keywords: "agent ens erc-8004 identity" },
    ],
  },
  {
    label: "Developers",
    pages: [
      { slug: "build", title: "Build with clan", description: "Pay a group from your own app or contract, with the live addresses and ABI.", keywords: "developer integrate viem ethers sdk abi solidity code typescript" },
      { slug: "contracts", title: "Contracts and addresses", description: "Every contract clan uses, with its address and source.", keywords: "address etherscan source solidity" },
      { slug: "api", title: "API", description: "The server routes the app calls, with requests, responses and errors.", keywords: "api endpoint route http rest" },
    ],
  },
  {
    label: "Reference",
    pages: [
      { slug: "troubleshooting", title: "When something stops", description: "What each message means, where your money is, and what to do.", keywords: "error failed problem help" },
      { slug: "status", title: "Status and limits", description: "What's live, what's in preview, and what to know before you pay.", keywords: "testnet audit limits networks assets" },
    ],
  },
];

export const PAGES: (DocMeta & { group: string })[] = GROUPS.flatMap((g) => g.pages.map((p) => ({ ...p, group: g.label })));
export const href = (slug: string) => (slug ? `/docs/${slug}` : "/docs");
