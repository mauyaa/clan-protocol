import { NATIVE_SYMBOL, NET } from "../../network";
import { D, Doc, Out, REPO, S, Table, meta } from "../ui";

export const metadata = meta("troubleshooting");

export default function Page() {
  const T = NET.token.symbol;
  return (
    <Doc slug="troubleshooting">
      <p>If a payment stops before it&apos;s confirmed, nothing was paid. Here&apos;s what each situation means and what to do.</p>

      <S id="paying" title="Paying">
        <Table
          label="When a payment stops"
          head={["What happens", "Your money", "What to do"]}
          rows={[
            ["You cancel a signature in your wallet", "Not moved", "Pay again when you're ready."],
            [<>Not enough {NATIVE_SYMBOL} for the network fee</>, "Not moved", <>clan opens the faucet. Get some, then pay (<D to="accounts#gas" />).</>],
            [<>Not enough {T}</>, "Not moved", NET.uniswap ? <>Swap the shortfall (<D to="pay-with-eth" />), or top up your wallet.</> : "Top up your wallet, then pay."],
            ["An email's wallet is still being created", "Not moved", "Wait a moment and pay again."],
            ["The amounts don't add up", "Not moved", <>Fix what the review points to (<D to="amounts#stops" />).</>],
          ]}
        />
      </S>

      {(NET.ens || NET.uniswap) && (
        <S id="names-swaps" title="Names and swaps">
          <Table
            label="ENS and Uniswap"
            head={["What happens", "Your money", "What to do"]}
            rows={[
              ...(NET.ens ? [
                ["A name has no wallet", "Not moved", "Ask the person to set one, or pay their email or wallet."],
                [<>A name prefers another asset</>, "Not moved", <>Confirm you still want to pay in {T}, beside that name.</>],
                ["A name changed wallets after you reviewed it", "In your wallet", "Check the new address with the person, then pay again."],
              ] : []),
              ...(NET.uniswap ? [
                ["No route, or the quote failed", "Not moved", "Refresh the quote, or try a smaller amount."],
                ["The swap confirmed, the payout didn't", <>In your wallet, as {T}</>, "Pay again. Send won't swap a second time."],
              ] : []),
            ]}
          />
        </S>
      )}

      <S id="tips" title="Tips and pools">
        <Table
          label="Tip pool messages"
          head={["What happens", "What it means"]}
          rows={[
            ["The code isn't a clan pool", "The link is broken or isn't clan's. Ask the business for its table code."],
            ["Nothing to pay out", "The pool is empty. Team tips appear here as they arrive."],
            ["Recipient changed", "The team changed while you were tipping. Reopen the code and tip again."],
          ]}
        />
      </S>

      <S id="received" title="Money you expected hasn't arrived">
        <ol>
          <li>Sign in with the exact email or wallet you were paid at. Each email has its own wallet.</li>
          <li>Ask the sender for the receipt link and open it. If the transaction is there, the money is in that wallet.</li>
          <li>Look the wallet up on the <Out href={NET.explorer}>{NET.label} explorer</Out>: it lists every payment in.</li>
        </ol>
      </S>

      <S id="help" title="Still stuck">
        <p>Open an issue on <Out href={`${REPO}/issues`}>GitHub</Out> with what you saw and, if there is one, the transaction link. Never share a recovery phrase or private key; nobody from clan will ask for one.</p>
      </S>
    </Doc>
  );
}
