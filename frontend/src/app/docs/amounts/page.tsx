import { Doc, Out, S, SRC, Table, meta } from "../ui";

export const metadata = meta("amounts");

export default function Page() {
  return (
    <Doc slug="amounts">
      <p>
        Each person&apos;s share is a fixed amount, a percentage of the total, or an equal share of what&apos;s left.
        clan&apos;s own code turns those into cents the same way every time, and the shares always add up to exactly the
        total.
      </p>

      <S id="order" title="The order of work">
        <ol>
          <li><strong>Fixed amounts</strong> come first.</li>
          <li><strong>Percentages</strong> of the total come next, each rounded down to the cent.</li>
          <li><strong>Equal shares</strong> split whatever is left among everyone on an equal share.</li>
          <li><strong>Leftover cents</strong> go one at a time to the first people on an equal share (or, when everyone is on a percentage that adds to 100%, to the first of them). The review shows who got one.</li>
          <li><strong>With only fixed amounts</strong>, the total is simply their sum.</li>
        </ol>
      </S>

      <S id="examples" title="Examples">
        <Table
          label="Worked examples"
          head={["Payment", "Result"]}
          rows={[
            ["$100, three equal shares", "$33.34, $33.33, $33.33"],
            ["$60 to Sam, Ama and Kai, Sam gets half", "Sam $30.00, Ama $15.00, Kai $15.00"],
            ["$500: Ama 40%, Kai $100 fixed, Sam the rest", "Kai $100.00, Ama $200.00, Sam $200.00"],
          ]}
        />
      </S>

      <S id="stops" title="When it won't add up">
        <p>clan won&apos;t let you pay until the plan is whole. It tells you exactly what&apos;s wrong:</p>
        <Table
          label="Messages that stop a payment"
          head={["You see", "What to do"]}
          rows={[
            ["Enter how much to send in total.", "Add a total, or give everyone a fixed amount."],
            ["The percentages add up to more than the whole.", "Bring the percentages to 100% or less."],
            ["That's $X more than the total.", "Lower a fixed amount or percentage, or raise the total."],
            ["$X of the total isn't assigned to anyone yet.", "Give someone an equal share, or raise an amount."],
            ["Someone would get nothing.", "Remove them, or give them a share."],
          ]}
        />
      </S>

      <S id="source" title="Read the rules">
        <p>
          The rules are in <Out href={`${SRC}/frontend/src/app/allocate.ts`}>allocate.ts</Out>. Its tests check 5,000 random
          payment plans: every plan adds up to its total, to the cent.
        </p>
      </S>
    </Doc>
  );
}
