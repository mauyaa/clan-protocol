import Link from "next/link";
import { AGENT_ID, AGENT_NAME } from "../../ens";
import { NET } from "../../network";
import { Callout, Doc, Out, S, Table, meta } from "../ui";

export const metadata = meta("agent");

export default function Page() {
  const name = AGENT_NAME || "the agent's name";
  return (
    <Doc slug="agent">
      {!NET.ens && (
        <Callout kind="warn" title={`Not on ${NET.label}`}>
          <p>The settlement agent is published on the Ethereum Sepolia build of clan.</p>
        </Callout>
      )}
      <p>
        The agent that settles payments has its own ENS name{AGENT_NAME && <>, <code>{AGENT_NAME}</code></>}. Send shows
        it as &ldquo;Settled by&rdquo;, and anyone can check who it is, what it does and which accounts it controls.
        Read it live on <Link href="/agent">the agent&apos;s page</Link>.
      </p>

      <S id="records" title="What its name proves">
        <Table
          label="The agent's ENS records"
          head={["Record", "Proves"]}
          rows={[
            [<code key="a">agent-context</code>, "What it settles, on which network, in which asset, and that the payer signs everything (ENSIP-26)."],
            [<code key="b">agent-registration</code>, <>It&apos;s registered in the ERC-8004 identity registry{AGENT_ID && <> as agent #{AGENT_ID}</>}, and the name confirms that entry (ENSIP-25).</>],
            [<code key="c">accounts</code>, "Each account it lists signed its own consent, so the link can't be faked (ENSIP-28)."],
            [<code key="d">payment-preference</code>, "What it accepts (ENSIP-31)."],
          ]}
        />
      </S>

      <S id="fee" title="Where the fee goes">
        <p>Send compares the contract&apos;s fee recipient with the agent&apos;s proven accounts, so you can see clan&apos;s fee goes to an account the agent has signed for.</p>
      </S>

      <S id="check" title="Check it yourself">
        <p>
          Look up <Out href={`https://sepolia.app.ens.domains/${AGENT_NAME || ""}`}>{name}</Out> on the ENS app, or read every
          record and signature check on <Link href="/agent">/agent</Link>. ENSIP-25, 26, 28 and 31 are draft standards;
          clan follows their published text as of December 2026.
        </p>
      </S>
    </Doc>
  );
}
