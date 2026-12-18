import { NATIVE_SYMBOL, NET } from "../../network";
import { Callout, D, Doc, S, Step, Steps, Table, meta } from "../ui";

export const metadata = meta("pay-with-eth");

export default function Page() {
  const T = NET.token.symbol;
  return (
    <Doc slug="pay-with-eth">
      {!NET.uniswap && (
        <Callout kind="warn" title={`Not on ${NET.label}`}>
          <p>Funding through Uniswap runs on the Ethereum Sepolia build of clan.</p>
        </Callout>
      )}
      <p>
        Payouts go out in {T}. If you hold {NATIVE_SYMBOL} but not enough {T}, Send swaps for exactly what&apos;s missing
        through the Uniswap Trading API, then pays. You review and sign each step.
      </p>

      <S id="steps" title="How it works">
        <Steps>
          <Step title="clan works out the shortfall">
            <p>Everyone&apos;s amounts plus clan&apos;s fee, minus the {T} you hold. If nothing is missing, there&apos;s no swap.</p>
          </Step>
          <Step title="Review the quote">
            <p>You see what you pay, the most you could pay, what you get (exactly the shortfall), price impact, slippage, the route and the network fee. A quote lasts 30 seconds and is fetched again if it expires.</p>
          </Step>
          <Step title="Swap">
            <p>Sign the swap in your wallet. Paying from an ERC-20 instead of {NATIVE_SYMBOL} adds an allowance and a signature first.</p>
          </Step>
          <Step title="clan checks your balance">
            <p>Only when your {T} covers every share plus the fee does the payout unlock.</p>
          </Step>
          <Step title="Pay everyone">
            <p>The usual payout, as its own transaction. The receipt shows both, each linked to Etherscan.</p>
          </Step>
        </Steps>
      </S>

      <S id="two" title="Two transactions, never one">
        <p>The swap and the payout are separate. If the swap lands and the payout doesn&apos;t, the {T} stays in your wallet, and Send retries the payout without swapping again.</p>
      </S>

      <S id="assets" title="What you can swap from">
        <Table
          label="Funding assets"
          head={["Asset", "Notes"]}
          rows={[
            [NATIVE_SYMBOL, <>Always available. clan keeps a little back for the swap and payout network fees.</>],
            ["Listed ERC-20s", <>Only tokens on clan&apos;s own list. A token is never trusted because a quote or a name record mentions it.</>],
          ]}
        />
        <p>The swap only ever outputs this deployment&apos;s payout token; clan rejects any quote for another token or chain. Details for builders: <D to="api#fund" />.</p>
      </S>
    </Doc>
  );
}
