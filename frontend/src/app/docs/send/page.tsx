import Link from "next/link";
import { NATIVE_SYMBOL, NET } from "../../network";
import { Callout, Code, D, Doc, S, Step, Steps, Table, meta } from "../ui";

export const metadata = meta("send");

export default function Page() {
  return (
    <Doc slug="send">
      <p>Use <Link href="/send">Send</Link> to pay up to 100 people in one transaction: a team bonus, prize winners, a shared bill.</p>

      <S id="steps" title="Pay a group">
        <Steps>
          <Step title="Describe who gets what">
            <p>Write it the way you&apos;d say it. Each person needs a way to reach them: an email, a wallet address{NET.ens && <>, or an ENS name</>}.</p>
            <Code label="Examples">{`$60 to Sam, Ama and Kai, Sam gets half
$500 bonus: ama@example.com 40%, kai@example.com and sam@example.com share the rest
$25 each to these 20 winners`}</Code>
            <p>Prefer to type it in yourself? Add people one by one instead.</p>
          </Step>
          <Step title="Check every amount">
            <p>clan lists each person with an exact amount, worked out by its own code (<D to="amounts">how</D>). Edit a name or contact in place. Tap someone&apos;s amount to make it equal, a percentage or a fixed sum, or to remove them. If something can&apos;t add up, clan says what and won&apos;t let you pay.</p>
          </Step>
          <Step title="See the fee">
            <p>clan&apos;s 0.3% fee is shown on top of the total. Everyone still receives their full amount (<D to="fees" />).</p>
          </Step>
          <Step title="Approve and pay">
            <p>Swipe to send. Your wallet asks you to allow exactly the total plus the fee, then to pay. One transaction pays everyone at the same moment.</p>
          </Step>
          <Step title="Keep the receipt">
            <p>The receipt is read back from {NET.name}: what reached each person and the fee, each linked to the transaction.</p>
          </Step>
        </Steps>
      </S>

      <S id="contacts" title="Who you can pay">
        <Table
          label="Ways to reach a person"
          head={["Contact", "Where the money goes"]}
          rows={[
            ["Wallet address", <>Straight to that address. Check it carefully: a payment can&apos;t be undone.</>],
            ["Email", <>The wallet linked to that email, created if it doesn&apos;t exist yet. The person sees it by signing in to clan with that email. Your wallet signs once so clan can look the wallets up (<D to="accounts#email" />).</>],
            ...(NET.ens ? [["ENS name", <>The wallet the name points to, checked again right before paying (<D to="ens" />).</>]] : []),
          ]}
        />
        <Callout>
          <p>clan doesn&apos;t notify the people you pay. Tell them yourself.</p>
        </Callout>
      </S>

      <S id="short" title="If your balance is short">
        <p>
          {NET.token.mintable
            ? <>On testnet, clan adds test {NET.token.symbol} to your wallet before paying.</>
            : <>clan shows how much is missing and offers to swap exactly that from {NATIVE_SYMBOL} through Uniswap, as its own transaction before the payment (<D to="pay-with-eth" />).</>}{" "}
          Every transaction also needs a little {NATIVE_SYMBOL} for the network fee (<D to="accounts#gas" />).
        </p>
      </S>

      <S id="link" title="Pay from someone's link">
        <p>A clan pay-me link opens Send with that person already filled in, so you only choose the amount. People share theirs from <D to="receive">My money</D>.</p>
        <Code label="Link format">{`${"https://clanprotocol.vercel.app"}/send?to=<wallet>&name=<name>`}</Code>
      </S>
    </Doc>
  );
}
