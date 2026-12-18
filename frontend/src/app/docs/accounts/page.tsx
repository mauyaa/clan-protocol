import { NATIVE_SYMBOL, NET } from "../../network";
import { Callout, Doc, Out, S, Table, meta } from "../ui";

export const metadata = meta("accounts");

export default function Page() {
  return (
    <Doc slug="accounts">
      <S id="sign-in" title="Signing in">
        <Table
          label="Ways to sign in"
          head={["Way", "What happens"]}
          rows={[
            ["Email", "A code is sent to your inbox. Your wallet is created on first sign-in and is the same every time."],
            ["Passkey", "Your fingerprint, face or screen lock. A wallet is created for you, as with email."],
            ["Your own wallet", "Connect a wallet you already use. You pay its network fees yourself."],
          ]}
        />
        <p>Signing in is handled by Privy. Wallets made this way are non-custodial: only you can spend from them, not clan and not Privy.</p>
      </S>

      <S id="email" title="Money sent to an email">
        <p>
          Paying an email pays the wallet linked to it, and creates that wallet if the person doesn&apos;t have one yet. The
          money is theirs the moment the payment confirms. They see it by signing in to clan with that email.
        </p>
        <p>
          To look the wallets up, your own wallet signs a short message naming the exact emails. That stops anyone else
          asking for them on your behalf. The same email always leads to the same wallet.
        </p>
      </S>

      <S id="gas" title="Network fees">
        <p>Every transaction on {NET.name} needs a little {NATIVE_SYMBOL} to pay the network.</p>
        <ul>
          <li><strong>New email or passkey accounts:</strong> clan covers your first network fees, by sending a little test {NATIVE_SYMBOL} to your wallet when it runs low.</li>
          <li><strong>Your own wallet:</strong> get test {NATIVE_SYMBOL} free from the <Out href={NET.faucet}>{NET.name} faucet</Out>.</li>
        </ul>
        <Callout>
          <p>Fee cover stops after a wallet&apos;s first 20 transactions, and pauses if clan&apos;s cover runs low. clan then points you to the faucet.</p>
        </Callout>
      </S>
    </Doc>
  );
}
