import { D, Doc, S, Table, meta } from "../ui";

export const metadata = meta("ai");

export default function Page() {
  return (
    <Doc slug="ai">
      <p>
        clan uses Google&apos;s Gemini models to read a payment or team description and draft a list. Everything after that
        is clan&apos;s own code and your approval.
      </p>

      <S id="split" title="Who does what">
        <Table
          label="The AI's part and clan's part"
          head={["Step", "Done by"]}
          rows={[
            ["Find people, contacts and the total in your words", "AI"],
            ["Decide if each share is fixed, a percentage or equal", "AI"],
            ["Work out every cent", <>clan&apos;s code (<D to="amounts">rules</D>)</>],
            ["Check the parts add up to the total", "clan's code, then the contract"],
            ["Approve and send the payment", "You, in your wallet"],
          ]}
        />
      </S>

      <S id="unclear" title="When something is unclear">
        <p>
          The AI asks rather than guesses. A missing total, an unclear person, or amounts that can&apos;t add up each come
          back as a question. Say &ldquo;20 winners&rdquo; and it creates 20 numbered rows and asks how to reach each.
        </p>
      </S>

      <S id="tested" title="How well it reads">
        <p>
          On 9 October 2026 we sent 14 very different descriptions to the live site: amounts buried in a long paragraph,
          &ldquo;2k&rdquo; and &ldquo;fifty bucks&rdquo;, fractions, emails only, raw wallet addresses, a misspelled name,
          20 unnamed winners, and a request with no total. All 14 were read correctly. For the two that couldn&apos;t be
          answered, it asked a question. Each took 4 to 30 seconds.
        </p>
      </S>

      <S id="data" title="What it sees">
        <p>Only the text you submit. clan&apos;s server keeps none of it. Google processes it under its API terms.</p>
      </S>
    </Doc>
  );
}
