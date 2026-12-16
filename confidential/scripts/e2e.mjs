// End-to-end run on BNB Smart Chain testnet against the deployed WeepConfidentialPay, with real FHE (Zama relayer,
// coprocessors and KMS). Proves, with transaction hashes:
//   - a valid payout pays every row in full, and each recipient can open only their own amount
//   - a payout over the encrypted budget is held: nobody is paid, and on-chain it looks the same as a paid one
//   - a repeated payout reference is refused
//   - a co-recipient, the auditor (for rows) and an outsider are all refused decryption
//   - the named auditor can open the total
//
//   KEYS=<dir with deployer.key payer.key ama.key kai.key auditor.key outsider.key> WEEP_CONFIDENTIAL_PAY=0x… node scripts/e2e.mjs
// Keys are read from files and never printed. Results go to evidence/bsc-testnet-e2e.{json,md}.
import fs from "node:fs";
import path from "node:path";
import { createPublicClient, createWalletClient, http, parseAbi, parseEther, formatEther, decodeEventLog } from "viem";
import { bscTestnet as viemBsc } from "viem/chains";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { ZamaSDK, memoryStorage } from "@zama-fhe/sdk";
import { createConfig } from "@zama-fhe/sdk/viem";
import { node } from "@zama-fhe/sdk/node";
import { bscTestnet } from "@zama-fhe/sdk/chains";

const RPC = process.env.BSC_TESTNET_RPC_URL ?? "https://bsc-testnet.bnbchain.org";
const PAY = process.env.WEEP_CONFIDENTIAL_PAY;
const CUSDC = process.env.CUSDC ?? "0xbD875FBC6048461f703691793049Da082CeF9e78";
const USDC_MOCK = process.env.USDC_MOCK ?? "0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc";
const KEYS = process.env.KEYS;
if (!PAY || !KEYS) throw new Error("Set WEEP_CONFIDENTIAL_PAY and KEYS.");
const U = 1_000_000n; // 6 decimals
const EXPLORER = "https://testnet.bscscan.com";
const ZERO = "0x0000000000000000000000000000000000000000";

const ABI = JSON.parse(fs.readFileSync(new URL("../out/WeepConfidentialPay.sol/WeepConfidentialPay.json", import.meta.url))).abi;
const ERC20 = parseAbi(["function mint(address to, uint256 amount)", "function balanceOf(address) view returns (uint256)"]);

const key = (name) => {
  const f = path.join(KEYS, `${name}.key`);
  if (!fs.existsSync(f)) fs.writeFileSync(f, generatePrivateKey(), { mode: 0o600 });
  return fs.readFileSync(f, "utf8").trim();
};
const chain = { ...viemBsc, rpcUrls: { default: { http: [RPC] } } };
const reader = createPublicClient({ chain, transport: http(RPC) });

function actor(name) {
  const account = privateKeyToAccount(key(name));
  const wallet = createWalletClient({ account, chain, transport: http(RPC) });
  const sdk = new ZamaSDK(createConfig({ chains: [bscTestnet], publicClient: reader, walletClient: wallet, storage: memoryStorage, relayers: { [bscTestnet.id]: node() } }));
  return { name, address: account.address, wallet, sdk };
}

const log = [];
const step = (title, extra = {}) => {
  const entry = { step: title, ...extra };
  log.push(entry);
  const link = extra.tx ? `  ${EXPLORER}/tx/${extra.tx}` : "";
  console.log(`- ${title}${extra.result !== undefined ? `: ${extra.result}` : ""}${link}`);
};
const mined = async (hash) => {
  const r = await reader.waitForTransactionReceipt({ hash, timeout: 180_000 });
  if (r.status !== "success") throw new Error(`reverted: ${hash}`);
  return r;
};
const write = (a, functionName, args) => a.wallet.writeContract({ address: PAY, abi: ABI, functionName, args, chain, account: a.wallet.account });
const read = (functionName, args) => reader.readContract({ address: PAY, abi: ABI, functionName, args });
const encrypt = async (a, values) => {
  const r = await a.sdk.encrypt({ values: values.map((value) => ({ type: "euint64", value })), contractAddress: PAY, userAddress: a.address });
  return { handles: r.encryptedValues, proof: r.inputProof };
};
const open = async (a, handles, contract = PAY) => {
  const r = await a.sdk.decryption.decryptValues(handles.map((encryptedValue) => ({ encryptedValue, contractAddress: contract })));
  return handles.map((h) => r[h]);
};
const denied = async (a, handle) => {
  try {
    await open(a, [handle]);
    return false;
  } catch {
    return true;
  }
};
const usd = (u) => `$${(Number(u) / 1e6).toFixed(2)}`;

