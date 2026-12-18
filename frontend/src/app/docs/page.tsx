import { NET } from "../network";
import { Card, Cards, D, Doc, S, Table, meta } from "./ui";

export const metadata = meta("");

export default function Page() {
  return (
    <Doc slug="">
      <p>
        clan pays many people in one transaction, to the exact cent. You describe a payment in your own words, check every
        amount, and approve it once. Each person receives their full share straight from your wallet, at the same moment,
        or nobody is paid and the money stays with you.
      </p>
      <p>
        It runs on {NET.label} and pays in {NET.token.symbol}. Businesses use the same rails for team tips: each business gets
        its own tip pool, and anyone can pay the team out by the split the business saved.
      </p>

      <S id="start" title="Start here">
        <Cards>
          <Card slug="quickstart" />
          <Card slug="send" />
          <Card slug="business" />
          <Card slug="guarantees" />
        </Cards>
      </S>

      <S id="what" title="What you can do">
        <Table
          label="What clan does, for individuals and businesses"
          head={["", "Individual", "Business"]}
          rows={[
            ["Pay", <><D to="send">Send</D>: pay a group in one transaction.</>, <><D to="business">Your team</D>: set up a tip pool and its split once.</>],
            ["Receive", <><D to="receive">My money</D>: what you&apos;ve been paid, and your own pay-me link.</>, <><D to="receive#staff">Your tips</D>: every tip as it lands.</>],
            ["Tip", <><D to="tip">Tip</D>: scan a code and pay the person it shows.</>, <><D to="tip">Leave a tip</D>: tip one person, or the whole team.</>],
          ]}
        />
      </S>

      <S id="principles" title="How clan is built">
        <ul>
          <li><strong>Code does the maths.</strong> The AI reads your words; clan&apos;s own code works out every cent, and you approve the result. <D to="amounts">How amounts are worked out</D></li>
          <li><strong>The chain enforces the rules.</strong> The contract checks the parts add up to the total you reviewed and pays everyone together. <D to="guarantees">What the contracts guarantee</D></li>
          <li><strong>Recipients get 100%.</strong> The fee is shown before you sign and paid on top. <D to="fees">Fees</D></li>
          <li><strong>You hold your money.</strong> Every payment is signed in your own wallet. clan never holds funds. <D to="accounts">Accounts and wallets</D></li>
          <li><strong>Everything is checkable.</strong> Every receipt links to its transaction. <D to="contracts">Contracts and addresses</D></li>
        </ul>
      </S>
    </Doc>
  );
}
