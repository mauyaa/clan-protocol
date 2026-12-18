import Link from "next/link";
import { NET } from "../../network";
import { D, Doc, Out, S, Step, Steps, meta } from "../ui";

export const metadata = meta("receive");

export default function Page() {
  return (
    <Doc slug="receive">
      <p>Money sent to you lands in your wallet the moment the payment confirms. There is nothing to claim.</p>

      <S id="see" title="See what you've received">
        <Steps>
          <Step title="Open My money">
            <p>Go to <Link href="/money">My money</Link> and sign in. If someone paid your email, sign in with that same email: the wallet is already yours.</p>
          </Step>
          <Step title="Read your payments">
            <p>Your balance, then every payment in: how much, from whom, and when, each linked to its transaction.</p>
          </Step>
        </Steps>
        <p>
          The app shows payments as they arrive, plus what it remembers on this device. The full history of any wallet is
          always on the <Out href={NET.explorer}>{NET.label} explorer</Out>.
        </p>
      </S>

      <S id="link" title="Get paid with your link">
        <p>
          My money has your own pay-me link and QR code. Add the name people should see, then share it. Opening it starts a
          payment to you on <D to="send">Send</D>, with you already filled in.
        </p>
      </S>

      <S id="staff" title="If you work at a business">
        <p>
          <Link href="/employee">Your tips</Link> shows every tip as it lands: tips to you by name, your share of team
          payouts, and tips from anyone using your personal tip link. Sign in with the email your manager added; your wallet
          was created when they set up the team.
        </p>
      </S>
    </Doc>
  );
}