const deployer = actor("deployer");
const payer = actor("payer");
const ama = actor("ama");
const kai = actor("kai");
const auditor = actor("auditor");
const outsider = actor("outsider");

console.log(`WeepConfidentialPay ${PAY} on BNB Smart Chain testnet (97)\n`);
const t0 = Date.now();

// 0. Gas for the payer, from the deployer
const gas = await reader.getBalance({ address: payer.address });
if (gas < parseEther("0.03")) {
  const tx = await deployer.wallet.sendTransaction({ to: payer.address, value: parseEther("0.05"), chain, account: deployer.wallet.account });
  await mined(tx);
  step("Fund payer with 0.05 tBNB for fees", { tx });
}

// 1. Test dollars: mint USDCMock, wrap 1:1 into confidential cUSDC
let tx = await payer.wallet.writeContract({ address: USDC_MOCK, abi: ERC20, functionName: "mint", args: [payer.address, 1000n * U], chain, account: payer.wallet.account });
await mined(tx);
step("Mint 1,000 USDCMock to payer (public, test token)", { tx });
const shield = await payer.sdk.createWrappedToken(CUSDC).shield(1000n * U);
step("Wrap 1,000 into confidential cUSDC", { tx: shield.txHash });

// 2. Allow Weep to move it, deposit 600 (encrypted)
const op = await payer.sdk.createToken(CUSDC).setOperator(PAY, Math.floor(Date.now() / 1000) + 86400);
step("Payer sets WeepConfidentialPay as cUSDC operator (24h)", { tx: op.txHash });
let e = await encrypt(payer, [600n * U]);
tx = await write(payer, "deposit", [e.handles[0], e.proof]);
await mined(tx);
step("Deposit 600 cUSDC into the treasury (amount encrypted in the input)", { tx });

// 3. Encrypted limits: budget 300 per payout, keep 50
e = await encrypt(payer, [300n * U, 50n * U]);
tx = await write(payer, "setPolicy", [e.handles[0], e.handles[1], e.proof]);
await mined(tx);
step("Set encrypted policy: budget $300 per payout, reserve $50", { tx });

const payout = async (title, rows, ref, aud) => {
  const enc = await encrypt(payer, rows.map((r) => r[1]));
  const hash = await write(payer, "pay", [rows.map((r) => r[0].address), enc.handles, enc.proof, ref, aud]);
  const r = await mined(hash);
  const ev = r.logs.filter((l) => l.address.toLowerCase() === PAY.toLowerCase()).map((l) => { try { return decodeEventLog({ abi: ABI, data: l.data, topics: l.topics }); } catch { return null; } }).find((x) => x?.eventName === "PayoutCreated");
  step(title, { tx: hash, payoutId: Number(ev.args.id), gasUsed: Number(r.gasUsed) });
  return ev.args.id;
};

// 4. Valid payout: 120 + 100 + 80 = 300, within budget, leaves 300 ≥ reserve
const refA = `0x${Buffer.from("weep-e2e-valid-" + t0).toString("hex").padEnd(64, "0").slice(0, 64)}`;
const idA = await payout("Payout A (valid): Ama $120, Kai $100, Deployer $80, auditor named", [[ama, 120n * U], [kai, 100n * U], [deployer, 80n * U]], refA, auditor.address);

// 5. Over budget: 200 + 150 + 10 = 360 > 300 → held, nobody paid
const refB = `0x${Buffer.from("weep-e2e-over-" + t0).toString("hex").padEnd(64, "0").slice(0, 64)}`;
const idB = await payout("Payout B (over the $300 budget): Ama $200, Kai $150, Deployer $10", [[ama, 200n * U], [kai, 150n * U], [deployer, 10n * U]], refB, ZERO);

// 6. Replay: the same reference again is refused before anything moves
e = await encrypt(payer, [1n * U, 1n * U, 1n * U]);
let replay = "accepted (unexpected)";
try {
  await reader.simulateContract({ address: PAY, abi: ABI, functionName: "pay", args: [[ama.address, kai.address, deployer.address], e.handles, e.proof, refA, ZERO], account: payer.address });
} catch (err) {
  replay = /RefAlreadyUsed/.test(String(err?.message ?? err)) ? "refused with RefAlreadyUsed" : `refused: ${String(err?.shortMessage ?? err).slice(0, 80)}`;
}
step("Payout with payout A's reference again", { result: replay });

