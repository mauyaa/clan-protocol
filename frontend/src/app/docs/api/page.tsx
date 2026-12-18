import { NATIVE_SYMBOL } from "../../network";
import { Callout, Code, Doc, Out, S, SITE, SRC, Table, meta } from "../ui";

export const metadata = meta("api");

const errs = (rows: [string, string, string][]) => rows.map(([s, e, w]) => [s, <code key={e}>{e}</code>, w]);

export default function Page() {
  return (
    <Doc slug="api">
      <p>
        The app calls these routes on its own server. Bodies are JSON, and the routes store nothing. Payments never pass
        through them: money moves from the payer&apos;s wallet straight to the contracts.
      </p>
      <Table
        label="Routes"
        head={["Route", "Does"]}
        rows={[
          [<code key="1">POST /api/send/parse</code>, "Reads a payment description into rows."],
          [<code key="2">POST /api/send/wallets</code>, "Finds or creates the wallet behind each email."],
          [<code key="3">POST /api/setup/parse</code>, "Reads a team description into people and a split."],
          [<code key="4">POST /api/setup/wallets</code>, "Creates wallets for a team's emails."],
          [<code key="5">POST /api/gas</code>, `Covers a new account's first network fees in ${NATIVE_SYMBOL}.`],
          [<code key="6">POST /api/fund</code>, "Uniswap approval, quote and swap, for funding a payout."],
        ]}
      />

      <S id="send-parse" title="POST /api/send/parse">
        <p>Turns words into rows for the review. Each share is <code>fixed</code> dollars, a <code>percent</code> of the total, or <code>equal</code>. The app then works out the cents itself.</p>
        <Code label="Request">{`curl -s ${SITE}/api/send/parse \\
  -H 'content-type: application/json' \\
  -d '{"text":"$60 to Sam (sam@test.dev), Ama (ama@test.dev) and Kai (kai@test.dev), Sam gets half"}'`}</Code>
        <Code label="Response 200">{`{
  "total": 60,
  "rows": [
    { "name": "Sam", "contact": "sam@test.dev", "mode": "percent", "value": 50 },
    { "name": "Ama", "contact": "ama@test.dev", "mode": "equal", "value": 0 },
    { "name": "Kai", "contact": "kai@test.dev", "mode": "equal", "value": 0 }
  ],
  "questions": []
}`}</Code>
        <Table
          label="send/parse fields"
          head={["Field", "Meaning"]}
          rows={[
            [<code key="a">text</code>, "Required. 1 to 6,000 characters."],
            [<code key="b">total</code>, "Dollars as written. 0 when the text leaves it open."],
            [<code key="c">rows[]</code>, "Up to 100, in the order written: name, contact (email, wallet or \"\"), mode, value."],
            [<code key="d">questions[]</code>, "Up to 4 questions about anything unclear. Empty when all is clear."],
          ]}
        />
        <Table
          label="send/parse errors"
          head={["Status", "Error", "When"]}
          rows={errs([
            ["400", "empty", "No text."],
            ["400", "too-long", "Over 6,000 characters."],
            ["502", "ai-failed", "No model could read it. Retry."],
            ["503", "not-configured", "The server has no Gemini key."],
          ])}
        />
      </S>

      <S id="send-wallets" title="POST /api/send/wallets">
        <p>Returns the wallet behind each email, creating it if needed. Only works with a message the sender has just signed that names the exact emails, so requests can&apos;t be forged, replayed or altered.</p>
        <Table
          label="send/wallets request"
          head={["Field", "Rules"]}
          rows={[
            [<code key="a">emails</code>, "1 to 100 valid emails. Trimmed, lowercased, de-duplicated."],
            [<code key="b">issuedAt</code>, "ISO 8601, within the last 10 minutes."],
            [<code key="c">signer</code>, "The sender's address."],
            [<code key="d">signature</code>, "personal_sign of the message below by signer."],
          ]}
        />
        <Code label="Signed message">{`clan: reach these people by email
Payments: <WeepPay address>
Emails: <sorted, lowercased emails joined by ", ">
Issued: <issuedAt>`}</Code>
        <Code label="Response 200">{`{ "wallets": [ { "email": "ama@example.com", "wallet": "0x…" } ] }`}</Code>
        <p>A <code>wallet</code> of <code>null</code> means it&apos;s still being created; try again.</p>
        <Table
          label="send/wallets errors"
          head={["Status", "Error", "When"]}
          rows={errs([
            ["400", "bad-emails", "Needs 1 to 100 valid emails."],
            ["401", "unsigned", "signer, signature or issuedAt missing."],
            ["401", "expired", "issuedAt is over 10 minutes old, or more than a minute in the future."],
            ["401", "bad-signature", "The signature doesn't match the signer and message."],
            ["503", "not-configured", "The server has no Privy secret."],
          ])}
        />
      </S>

      <S id="setup-parse" title="POST /api/setup/parse">
        <p>Reads a team description. Takes <code>text</code> (up to 4,000 characters) and returns <code>employees[]</code> (name, email, group: <code>floor</code>, <code>kitchen</code> or <code>bar</code>), <code>pool</code> (whole percentages <code>foh</code>, <code>boh</code>, <code>bar</code>; the model is asked for 60/30/10 when the text gives none) and up to 5 <code>notes[]</code>, plus one more when the split doesn&apos;t add up to 100. Errors match send/parse.</p>
      </S>

      <S id="setup-wallets" title="POST /api/setup/wallets">
        <p>Like send/wallets, for 1 to 50 emails, plus <code>pool</code>. A business may only do this for its own pool: the signer must own it, or <code>WeepPools.predict(signer)</code> must equal it for a pool about to be created. Otherwise <code>403 not-owner</code>.</p>
        <Code label="Signed message">{`clan team setup
Pool: <pool address, lowercase>
Emails: <sorted, lowercased emails joined by ", ">
Issued: <issuedAt>`}</Code>
      </S>

      <S id="gas" title="POST /api/gas">
        <p>Sends 0.1 test {NATIVE_SYMBOL} to the signed-in person&apos;s own email or passkey wallet when it holds less than 0.05. Send the Privy access token as <code>Authorization: Bearer …</code> and the wallet as <code>address</code>.</p>
        <Table
          label="gas responses"
          head={["Status", "Body", "When"]}
          rows={errs([
            ["200", "covered: true", "Sent. hash is the transaction."],
            ["200", "covered: false", "The wallet already has enough."],
            ["400", "bad-address", "address is missing or isn't a valid address."],
            ["401", "signed-out", "No valid session."],
            ["403", "not-your-wallet", "The address isn't the person's own wallet."],
            ["429", "limit", "The wallet has made 20 or more transactions."],
            ["502", "failed", "The top-up transaction couldn't be sent. Retry."],
            ["503", "empty", "Fee cover is running low. Use the faucet."],
            ["503", "not-configured", "The server has no Privy secret or sponsor key."],
          ])}
        />
      </S>

      <S id="fund" title="POST /api/fund">
        <p>Proxies the Uniswap Trading API so the key stays on the server. Same-origin only and rate-limited. <code>step</code> is <code>approval</code>, <code>quote</code> (exact output of the payout token, to the swapper) or <code>swap</code>. Funding assets must be on clan&apos;s list; anything else is <code>400 not-allowed</code>.</p>
        <Callout>
          <p>Full field lists and every error: <Out href={`${SRC}/docs/api.md`}>docs/api.md</Out> in the repository.</p>
        </Callout>
      </S>
    </Doc>
  );
}
