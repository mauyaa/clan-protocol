import { NATIVE_SYMBOL, NET } from "../../network";
import { D, Doc, S, Table, meta } from "../ui";

export const metadata = meta("fees");

export default function Page() {
  return (
    <Doc slug="fees">
      <p>clan charges a small fee on the money it moves. The payer pays it on top, so every recipient receives 100% of their amount.</p>

      <S id="rates" title="Rates">
        <Table
          label="clan's fees"
          head={["Where", "Fee", "Example"]}
          rows={[
            ["Payments (Send)", "0.3%", "Paying $100.00 to three people costs you $100.30."],
            ["Business tips, named or team", "0.5%", "A $10.00 team tip costs the guest $10.05. The team receives $10.00."],
            ["Receiving, paying a team out", "Free", "Recipients and staff never pay clan anything."],
          ]}
        />
      </S>

      <S id="how" title="How the fee is set">
        <ul>
          <li><strong>Shown before you sign.</strong> The review shows the fee and the total you&apos;ll pay.</li>
          <li><strong>Worked out on chain.</strong> The contract computes amount × rate, rounded down, and accepts the payment only if it matches the fee you reviewed.</li>
          <li><strong>Fixed for good.</strong> Each rate and who receives it are set when the contract is deployed and can&apos;t be changed. Rates are capped at 1%.</li>
        </ul>
      </S>

      <S id="network" title="Network fees">
        <p>
          Separately, every transaction needs a little {NATIVE_SYMBOL} for {NET.name}&apos;s own network fee. It goes to the
          network, not to clan. See <D to="accounts#gas" />.
        </p>
      </S>
    </Doc>
  );
}
