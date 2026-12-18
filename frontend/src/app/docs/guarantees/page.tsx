import { NET } from "../../network";
import { D, Doc, Out, S, SRC, Table, meta } from "../ui";

export const metadata = meta("guarantees");

export default function Page() {
  return (
    <Doc slug="guarantees">
      <p>
        The WeepPay contract enforces these rules on {NET.name} itself. They hold whatever any website, including clan&apos;s,
        sends it.
      </p>

      <S id="weeppay" title="Payments">
        <Table
          label="Guarantees enforced by WeepPay"
          head={["Guarantee", "How"]}
          rows={[
            ["Everyone is paid together", "Every transfer lands in one step, or none does and the money stays with you."],
            ["The parts equal the total you reviewed", "The contract adds up every amount and checks the sum equals the total you signed."],
            ["The fee is the one you saw", "The contract computes the fee itself and checks it matches the fee you reviewed."],
            ["Only your own money moves", "It can spend only what your wallet allowed, and clan allows exactly the reviewed total plus the fee."],
            ["Straight to each person", "Money passes directly from you to each person. The contract never holds a balance."],
            ["Every payment is complete", "Each person has a wallet and an amount above zero, for up to 100 people."],
            ["No owner", "WeepPay has no admin and no upgrade path. It runs on its code alone."],
          ]}
        />
      </S>

      <S id="pools" title="Tip pools">
        <Table
          label="Guarantees enforced by the tip pools"
          head={["Guarantee", "How"]}
          rows={[
            ["Named tips reach that person", "They go straight to the wallet the guest saw, 100%, and never enter the pool."],
            ["Payouts follow the saved split", "Anyone can trigger a payout, but it always goes to the saved team by the saved split."],
            ["Only the owner changes the team", "Only the business's own wallet can change its team or split. clan can't."],
          ]}
        />
      </S>

      <S id="outside" title="What the contracts don't cover">
        <ul>
          <li><strong>Who you pay.</strong> The contract pays exactly the addresses you approve. Check each one in the review.</li>
          <li><strong>Getting money back.</strong> A confirmed payment belongs to the recipient. Only they can send it back.</li>
          <li><strong>Reading your words.</strong> The AI can misread. That&apos;s why every amount is shown to you first (<D to="ai" />).</li>
        </ul>
      </S>

      <S id="verify" title="Verify it">
        <p>
          Read <Out href={`${SRC}/contracts/contracts/WeepPay.sol`}>WeepPay.sol</Out>, <Out href={`${SRC}/contracts/contracts/WeepPools.sol`}>WeepPools.sol</Out> and{" "}
          <Out href={`${SRC}/contracts/contracts/TipPool.sol`}>TipPool.sol</Out>. The tests check each rule and cover 100% of
          contract lines. Addresses are in <D to="contracts" />.
        </p>
      </S>
    </Doc>
  );
}
