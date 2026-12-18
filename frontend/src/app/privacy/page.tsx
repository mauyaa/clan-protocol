import type { Metadata } from "next";
import Link from "next/link";
import { X_URL } from "../SiteFooter";
import DocPage, { Part, CONTACT, REPO } from "../DocPage";
import { NET } from "../network";
import { ArrowLeftRight, AtSign, Fingerprint, Mail, MessageSquareText, MonitorSmartphone, Store, Users, Wallet } from "lucide-react";
import ReaderArt from "./ReaderArt";

export const metadata: Metadata = {
  title: "Privacy notice · clan",
  description: "What clan uses, why, who else sees it, what is public on the blockchain, and the choices you have.",
};

const CHAIN = NET.label;

export default function Page() {
  return (
    <DocPage
      path="/privacy"
      title="Privacy notice"
      lead="What clan uses, why, who else sees it, and what you can do about it. Written to match exactly how the service works today."
      art={<ReaderArt />}
      glance={[
        { title: "We keep no database of you.", text: "Sign-in and wallets are run by Privy. clan's own server stores nothing about you." },
        { title: "Payments are public.", text: `Wallets, amounts and times are recorded on ${CHAIN} for good. Emails never are.` },
        { title: "Your words are read, not kept.", text: "A payment you describe is sent to Google's Gemini to draft the list. clan doesn't save it." },
        { title: "No ads. No tracking. No selling.", text: "No analytics, no tracking cookies, and we never sell or share data for advertising." },
      ]}
    >

      <Part id="who" title="Who we are">
        <p>clan is run by the team behind the open-source <a href={REPO} target="_blank" rel="noreferrer">clan project</a> (&ldquo;clan&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). We decide how the information below is used, and we answer for it. This notice covers the website at clanprotocol.vercel.app and the clan smart contracts it uses. clan is a preview on {CHAIN}, a test network. Its <Link href="/terms">Terms of use</Link> apply alongside this notice.</p>
      </Part>

      <Part id="collect" title="What we use, and why">
        <div className="doc-table" role="region" aria-label="Information clan uses" tabIndex={0}>
          <table>
            <thead>
              <tr><th scope="col">Information</th><th scope="col">Why</th><th scope="col">Who else sees it</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row"><span className="doc-row"><Mail className="doc-ico" aria-hidden strokeWidth={1.6} /><span>Your email</span></span></th><td data-label="Why">To send your sign-in code and link you to your wallet</td><td data-label="Who else sees it">Privy</td></tr>
              <tr><th scope="row"><span className="doc-row"><Fingerprint className="doc-ico" aria-hidden strokeWidth={1.6} /><span>Your passkey</span></span></th><td data-label="Why">To sign you in. Your face, fingerprint or screen lock never leaves your device</td><td data-label="Who else sees it">Privy (public key only)</td></tr>
              <tr><th scope="row"><span className="doc-row"><Wallet className="doc-ico" aria-hidden strokeWidth={1.6} /><span>Your wallet address</span></span></th><td data-label="Why">To show your balance and send the payments you approve</td><td data-label="Who else sees it">Public on the blockchain</td></tr>
              <tr><th scope="row"><span className="doc-row"><Users className="doc-ico" aria-hidden strokeWidth={1.6} /><span>Emails of people you pay</span></span></th><td data-label="Why">To find each person&apos;s wallet, or have one made for them</td><td data-label="Who else sees it">Privy</td></tr>
              {NET.ens && <tr><th scope="row"><span className="doc-row"><AtSign className="doc-ico" aria-hidden strokeWidth={1.6} /><span>ENS names you enter</span></span></th><td data-label="Why">To find the wallet and payment preference a name points to</td><td data-label="Who else sees it">The network endpoint your browser uses</td></tr>}
              <tr><th scope="row"><span className="doc-row"><MessageSquareText className="doc-ico" aria-hidden strokeWidth={1.6} /><span>What you type to describe a payment or a team</span></span></th><td data-label="Why">To draft the list of people and amounts for you to check</td><td data-label="Who else sees it">Google (Gemini)</td></tr>
              <tr><th scope="row"><span className="doc-row"><Store className="doc-ico" aria-hidden strokeWidth={1.6} /><span>A team&apos;s first names, wallets and groups</span></span></th><td data-label="Why">So guests can tip someone by name, and team tips are split by the saved rule</td><td data-label="Who else sees it">Public on the blockchain</td></tr>
              <tr><th scope="row"><span className="doc-row"><ArrowLeftRight className="doc-ico" aria-hidden strokeWidth={1.6} /><span>Swap requests: your wallet, the tokens and the amount</span></span></th><td data-label="Why">To get a quote when you top up a payment through Uniswap</td><td data-label="Who else sees it">Uniswap Labs</td></tr>
              <tr><th scope="row"><span className="doc-row"><MonitorSmartphone className="doc-ico" aria-hidden strokeWidth={1.6} /><span>Technical data, such as IP address and browser type</span></span></th><td data-label="Why">To deliver the site, keep it working and stop abuse</td><td data-label="Who else sees it">Vercel, Privy and network endpoints</td></tr>
            </tbody>
          </table>
        </div>
        <p>When you look up the wallets behind emails, your wallet signs a short message naming those emails. It proves the request is yours and moves no money. When clan covers a network fee for an email wallet, your browser sends your sign-in session to our server so we can check that the wallet is yours. If you scan a code on the Tip page, the camera is read inside your browser and no image leaves your device.</p>
      </Part>

      <Part id="public" title="What is public on the blockchain">
        <p>{CHAIN} is a public blockchain. What&apos;s recorded there can be read by anyone, for example on <a href={NET.explorer} target="_blank" rel="noreferrer">its explorer</a>, and can&apos;t be changed or deleted by us or anyone else. That includes:</p>
        <ul>
          <li>every payment: the wallets, the amounts, clan&apos;s fee and the time;</li>
          <li>for a business: the wallet that owns its tip pool, its team&apos;s first names, wallets and groups, the split, and every payout;</li>
          <li>for a team description read by Chainlink: the first names, groups and split it found, and a one-way fingerprint of the text.</li>
        </ul>
        <p>clan never writes an email to the blockchain. Each payment carries a reference code: a one-way fingerprint of its wallets and amounts that contains no names or emails.</p>
      </Part>

      <Part id="private" title="Private payouts">
        <p><em>Pay privately</em> is a preview that runs on BNB Smart Chain testnet using Zama&apos;s encryption. The wallets taking part and the fact that a payment happened are public. The amounts are encrypted on the blockchain: only the sender and each recipient can read their own. To show you an amount, your wallet signs a request and Zama&apos;s relayer helps decrypt it for you alone. clan never sees your amounts in the clear.</p>
      </Part>

      <Part id="ai" title="Descriptions read by AI">
        <p>Text you type into Send&apos;s box, or into the team setup, goes from our server to Google&apos;s Gemini API, which turns it into a draft. clan doesn&apos;t save it. Google handles it under the <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Gemini API terms</a>, which, depending on the plan in use, can let Google keep it for a limited time and use it to improve its products. So write only what the payment needs. To skip AI entirely, choose <em>Or add people yourself</em>.</p>
        <p>A business can also have its team description read by clan&apos;s Chainlink workflow. The text goes to Chainlink&apos;s network and to Gemini, and what it finds is recorded publicly, as described above. Emails and wallets are never part of that record.</p>
      </Part>

      <Part id="paid" title="If someone paid your email">
        <p>Someone who paid you by email gave us your address, and we asked Privy for the wallet linked to it. If you had none, Privy made one. clan sent nothing to your inbox. Sign in with that email to see the money in <Link href="/money">My money</Link>. To have the account deleted instead, <a href="#rights">ask us</a>.</p>
      </Part>

      <Part id="processors" title="Services that process data for us">
        <p>We share information only with the services that make clan work, only for that purpose, and each handles it under its own policy.</p>
        <ul>
          <li><strong>Privy</strong>: sign-in, wallets, and finding the wallet behind an email. <a href="https://www.privy.io/privacy-policy" target="_blank" rel="noreferrer">Policy</a></li>
          <li><strong>Google</strong>: reads descriptions through the Gemini API. <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Policy</a></li>
          <li><strong>Vercel</strong>: hosts the website and our server code. <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noreferrer">Policy</a></li>
          <li><strong>Uniswap Labs</strong>: quotes and builds swaps, only when you top up through Uniswap. <a href="https://uniswap.org/privacy-policy" target="_blank" rel="noreferrer">Policy</a></li>
          <li><strong>Chainlink</strong>: runs clan&apos;s workflow that reads a team description, only when a business uses it. <a href="https://chain.link/privacy-policy" target="_blank" rel="noreferrer">Policy</a></li>
          <li><strong>Zama</strong>: its relayer helps decrypt your own amounts in private payouts.</li>
          <li><strong>Network endpoints and WalletConnect</strong>: your browser reads balances and payments from public blockchain endpoints, and WalletConnect relays the connection if you link a wallet through it.</li>
        </ul>
        <p>We may also disclose information when the law requires it, or to protect people from fraud or harm.</p>
      </Part>

      <Part id="browser" title="Cookies and your browser">
        <p>clan sets no cookies of its own. It keeps a few things in your browser&apos;s storage so the site remembers you, and they never leave your device:</p>
        <ul>
          <li>whether you chose Individual or Business, how you last signed in, which browser wallet you last connected, and whether you signed out of it;</li>
          <li>the name on your pay-me link, and whether you hid your balance;</li>
          <li>payments you&apos;ve received, so they appear straight away;</li>
          <li>for business owners, the last team you saved;</li>
          <li>for guests, the last business you opened from a table code, so Leave a tip opens on it again.</li>
        </ul>
        <p>Privy also keeps your session there so you stay signed in. Clearing this site&apos;s data in your browser removes all of it.</p>
      </Part>

      <Part id="retention" title="How long it&apos;s kept">
        <ul>
          <li><strong>clan&apos;s server</strong> keeps no database of people or payments. If a lookup fails, an email may appear briefly in our host&apos;s error logs, which are deleted automatically.</li>
          <li><strong>Privy</strong> keeps sign-in emails and wallets until the account is deleted.</li>
          <li><strong>Google</strong> keeps description text only as its Gemini API terms allow.</li>
          <li><strong>The blockchain</strong> keeps what&apos;s recorded on it permanently.</li>
          <li><strong>Your browser</strong> keeps clan&apos;s settings until you clear them.</li>
        </ul>
      </Part>

      <Part id="rights" title="Your choices and rights">
        <p>You can use clan with your own wallet instead of an email, skip AI by adding people yourself, and clear what clan keeps in your browser at any time.</p>
        <p>Depending on where you live, including under the GDPR in Europe and the UK, Kenya&apos;s Data Protection Act and California&apos;s privacy law, you can ask to access, correct or delete your information, to restrict or object to its use, or for a copy. To ask, <a href={CONTACT} target="_blank" rel="noreferrer">open an issue</a> requesting a private way to reach us, without personal details in it, or message <a href={X_URL} target="_blank" rel="noreferrer">clan on X</a>. We&apos;ll answer within one month and may ask you to sign in with the email concerned to confirm it&apos;s you. Nothing recorded on a blockchain can be changed or deleted, by us or anyone.</p>
      </Part>

      <Part id="bases" title="Legal bases and transfers">
        <p>Where laws like the GDPR apply, we rely on two bases: providing the service you ask for (sign-in, lookups, drafts and payments), and our legitimate interest in keeping clan secure and free of abuse (technical data and logs). Privy, Google, Vercel and Uniswap Labs are based in the United States and may process data there and elsewhere, under the safeguards their policies describe. Blockchains have no single location.</p>
      </Part>

      <Part id="security" title="Security">
        <p>clan never holds your keys or your money. Email lookups need a fresh signature from your wallet, and saving a business team needs its owner&apos;s. Server secrets live in our host&apos;s encrypted settings, never in code, and the site is served only over HTTPS. No system is perfectly secure, and clan&apos;s contracts haven&apos;t been independently audited. To report a problem, follow our <a href={`${REPO}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer">security policy</a>.</p>
      </Part>

      <Part id="children" title="Children">
        <p>clan is for people aged 18 and over, and we don&apos;t knowingly collect information from children. If you think a child has used clan, tell us and we&apos;ll remove what we can.</p>
      </Part>

      <Part id="changes" title="Changes and contact">
        <p>Before clan uses information in a new way or adds a new service, we update this notice and the date at the top. Questions or requests: <a href={CONTACT} target="_blank" rel="noreferrer">open an issue</a> or message <a href={X_URL} target="_blank" rel="noreferrer">clan on X</a>. You can also complain to your data protection authority, such as Kenya&apos;s Office of the Data Protection Commissioner or the authority in your EU country.</p>
      </Part>
    </DocPage>
  );
}
