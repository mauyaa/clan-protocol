import Link from "next/link";
import { NATIVE_SYMBOL, NET } from "../../network";
import { D, Doc, S, Table, meta } from "../ui";

export const metadata = meta("status");

export default function Page() {
  return (
    <Doc slug="status">
      <S id="live" title="What's live">
        <Table
          label="Networks and assets"
          head={["", "Status"]}
          rows={[
            ["Network", `${NET.label} (chain ${NET.chain.id}), testnet`],
            ["Pays in", `${NET.token.symbol}${NET.token.mintable ? " (test)" : ""}`],
            ...(NET.uniswap ? [["Fund from", `${NATIVE_SYMBOL}, swapped to ${NET.token.symbol} through Uniswap`]] : []),
            ...(NET.ens ? [["Pay by name", "ENS names on Ethereum Sepolia"]] : []),
            ["Private payouts", <>Built, not yet switched on. Runs on BNB Smart Chain testnet (<D to="private" />)</>],
          ]}
        />
      </S>

      <S id="limits" title="Limits">
        <Table
          label="Limits"
          head={["", "Limit"]}
          rows={[
            ["People in one payment", "100"],
            ["Payment description", "6,000 characters"],
            ["Team description", "4,000 characters"],
            ["Team wallets created at once", "50"],
            ["Fee cap, fixed in each contract", "1%"],
          ]}
        />
      </S>

      <S id="know" title="Before you pay">
        <ul>
          <li><strong>Testnet only.</strong> Every dollar is a test dollar. Contracts may move to new versions; addresses are always current in these docs.</li>
          <li><strong>Payments are final.</strong> A confirmed payment belongs to the recipient. Only they can send it back.</li>
          <li><strong>Check each address.</strong> Money goes exactly where you approve. The review shows every one.</li>
          <li><strong>Audit before mainnet.</strong> The contracts are fully tested. An independent audit comes before any real money.</li>
        </ul>
        <p>Using clan means accepting the <Link href="/terms">Terms of use</Link>. How your data is handled is in the <Link href="/privacy">Privacy notice</Link>.</p>
      </S>
    </Doc>
  );
}
