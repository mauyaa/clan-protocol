import Link from "next/link";
import { Callout, D, Doc, Out, S, Step, Steps, Table, meta } from "../ui";

export const metadata = meta("private");

const SRC_SOL = "https://github.com/Joseph-hackathon/Weep-Protocol/blob/main/confidential/src/WeepConfidentialPay.sol";

export default function Page() {
  return (
    <Doc slug="private">
      <Callout kind="warn" title="Preview">
        <p>Pay privately is built and tested, but not yet switched on. It runs on BNB Smart Chain testnet with test dollars.</p>
      </Callout>
      <p>
        Pay up to 10 people at once without putting anyone&apos;s amount on the public chain. Amounts are encrypted in your
        browser with Zama&apos;s FHE before they leave it, and each person can read only their own.
      </p>
      <S id="steps" title="Pay privately">
        <Steps>
          <Step title="Connect and switch">
            <p>Open <Link href="/confidential">Pay privately</Link> and connect a wallet. clan asks your wallet to switch to BNB Smart Chain testnet. You need a little free tBNB from the <Out href="https://www.bnbchain.org/en/testnet-faucet">BNB faucet</Out> for network fees.</p>
          </Step>
          <Step title="Add money">
            <p>Add test dollars to your private balance. They&apos;re held encrypted, as cUSDC, until you pay or withdraw.</p>
          </Step>
          <Step title="Choose who, then how much">
            <p>Add each person&apos;s wallet, enter the total, and check every amount, worked out to the cent by the same rules as Send (<D to="amounts">how</D>).</p>
          </Step>
          <Step title="Swipe to pay">
            <p>Your browser encrypts each amount, and one transaction pays everyone, or nobody.</p>
          </Step>
        </Steps>
      </S>
      <S id="who" title="Who can see what">
        <Table
          label="What each party can read"
          head={["Who", "Can see"]}
          rows={[
            ["Each recipient", "Their own amount, and nothing else"],
            ["You, the payer", "Every amount you sent, the total, your balance and your limits"],
            ["An auditor you name", "That payout's total only, never the individual amounts"],
            ["Everyone else", "Which wallets took part, how many, and when. Never an amount"],
          ]}
        />
        <p>Reading an amount needs a signature from the wallet allowed to see it, checked by Zama&apos;s key management network.</p>
      </S>
      <S id="rules" title="What the contract guarantees">
        <ul>
          <li><strong>All or nothing.</strong> Every person is paid in full, or nobody is. A payout that fails still looks the same on chain, so no one can tell.</li>
          <li><strong>Your limits, kept secret.</strong> Set a maximum per payment and a reserve to keep back. They&apos;re checked while encrypted.</li>
          <li><strong>No owner.</strong> No admin can move your balance. Only you can pay from it or withdraw it.</li>
        </ul>
        <p>Read <Out href={SRC_SOL}>WeepConfidentialPay.sol</Out>.</p>
      </S>
      <S id="limits" title="Limits">
        <p>Up to 10 people per payment, and $1,000,000 per person. clan&apos;s servers and AI aren&apos;t involved: this page talks only to your wallet, the chain and Zama.</p>
      </S>
    </Doc>
  );
}
