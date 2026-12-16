"use client";

import { createPublicClient, createWalletClient, custom, decodeEventLog, http, parseAbi, type Address, type Hex } from "viem";
import { bscTestnet as viemBscTestnet } from "viem/chains";
import type { ZamaSDK } from "@zama-fhe/sdk";
import type { ChainSpec, Eip1193 } from "../wallet-store";
import { WEEP_CONFIDENTIAL_PAY_ABI as ABI } from "./abi";

/**
 * Weep's private payouts on BNB Smart Chain testnet, through the Zama Protocol.
 *
 * Every amount is encrypted here, in the browser, by Zama's SDK before it is sent; the chain only ever holds
 * ciphertext handles. Reading a number back needs the wallet's signature and the contract's permission for that
 * wallet, checked by Zama's key management network: a recipient can open their own amount and nothing else.
 * Nothing on this page calls Weep's servers or any model.
 */
const env = (v: string | undefined) => (v && v.trim() ? v.trim() : undefined);
const RPC = env(process.env.NEXT_PUBLIC_BSC_TESTNET_RPC) ?? "https://bsc-testnet.bnbchain.org";

export const BSC: ChainSpec = { id: 97, name: "BNB Smart Chain Testnet", rpc: RPC, explorer: "https://testnet.bscscan.com", symbol: "tBNB" };
export const FAUCET = "https://www.bnbchain.org/en/testnet-faucet";
/** WeepConfidentialPay (confidential/src). Set per deployment. */
export const CONTRACT = env(process.env.NEXT_PUBLIC_CONFIDENTIAL_PAY) as Address | undefined;
/** Zama's confidential USDC on BNB Smart Chain testnet: an ERC-7984 wrapper over USDCMock, 1:1. */
export const CUSDC = (env(process.env.NEXT_PUBLIC_CUSDC) ?? "0xbD875FBC6048461f703691793049Da082CeF9e78") as Address;
/** The plain test dollar it wraps. Its mint is open to anyone, so anyone can try the page. */
export const USDC_MOCK = (env(process.env.NEXT_PUBLIC_USDC_MOCK) ?? "0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc") as Address;
export const DECIMALS = 6;
export const UNIT = BigInt(10) ** BigInt(DECIMALS);
export const MAX_RECIPIENTS = 10;
export const MAX_ROW = BigInt(1_000_000) * UNIT;
/** Cents (what allocate.ts works in) to token units. */
export const fromCents = (c: number) => BigInt(Math.round(c)) * (UNIT / BigInt(100));
export const toDollars = (u: bigint) => Number(u) / Number(UNIT);
export const usd = (u: bigint) => `$${toDollars(u).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const txUrl = (h: string) => `${BSC.explorer}/tx/${h}`;
export const addressUrl = (a: string) => `${BSC.explorer}/address/${a}`;

const ERC20 = parseAbi([
  "function balanceOf(address) view returns (uint256)",
  "function mint(address to, uint256 amount)",
]);

export const chain = { ...viemBscTestnet, rpcUrls: { default: { http: [RPC] } } };
export const reader = createPublicClient({ chain, transport: http(RPC) });

export type Payout = {
  id: bigint;
  payer: Address;
  at: number;
  policyVersion: number;
  auditor: Address;
  ref: Hex;
  total: Hex;
  ok: Hex;
  recipients: Address[];
};

export type Session = {
  address: Address;
  sdk: ZamaSDK;
  write: (fn: string, args: readonly unknown[]) => Promise<Hex>;
  wait: (hash: Hex) => Promise<{ status: "success" | "reverted"; logs: { address: Address; data: Hex; topics: readonly Hex[] }[] }>;
};

/** Starts Zama's SDK for this wallet. Loaded only here, on demand: the rest of Weep never downloads it. */
export async function openSession(provider: Eip1193, address: Address): Promise<Session> {
  const [{ ZamaSDK }, { createConfig }, { web }, { bscTestnet }] = await Promise.all([
    import("@zama-fhe/sdk"),
    import("@zama-fhe/sdk/viem"),
    import("@zama-fhe/sdk/web"),
    import("@zama-fhe/sdk/chains"),
  ]);
  const walletClient = createWalletClient({ account: address, chain, transport: custom(provider as Parameters<typeof custom>[0]) });
  const sdk = new ZamaSDK(
    createConfig({
      chains: [bscTestnet],
      publicClient: reader,
      walletClient,
      ethereum: provider as never,
      relayers: { [bscTestnet.id]: web() },
    }),
  );
  const write = async (fn: string, args: readonly unknown[]) => {
    if (!CONTRACT) throw new Error("This deployment has no private payouts contract yet.");
    return walletClient.writeContract({ address: CONTRACT, abi: ABI, functionName: fn as never, args: args as never, account: address, chain });
  };
  const wait = async (hash: Hex) => {
    const r = await reader.waitForTransactionReceipt({ hash, timeout: 120_000 });
    return { status: r.status, logs: r.logs as never };
  };
  return { address, sdk, write, wait };
}

// ── Public reads (anyone, no wallet) ─────────────────────────────────────────

export async function nativeBalance(a: Address) {
  return reader.getBalance({ address: a });
}
export async function plainUsdc(a: Address) {
  return reader.readContract({ address: USDC_MOCK, abi: ERC20, functionName: "balanceOf", args: [a] });
}
export async function payoutCount() {
  if (!CONTRACT) return BigInt(0);
  return reader.readContract({ address: CONTRACT, abi: ABI, functionName: "payoutCount" });
}
export async function readPayout(id: bigint): Promise<Payout> {
  if (!CONTRACT) throw new Error("No contract configured.");
  const [p, recipients] = await reader.readContract({ address: CONTRACT, abi: ABI, functionName: "payout", args: [id] });
  return { id, payer: p.payer, at: Number(p.at), policyVersion: Number(p.policyVersion), auditor: p.auditor, ref: p.ref, total: p.total, ok: p.ok, recipients: [...recipients] };
}
export async function paidAll(id: bigint) {
  return [...(await reader.readContract({ address: CONTRACT!, abi: ABI, functionName: "paidAll", args: [id] }))] as Hex[];
}
export async function paidTo(id: bigint, who: Address) {
  return reader.readContract({ address: CONTRACT!, abi: ABI, functionName: "paidTo", args: [id, who] }) as Promise<Hex>;
}
export async function sentBy(a: Address) {
  return [...(await reader.readContract({ address: CONTRACT!, abi: ABI, functionName: "payoutsSentBy", args: [a] }))];
}
export async function receivedBy(a: Address) {
  return [...(await reader.readContract({ address: CONTRACT!, abi: ABI, functionName: "payoutsReceivedBy", args: [a] }))];
}
export async function treasuryHandle(a: Address) {
  return reader.readContract({ address: CONTRACT!, abi: ABI, functionName: "treasuryOf", args: [a] }) as Promise<Hex>;
}
export async function policyOf(a: Address) {
  const [budget, reserve, version, active] = await reader.readContract({ address: CONTRACT!, abi: ABI, functionName: "policyOf", args: [a] });
  return { budget: budget as Hex, reserve: reserve as Hex, version: Number(version), active };
}
export async function refUsed(a: Address, ref: Hex) {
  return reader.readContract({ address: CONTRACT!, abi: ABI, functionName: "refUsed", args: [a, ref] });
}
export const isZeroHandle = (h: Hex) => /^0x0*$/.test(h);

// ── Private actions (the connected wallet) ───────────────────────────────────

/** Opens ciphertext handles this wallet is allowed to read. The first call asks the wallet to sign once. */
export async function reveal(s: Session, handles: Hex[], contract: Address = CONTRACT!) {
  const todo = handles.filter((h) => !isZeroHandle(h));
  const out: Record<string, bigint | boolean> = {};
  if (todo.length) {
    const clear = await s.sdk.decryption.decryptValues(todo.map((encryptedValue) => ({ encryptedValue, contractAddress: contract })));
    for (const h of todo) out[h.toLowerCase()] = clear[h as keyof typeof clear] as bigint | boolean;
  }
  for (const h of handles) if (isZeroHandle(h)) out[h.toLowerCase()] = BigInt(0);
  return out;
}

/** Encrypts amounts for WeepConfidentialPay in one proof, bound to this wallet and the contract. */
async function encrypt(s: Session, amounts: bigint[]) {
  const r = await s.sdk.encrypt({
    values: amounts.map((value) => ({ type: "euint64" as const, value })),
    contractAddress: CONTRACT!,
    userAddress: s.address,
  });
  return { handles: r.encryptedValues as unknown as Hex[], proof: r.inputProof as unknown as Hex };
}

/** Test dollars for anyone: mint plain USDCMock, then wrap it 1:1 into confidential cUSDC. */
export async function getTestDollars(s: Session, amount: bigint, onStep: (step: "mint" | "shield") => void) {
  onStep("mint");
  const hash = await s.sdk.signer!.writeContract({ address: USDC_MOCK, abi: ERC20, functionName: "mint", args: [s.address, amount] } as never);
  await reader.waitForTransactionReceipt({ hash: hash as Hex, timeout: 120_000 });
  onStep("shield");
  const r = await s.sdk.createWrappedToken(CUSDC).shield(amount);
  return { mint: hash as Hex, shield: r.txHash as Hex };
}

/**
 * Everything a first-time payer needs, in one press: test dollars, wrapped into cUSDC, Weep allowed to move them,
 * and deposited (encrypted) into their private balance. Steps already done are skipped.
 */
export async function addTestMoney(s: Session, amount: bigint, onStep: (n: number, of: number) => void) {
  onStep(1, 4);
  await getTestDollars(s, amount, (st) => onStep(st === "mint" ? 1 : 2, 4));
  onStep(3, 4);
  if (!(await isOperator(s))) await allowWeep(s);
  onStep(4, 4);
  return deposit(s, amount);
}

export async function confidentialBalance(s: Session) {
  return s.sdk.createToken(CUSDC).balanceOf(s.address);
}

export async function isOperator(s: Session) {
  return s.sdk.createToken(CUSDC).isOperator(s.address, CONTRACT!);
}

/** Lets the contract move this wallet's cUSDC into its own treasury, for 30 days. */
export async function allowWeep(s: Session) {
  const r = await s.sdk.createToken(CUSDC).setOperator(CONTRACT!, Math.floor(Date.now() / 1000) + 30 * 86400);
  return r.txHash as Hex;
}

export async function deposit(s: Session, amount: bigint) {
  const e = await encrypt(s, [amount]);
  const hash = await s.write("deposit", [e.handles[0], e.proof]);
  return finish(s, hash);
}

export async function withdraw(s: Session, amount: bigint) {
  const e = await encrypt(s, [amount]);
  const hash = await s.write("withdraw", [e.handles[0], e.proof]);
  return finish(s, hash);
}

export async function setPolicy(s: Session, budget: bigint, reserve: bigint) {
  const e = await encrypt(s, [budget, reserve]);
  const hash = await s.write("setPolicy", [e.handles[0], e.handles[1], e.proof]);
  return finish(s, hash);
}

export async function clearPolicy(s: Session) {
  return finish(s, await s.write("clearPolicy", []));
}

export type Progress = "encrypt" | "sign" | "settle";

/** One private payout: every amount encrypted here in one proof, settled all-or-nothing in one transaction. */
export async function payPrivately(
  s: Session,
  rows: { to: Address; amount: bigint }[],
  ref: Hex,
  auditor: Address | null,
  onProgress: (p: Progress) => void,
) {
  onProgress("encrypt");
  const e = await encrypt(s, rows.map((r) => r.amount));
  onProgress("sign");
  const hash = await s.write("pay", [rows.map((r) => r.to), e.handles, e.proof, ref, auditor ?? "0x0000000000000000000000000000000000000000"]);
  onProgress("settle");
  const r = await s.wait(hash);
  if (r.status !== "success") throw new Error("The payout transaction was reverted on-chain. Nothing was paid.");
  let id: bigint | null = null;
  for (const log of r.logs) {
    if (log.address.toLowerCase() !== CONTRACT!.toLowerCase()) continue;
    try {
      const ev = decodeEventLog({ abi: ABI, data: log.data, topics: log.topics as [Hex, ...Hex[]] });
      if (ev.eventName === "PayoutCreated") id = (ev.args as { id: bigint }).id;
    } catch {}
  }
  if (id === null) throw new Error("Paid, but the payout number couldn't be read. Open the transaction to see it.");
  return { hash, id };
}

async function finish(s: Session, hash: Hex) {
  const r = await s.wait(hash);
  if (r.status !== "success") throw new Error("The transaction was reverted on-chain.");
  return hash;
}

/** A per-payout reference that stops the same payout being sent twice by accident (the contract refuses repeats). */
export function newRef(): Hex {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return `0x${[...b].map((x) => x.toString(16).padStart(2, "0")).join("")}` as Hex;
}

/** Wallet and relayer errors as one plain sentence. */
export function plain(e: unknown, fallback = "Something went wrong. Try again."): string {
  const err = e as { code?: number; shortMessage?: string; message?: string; name?: string; cause?: { code?: number } };
  const msg = `${err?.shortMessage ?? ""} ${err?.message ?? ""}`;
  if (err?.code === 4001 || err?.cause?.code === 4001 || /user rejected|denied|rejected the request/i.test(msg)) return "You declined it in your wallet. Nothing was sent.";
  if (/insufficient funds|gas required exceeds/i.test(msg)) return "Not enough tBNB for the network fee. Get some from the BNB testnet faucet.";
  if (/RefAlreadyUsed/.test(msg)) return "This exact payout was already sent once. Start a new one.";
  if (/DuplicateRecipient/.test(msg)) return "The same wallet is listed twice.";
  if (/BadRecipient/.test(msg)) return "One of the wallets can't be paid (empty, your own, or a contract address).";
  if (/TooManyRecipients/.test(msg)) return `One private payout can pay up to ${MAX_RECIPIENTS} people.`;
  if (/not authorized|NotEntitled|not allowed|ACL|unauthor/i.test(msg)) return "This wallet isn't allowed to open that amount. Only the people it was shared with can.";
  if (/HcuTransaction|HCU/i.test(msg)) return "That payout is too large for one encrypted transaction. Pay fewer people at once.";
  if (/does not exist|not available|not supported|unsupported method/i.test(msg)) return "Your wallet can't send this kind of transaction. Try MetaMask or another wallet.";
  if (/timeout|timed out|fetch failed|network/i.test(msg)) return "The network didn't answer in time. Check your connection and try again.";
  // Raw wallet or RPC wording reads like a crash; only short, human sentences get through
  const short = err?.shortMessage?.trim();
  return short && short.length < 90 && !/0x[0-9a-f]{8}|\(|\{|RPC|method/i.test(short) ? short : fallback;
}
