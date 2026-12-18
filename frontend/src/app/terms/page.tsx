import type { Metadata } from "next";
import Link from "next/link";
import { X_URL } from "../SiteFooter";
import DocPage, { Part, CONTACT, REPO } from "../DocPage";
import { NET } from "../network";

export const metadata: Metadata = {
  title: "Terms of use · clan",
  description: "The rules for using clan: a preview on a test network, where test dollars have no value and payments can't be reversed.",
};

const CHAIN = NET.label;
const GAS = NET.chain.nativeCurrency.symbol;

export default function Page() {
  return (
    <DocPage
      path="/terms"
      title="Terms of use"
      lead="The rules for using clan, in plain words. Read them with the Privacy notice. By using clan, you agree to them."
      glance={[
        { title: "Test money only.", text: `clan runs on ${CHAIN}. Its dollars are a test token with no real value.` },
        { title: "Your money stays yours.", text: "Payments go from your wallet straight to the people you pay. clan never holds them." },
        { title: "Payments are final.", text: "Once a payment is recorded, no one can reverse it. Check every amount first." },
        { title: "You approve every amount.", text: "AI only drafts the list. Nothing moves until you approve it in your wallet." },
      ]}
    >

      <Part id="agreement" title="The agreement">
        <p>These terms are an agreement between you and the team behind the open-source <a href={REPO} target="_blank" rel="noreferrer">clan project</a> (&ldquo;clan&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). They cover the website at clanprotocol.vercel.app and the clan smart contracts it uses, together &ldquo;the service&rdquo;. If you don&apos;t agree, don&apos;t use it.</p>
      </Part>

      <Part id="preview" title="A preview on a test network">
        <p>clan is a working preview. It runs on {CHAIN}, a public network for testing, so:</p>
        <ul>
          <li>its dollars ({NET.token.symbol}) are a test token that can&apos;t be exchanged for real money;</li>
          <li>clan is not a bank, a payment service or an exchange, and holds no one&apos;s funds;</li>
          <li>its smart contracts haven&apos;t been independently audited.</li>
        </ul>
        <p>Never send real assets to a clan address, and don&apos;t rely on clan for anything that needs real money.</p>
      </Part>

      <Part id="eligibility" title="Who can use clan">
        <p>You must be 18 or older and able to make this agreement where you live. If you use clan for a business, you confirm you&apos;re allowed to act for it, and these terms bind the business too.</p>
      </Part>

      <Part id="wallet" title="Your wallet and sign-in">
        <p>You can sign in with an email or passkey, which gives you a wallet made by our sign-in provider, Privy, or connect a wallet you already use. Either way, the wallet is yours alone:</p>
        <ul>
          <li>only you can approve a payment from it, and clan never sees or stores your keys;</li>
          <li>anyone who controls your email, passkey or wallet can use it, so keep them safe;</li>
          <li>we can&apos;t recover a wallet you lose access to, or undo anything done with it.</li>
        </ul>
        <p>If you think someone else has used your account, stop using it and <a href={CONTACT} target="_blank" rel="noreferrer">tell us</a>.</p>
      </Part>

      <Part id="payments" title="Payments are final">
        <p>Before anything is sent, clan shows every person and their exact amount, and nothing moves until you approve it in your wallet. Once a payment is recorded on the blockchain:</p>
        <ul>
          <li>no one, including clan, can cancel, reverse or refund it;</li>
          <li>if you paid the wrong person or amount, only they can send it back;</li>
          <li>its details are public for good.</li>
        </ul>
        <p>Checking the people, wallets, emails and amounts before you approve is your responsibility.</p>
      </Part>

      <Part id="ai" title="Drafts written by AI">
        <p>When you describe a payment or a team in words, an AI model reads it and drafts a list for you to check. It can misunderstand. It never sends anything, and clan&apos;s own code, not the AI, works out every amount. What you approve is your decision.</p>
      </Part>

      <Part id="email" title="Paying someone by email">
        <p>When you pay an email, clan asks Privy for the wallet linked to it, and Privy creates one if there isn&apos;t one yet. The person collects the money by signing in to clan with that email. clan doesn&apos;t email them, so tell them yourself. Only pay emails of people you know who would expect it.</p>
      </Part>

      <Part id="business" title="Business tip pools">
        <p>Each business that sets up a team gets its own tip pool, owned by the wallet that created it. Only the owner chooses the team and the split. Anyone can trigger a payout, but it can only pay the saved team by the saved split, and clan can&apos;t change, pause or empty a pool. Tips to one named person skip the pool and go straight to them. If you run a pool, you&apos;re responsible for setting it up correctly, paying out promptly, following the tipping, employment and tax rules that apply to you, and telling your staff that the first names you add are public.</p>
      </Part>

      <Part id="private" title="Private payouts">
        <p><em>Pay privately</em> is an early preview on BNB Smart Chain testnet. Amounts are encrypted with Zama&apos;s technology so only the sender and each recipient can read them, but who took part is public. It can be unavailable, change or be reset at any time.</p>
      </Part>

      <Part id="swaps" title="Topping up through Uniswap">
        <p>If your wallet is short for a payment, clan can offer a swap through the Uniswap protocol. The quote, its price and its fees come from Uniswap, and clan doesn&apos;t control them. You sign the swap and the payment separately, each in your own wallet, and the swap is final once recorded.</p>
      </Part>

      <Part id="fees" title="Fees">
        <p>clan charges 0.3% on payments made with Send and 0.5% on tips to a business&apos;s team or someone on it. The payer pays the fee on top, so everyone receives their full amount. The fee is shown before you approve, is set in the contract, and can&apos;t be changed after deployment. On a test network, it&apos;s paid in test dollars.</p>
        <p>The network also charges a small fee in {GAS} for each transaction. If you signed in with email, clan may cover your first network fees, as a courtesy that can stop at any time.</p>
      </Part>

      <Part id="use" title="What you can&apos;t do">
        <p>Don&apos;t use clan to:</p>
        <ul>
          <li>break the law or help anyone else to, including sanctions and fraud rules;</li>
          <li>look up or create wallets for emails in bulk, or for people who haven&apos;t agreed;</li>
          <li>harass, scam or impersonate anyone;</li>
          <li>attack, overload or probe the website, its servers, the contracts or the services they use, or get around their limits;</li>
          <li>collect other people&apos;s data from clan.</li>
        </ul>
        <p>Found a security problem? Report it privately under our <a href={`${REPO}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer">security policy</a>.</p>
      </Part>

      <Part id="services" title="Services clan relies on">
        <p>clan works with services run by others, each under its own terms: Privy for sign-in and wallets, Google&apos;s Gemini for reading descriptions, Uniswap for swaps, Chainlink for reading team descriptions, Zama for private payouts, Vercel for hosting, the blockchain networks and their endpoints, and your own wallet app. We aren&apos;t responsible for how they act or fail. If one is down, parts of clan may stop working; payments already recorded aren&apos;t affected. How your data moves through them is in the <Link href="/privacy">Privacy notice</Link>.</p>
      </Part>

      <Part id="code" title="Open-source code">
        <p>clan&apos;s code is open source under the MIT License. That license covers the code; these terms cover the hosted service. The clan name and logo aren&apos;t licensed for other projects.</p>
      </Part>

      <Part id="changes" title="Changes, pauses and suspension">
        <p>Because clan is a preview, we may add, change or remove features, pause the site or move to new contracts at any time, sometimes without notice, and test networks can be reset by their operators. You can stop using clan whenever you like. We may block access for anyone who breaks these terms or puts others at risk. Blocking never touches your wallet: what it holds stays yours, reachable with any compatible wallet.</p>
      </Part>

      <Part id="liability" title="No warranty, and limits on liability">
        <p>As far as the law allows, clan is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, with no promise that it will be uninterrupted, error-free or fit for a particular purpose. We aren&apos;t liable for indirect or consequential losses, or for losses from payments you approved, from someone else using your wallet or email, from AI drafts you approved, or from the services clan relies on. Nothing here limits rights you have under the law where you live that can&apos;t be waived.</p>
      </Part>

      <Part id="updates" title="Updates and contact">
        <p>When these terms change, we update this page and the date at the top; earlier versions stay in the repository&apos;s history. Using clan after a change means you accept the new terms. Questions: <a href={CONTACT} target="_blank" rel="noreferrer">open an issue</a> or message <a href={X_URL} target="_blank" rel="noreferrer">clan on X</a>. Please don&apos;t post personal details in public.</p>
      </Part>
    </DocPage>
  );
}
