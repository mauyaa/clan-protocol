import Link from "next/link";
import { D, Doc, S, Step, Steps, Table, meta } from "../ui";

export const metadata = meta("tip");

export default function Page() {
  return (
    <Doc slug="tip">
      <S id="team" title="Tip at a business">
        <Steps>
          <Step title="Scan the table code">
            <p>It opens <Link href="/customer">Leave a tip</Link> on that business&apos;s own pool. clan confirms the code leads to a real clan pool before you can send.</p>
          </Step>
          <Step title="Choose who">
            <p>Pick one person by name, or <strong>Everyone</strong> for the whole team.</p>
          </Step>
          <Step title="Choose an amount and pay">
            <p>The 0.5% fee is shown first, on top. Approve in your wallet.</p>
          </Step>
        </Steps>
        <Table
          label="Where a tip goes"
          head={["You tip", "Where it goes"]}
          rows={[
            ["One person", "Straight to their wallet, 100%. The tip carries the wallet you saw for that name, so it reaches the person you chose."],
            ["Everyone", <>Into the team&apos;s pool, 100%, until it&apos;s paid out by the business&apos;s split (<D to="business#split" />).</>],
          ]}
        />
      </S>

      <S id="person" title="Tip a person directly">
        <p>
          Open <Link href="/tip">Tip</Link>, then scan someone&apos;s clan code or paste their link, email or wallet. It
          opens a payment to exactly that person, with their name shown before you pay.
        </p>
      </S>
    </Doc>
  );
}