// 7. Who can open what
const [pA] = await read("payout", [idA]);
const [pB] = await read("payout", [idB]);
const rowsA = await read("paidAll", [idA]);
const rowsB = await read("paidAll", [idB]);
const [okA, totalA, ...clearA] = await open(payer, [pA.ok, pA.total, ...rowsA]);
step("Payer opens payout A", { result: `ok=${okA}, total ${usd(totalA)}, rows ${clearA.map(usd).join(" / ")}` });
const [okB, totalB, ...clearB] = await open(payer, [pB.ok, pB.total, ...rowsB]);
step("Payer opens payout B", { result: `ok=${okB}, total ${usd(totalB)}, rows ${clearB.map(usd).join(" / ")}` });

const [amaA, amaB] = await open(ama, [rowsA[0], rowsB[0]]);
step("Ama opens her own rows", { result: `payout A ${usd(amaA)}, payout B ${usd(amaB)}` });
step("Ama tries to open Kai's row in payout A", { result: (await denied(ama, rowsA[1])) ? "denied" : "OPENED (FAIL)" });
const [audTotal] = await open(auditor, [pA.total]);
step("Auditor opens payout A's total", { result: usd(audTotal) });
step("Auditor tries to open Ama's row in payout A", { result: (await denied(auditor, rowsA[0])) ? "denied" : "OPENED (FAIL)" });
step("Outsider tries to open Ama's row in payout A", { result: (await denied(outsider, rowsA[0])) ? "denied" : "OPENED (FAIL)" });
step("Outsider tries to open payout A's total", { result: (await denied(outsider, pA.total)) ? "denied" : "OPENED (FAIL)" });

const [treasury] = await open(payer, [await read("treasuryOf", [payer.address])]);
step("Payer's treasury after both payouts", { result: usd(treasury) });
const amaBal = await ama.sdk.createToken(CUSDC).balanceOf(ama.address);
step("Ama's cUSDC balance (opened by Ama)", { result: usd(amaBal) });

// 8. Checks
const checks = {
  validPaidInFull: okA === true && totalA === 300n * U && clearA.join() === [120n * U, 100n * U, 80n * U].join(),
  overBudgetHeld: okB === false && totalB === 0n && clearB.every((v) => v === 0n),
  replayRefused: replay.startsWith("refused"),
  recipientSeesOwn: amaA === 120n * U && amaB === 0n,
  auditorSeesTotalOnly: audTotal === 300n * U && log.find((l) => l.step.startsWith("Auditor tries"))?.result === "denied",
  othersDenied: log.filter((l) => / tries /.test(l.step)).every((l) => l.result === "denied"),
  treasuryConserved: treasury === 300n * U,
};
const pass = Object.values(checks).every(Boolean);
console.log(`\n${pass ? "PASS" : "FAIL"} ${JSON.stringify(checks)} in ${Math.round((Date.now() - t0) / 1000)}s`);

const out = new URL("../evidence/", import.meta.url);
fs.mkdirSync(out, { recursive: true });
const actors = Object.fromEntries([deployer, payer, ama, kai, auditor, outsider].map((a) => [a.name, a.address]));
const json = { network: "BNB Smart Chain testnet (97)", contract: PAY, token: CUSDC, ranAt: new Date().toISOString(), actors, steps: log, checks, pass };
fs.writeFileSync(new URL("bsc-testnet-e2e.json", out), JSON.stringify(json, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2) + "\n");
const md = [
  "# End-to-end run on BNB Smart Chain testnet",
  "",
  `Contract [\`${PAY}\`](${EXPLORER}/address/${PAY}) · token cUSDC [\`${CUSDC}\`](${EXPLORER}/address/${CUSDC}) · run ${json.ranAt}`,
  "",
  "Produced by `npm run e2e` (scripts/e2e.mjs) with real FHE: Zama's relayer, coprocessors and key management network.",
  "",
  "| # | Step | Result | Transaction |",
  "|---|---|---|---|",
  ...log.map((l, i) => `| ${i + 1} | ${l.step} | ${l.result ?? (l.payoutId !== undefined ? `payout #${l.payoutId}, ${l.gasUsed.toLocaleString("en-US")} gas` : "mined")} | ${l.tx ? `[${l.tx.slice(0, 10)}…](${EXPLORER}/tx/${l.tx})` : ""} |`),
  "",
  "## Checks",
  "",
  ...Object.entries(checks).map(([k, v]) => `- ${v ? "✅" : "❌"} ${k}`),
  "",
  "## Wallets",
  "",
  ...Object.entries(actors).map(([k, v]) => `- ${k}: [\`${v}\`](${EXPLORER}/address/${v})`),
  "",
].join("\n");
fs.writeFileSync(new URL("bsc-testnet-e2e.md", out), md);
console.log(`Wrote evidence/bsc-testnet-e2e.{json,md}. Deployer balance ${formatEther(await reader.getBalance({ address: deployer.address }))} tBNB`);
process.exit(pass ? 0 : 1);
