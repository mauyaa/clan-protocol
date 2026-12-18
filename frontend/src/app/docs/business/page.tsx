import Link from "next/link";
import { NET } from "../../network";
import { Callout, Code, D, Doc, S, Step, Steps, Table, meta } from "../ui";

export const metadata = meta("business");

export default function Page() {
  return (
    <Doc slug="business">
      <p>
        Every business gets its own tip pool on {NET.name}, owned by its wallet. You set the team and the split once.
        Guests tip from your table code, and anyone can pay the team out.
      </p>

      <S id="setup" title="Set up your team">
        <Steps>
          <Step title="Open Your team">
            <p>Go to <Link href="/merchant">Your team</Link> (the Merchant Portal) and sign in with the wallet that will own the pool.</p>
          </Step>
          <Step title="Describe your team">
            <p>Name each person, their email and their role, and how tips should be shared between groups.</p>
            <Code label="Example">{`Sam (sam@example.com) and Ama (ama@example.com) serve, Kai (kai@example.com) cooks. 70% floor, 30% kitchen.`}</Code>
          </Step>
          <Step title="Review it">
            <p>Each person appears in a group: floor, kitchen or bar. The split must add up to 100%. Fix anything before saving.</p>
          </Step>
          <Step title="Save">
            <p>Your wallet signs once so clan can create wallets for the team&apos;s emails, then one confirmation creates your pool with the team and split in it.</p>
          </Step>
          <Step title="Share your table code">
            <p><strong>See what customers see</strong> opens your table code. Print it or show it at the table.</p>
          </Step>
        </Steps>
      </S>

      <S id="split" title="How team tips are split">
        <ul>
          <li>The pool divides each payout between groups by your percentages, then evenly within each group.</li>
          <li>A group with nobody in it passes its share to the others.</li>
          <li>A remainder smaller than a cent stays in the pool and goes out with the next payout.</li>
          <li>Tips to a named person never enter the pool. They go straight to that person, 100%.</li>
        </ul>
        <Table
          label="Example payout"
          head={["$100 in the pool", "Group share", "Each person"]}
          rows={[
            ["Floor, 70%: Sam, Ama", "$70.00", "$35.00"],
            ["Kitchen, 30%: Kai", "$30.00", "$30.00"],
          ]}
        />
      </S>

      <S id="payout" title="Pay the team out">
        <p>
          Open the table code&apos;s <strong>Split details</strong> and pay out. Anyone can do it, so staff never wait on a
          manager. The money always goes to the saved team, by the saved split.
        </p>
      </S>

      <S id="control" title="Who controls the pool">
        <p>Only the wallet that owns the pool can change the team or the split. clan can&apos;t. Every change and every payout is public on {NET.name}.</p>
        <Callout>
          <p>Business tips carry a 0.5% fee, paid by the guest on top. The team receives 100% of each tip (<D to="fees" />).</p>
        </Callout>
      </S>
    </Doc>
  );
}
