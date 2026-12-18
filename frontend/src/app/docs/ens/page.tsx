import { NET } from "../../network";
import { Callout, D, Doc, Out, S, Table, meta } from "../ui";

export const metadata = meta("ens");

export default function Page() {
  const T = NET.token.symbol;
  return (
    <Doc slug="ens">
      {!NET.ens && (
        <Callout kind="warn" title={`Not on ${NET.label}`}>
          <p>ENS names are supported on the Ethereum Sepolia build of clan.</p>
        </Callout>
      )}
      <p>
        Type a name like <code>sam.eth</code> anywhere you&apos;d type an email or a wallet. clan reads it live from ENS on
        {" "}{NET.name}, shows the wallet it points to, and checks the name accepts {T}.
      </p>

      <S id="checks" title="What clan checks">
        <Table
          label="ENS checks"
          head={["Check", "What you see"]}
          rows={[
            ["The name has a wallet", <>The wallet, next to the name. A name with no wallet can&apos;t be paid until it&apos;s fixed.</>],
            [<>It accepts {T}</>, <>&ldquo;Takes {T}&rdquo; when the name&apos;s payment preference lists it. No preference means it&apos;s paid as usual.</>],
            ["It prefers something else", <>A note, and the payment waits until you confirm you still want to pay in {T}.</>],
            ["It still points to the same wallet", <>Checked again right before paying. If the wallet changed, nothing is sent and you see the new address.</>],
          ]}
        />
      </S>

      <S id="preference" title="Set your own preference">
        <p>
          Owners can publish what they accept in a <code>payment-preference</code> record (ENSIP-31), most preferred
          first. Edit records at <Out href="https://sepolia.app.ens.domains">sepolia.app.ens.domains</Out>. A record clan
          can&apos;t read is ignored, as the standard requires.
        </p>
        <Callout>
          <p>ENSIP-31 is a draft standard. clan follows its published text as of December 2026.</p>
        </Callout>
      </S>

      <S id="agent" title="Who settles the payment">
        <p>Send also shows the settlement agent&apos;s own ENS name, with what it does and the accounts it has proven it controls. See <D to="agent" />.</p>
      </S>
    </Doc>
  );
}
