import Link from "next/link";
import { NATIVE_SYMBOL, NET } from "../../network";
import { Callout, Code, D, Doc, Out, S, Step, Steps, meta } from "../ui";

export const metadata = meta("quickstart");

export default function Page() {
  return (
    <Doc slug="quickstart">
      <p>
        You&apos;ll pay $100 to three people by email, in one transaction, and check the result on the chain. You need
        an email address. Nothing else.
      </p>

      <S id="pay" title="Pay three people">
        <Steps>
          <Step title="Open Send">
            <p>Go to <Link href="/send">Send</Link>. You can also choose <strong>Get started</strong> on the home page, keep <strong>Individual</strong>, and pick <strong>Send</strong>.</p>
          </Step>
          <Step title="Describe the payment">
            <p>Paste this, then press the arrow button:</p>
            <Code label="Payment">{`$100 split equally between ama@example.com, kai@example.com and sam@example.com`}</Code>
          </Step>
          <Step title="Check the amounts">
            <p>clan lists $33.34, $33.33 and $33.33, notes that one person gets 1¢ more so the total is exact, and shows clan&apos;s $0.30 fee on top. Change anything you like before you pay.</p>
          </Step>
          <Step title="Sign in and pay">
            <p>
              Sign in with your email and the code sent to it. If your wallet holds less than the total,{" "}
              {NET.token.mintable
                ? <>clan adds test {NET.token.symbol} first.</>
                : <>clan offers to swap exactly what&apos;s missing from {NATIVE_SYMBOL} (see <D to="pay-with-eth" />), or you can get test {NET.token.symbol} from <Out href="https://faucet.circle.com">Circle&apos;s faucet</Out>.</>}{" "}
              Approve, and one transaction pays all three.
            </p>
          </Step>
          <Step title="Check it on the chain">
            <p>The receipt is read back from {NET.name}. Open its link: the explorer shows each share arriving and the fee going to clan, exactly as you reviewed.</p>
          </Step>
        </Steps>
        <Callout title="Testnet">
          <p>clan runs on {NET.label}. Every dollar here is a test dollar with no real value.</p>
        </Callout>
      </S>

      <S id="next" title="Next">
        <ul>
          <li>Pay by name instead of email: <D to="ens" />.</li>
          <li>Run tips for a venue: <D to="business" />.</li>
          <li>See exactly what the contract checks: <D to="guarantees" />.</li>
        </ul>
      </S>
    </Doc>
  );
}
