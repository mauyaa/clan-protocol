import { IDENTITY_REGISTRY } from "../../ens";
import { NET } from "../../network";
import { PAY } from "../../pay";
import { WEEP_POOLS } from "../../setup-message";
import { PERMIT2, UNIVERSAL_ROUTER } from "../../uniswap";
import { Addr, Doc, Out, S, SRC, Table, meta } from "../ui";

export const metadata = meta("contracts");

const UNIVERSAL_RESOLVER = "0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe";

export default function Page() {
  return (
    <Doc slug="contracts">
      <p>Every address below is on {NET.label} (chain {NET.chain.id}) and links to the explorer, where the verified source can be read.</p>

      <S id="clan" title="clan's contracts">
        <Table
          label="clan's contracts"
          head={["Contract", "Does", "Address"]}
          rows={[
            ["WeepPay", "Pays up to 100 people in one transaction, 0.3% fee on top", <Addr key="p" a={PAY} />],
            ["WeepPools", "Creates each business's own tip pool, 0.5% fee on tips", <Addr key="w" a={WEEP_POOLS} />],
          ]}
        />
        <p>
          Source: <Out href={`${SRC}/contracts/contracts/WeepPay.sol`}>WeepPay.sol</Out>,{" "}
          <Out href={`${SRC}/contracts/contracts/WeepPools.sol`}>WeepPools.sol</Out>,{" "}
          <Out href={`${SRC}/contracts/contracts/TipPool.sol`}>TipPool.sol</Out> (each pool is a minimal clone of TipPool).
        </p>
      </S>

      <S id="external" title="Contracts clan uses">
        <Table
          label="External contracts"
          head={["Contract", "Used for", "Address"]}
          rows={[
            [NET.token.mintable ? `${NET.token.symbol} (test)` : NET.token.symbol, "The dollars every payment is made in", <Addr key="t" a={NET.token.address} />],
            ...(NET.ens ? [
              ["ENS Universal Resolver", "Reading names and their records", <Addr key="r" a={UNIVERSAL_RESOLVER} />],
              ["ERC-8004 IdentityRegistry", "The settlement agent's identity", <Addr key="i" a={IDENTITY_REGISTRY} />],
            ] : []),
            ...(NET.uniswap ? [
              ["Uniswap Universal Router 2.1.2", "Funding swaps", <Addr key="u" a={UNIVERSAL_ROUTER} />],
              ["Permit2", "Allowances for ERC-20 funding", <Addr key="p2" a={PERMIT2} />],
            ] : []),
          ]}
        />
      </S>

      <S id="interface" title="Functions people call">
        <Table
          label="Public functions"
          head={["Function", "Does"]}
          rows={[
            [<code key="a">WeepPay.pay(to[], amounts[], total, expectedFee, ref)</code>, "Pays each amount from the caller, then the fee. Reverts unless the amounts sum to total and the fee equals expectedFee. ref is a fingerprint of the reviewed list, with no names or emails."],
            [<code key="b">WeepPay.feeFor(total)</code>, "The fee on a payment: total × feeBps ÷ 10,000, rounded down."],
            [<code key="c">WeepPools.create(…)</code>, "Creates the caller's own pool with its team and split, in one transaction."],
            [<code key="d">WeepPools.predict(owner)</code>, "Where an owner's pool is, or will be created."],
            [<code key="e">TipPool.tipIndividual(identifier, expectedWallet, amount, expectedFee)</code>, "Tips one person directly. Reverts if their wallet isn't the one the guest saw."],
            [<code key="f">TipPool.tipTeam(amount, expectedFee)</code>, "Tips the whole team. The tip waits in the pool."],
            [<code key="g">TipPool.payoutTeam()</code>, "Pays the pool out by the saved split. Anyone can call it."],
            [<code key="h">TipPool.getTeam()</code>, "The saved team: names, wallets and groups."],
          ]}
        />
      </S>
    </Doc>
  );
}
