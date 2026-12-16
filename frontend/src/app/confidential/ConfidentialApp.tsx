"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Eye, EyeOff, Globe, Loader2, Lock, ShieldCheck, TriangleAlert, Wallet } from "lucide-react";
import type { Address, Hex } from "viem";
import { connectDirect, directProvider, switchDirect, useDirectWallets } from "../wallet-store";
import { plan } from "../allocate";
import { parsePayout } from "./parse";
import {
  BSC, CONTRACT, CUSDC, FAUCET, MAX_RECIPIENTS, MAX_ROW, UNIT, addressUrl, allowWeep, clearPolicy, confidentialBalance, deposit, fromCents,
  getTestDollars, isOperator, isZeroHandle, nativeBalance, newRef, openSession, paidAll, paidTo, payPrivately, plain, plainUsdc, policyOf,
  readPayout, receivedBy, reveal, sentBy, setPolicy, short, treasuryHandle, txUrl, usd, withdraw, type Payout, type Progress, type Session,
} from "./fhe";
import "./confidential.css";

type Tab = "pay" | "received" | "audit" | "public";
const TABS: { id: Tab; label: string; who: string }[] = [
  { id: "pay", label: "Pay", who: "For the payer" },
  { id: "received", label: "Received", who: "For each recipient" },
  { id: "audit", label: "Audit", who: "For a named auditor" },
  { id: "public", label: "Public view", who: "What anyone sees" },
];
const isAddress = (s: string) => /^0x[0-9a-fA-F]{40}$/.test(s.trim());
const dollarsIn = (s: string) => {
  const n = Number(s.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? BigInt(Math.round(n * 100)) * (UNIT / BigInt(100)) : null;
};
const when = (t: number) => new Date(t * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const PROGRESS: Record<Progress, string> = { encrypt: "Encrypting amounts in your browser", sign: "Confirm in your wallet", settle: "Settling on BNB Smart Chain" };

/** A value that is private on-chain: shows as locked until the wallet allowed to read it opens it. */
function Secret({ value, onReveal, busy, label }: { value: string | null; onReveal?: () => void; busy?: boolean; label: string }) {
  if (value !== null) return <span className="c-secret is-open"><Eye size={13} aria-hidden /> {value}</span>;
  return (
    <button type="button" className="c-secret" onClick={onReveal} disabled={!onReveal || busy} aria-label={`Reveal ${label}`}>
      {busy ? <Loader2 size={13} className="c-spin" aria-hidden /> : <Lock size={13} aria-hidden />} {busy ? "Opening…" : "Encrypted · reveal"}
    </button>
  );
}
const Public = () => <span className="c-tag is-public"><Globe size={11} aria-hidden /> Public</span>;
const Private = () => <span className="c-tag is-private"><Lock size={11} aria-hidden /> Encrypted</span>;

export default function ConfidentialApp() {
  const { wallets, account } = useDirectWallets();
  const [tab, setTab] = useState<Tab>("pay");
  const [opened, setOpened] = useState<Session | null>(null);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const onBsc = account?.chainId === BSC.id;
  const address = (account?.address ?? null) as Address | null;

  // One encryption session per wallet on BNB testnet; a different wallet or network makes it stale.
  const session = opened && address && onBsc && opened.address.toLowerCase() === address.toLowerCase() ? opened : null;
  useEffect(() => {
    let live = true;
    const provider = directProvider();
    if (!address || !onBsc || !provider) return;
    openSession(provider, address).then((s) => live && setOpened(s)).catch((e) => live && setConnectError(plain(e, "Couldn't start encryption in this browser.")));
    return () => { live = false; };
  }, [address, onBsc]);

  const connect = async (rdns: string) => {
    setConnectError(null); setConnecting(rdns);
    try { await connectDirect(rdns, BSC); } catch (e) { setConnectError(plain(e)); } finally { setConnecting(null); }
  };
  const toBsc = async () => {
    setConnectError(null);
    try { await switchDirect(BSC); } catch (e) { setConnectError(plain(e)); }
  };

  return (
    <div className="c-app">
      <section className="c-intro">
        <span className="c-pill"><ShieldCheck size={13} aria-hidden /> Zama Protocol · BNB Smart Chain testnet</span>
        <h1>Pay your team. <span>Nobody else sees the amounts.</span></h1>
        <p>
          Weep works out every share to the cent, encrypts each amount in your browser, and pays everyone in one transaction.
          The chain checks your budget and balance without ever seeing a number. Each person can open only what they were paid.
        </p>
        <ul className="c-trust">
          <li><Check size={14} aria-hidden /> Amounts encrypted before they leave this device</li>
          <li><Check size={14} aria-hidden /> All paid in full, or nobody paid</li>
          <li><Check size={14} aria-hidden /> No server, no model, no admin key</li>
        </ul>
      </section>

      {!CONTRACT && (
        <p className="c-banner" role="status"><TriangleAlert size={15} aria-hidden /> Private payouts aren&apos;t deployed on this site yet. Set NEXT_PUBLIC_CONFIDENTIAL_PAY.</p>
      )}

      <section className="c-wallet" aria-label="Wallet">
        {!account ? (
          <>
            <div className="c-wallet-text"><Wallet size={16} aria-hidden /><span>Connect a browser wallet to pay or to open what you were paid. Viewing the public side needs no wallet.</span></div>
            <div className="c-wallet-list">
              {wallets.length === 0 && <span className="c-quiet">No browser wallet found. Install MetaMask, Rabby or OKX Wallet.</span>}
              {wallets.map((w) => (
                <button key={w.rdns} type="button" className="c-btn" onClick={() => connect(w.rdns)} disabled={!!connecting}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.icon} alt="" width={18} height={18} /> {connecting === w.rdns ? "Connecting…" : w.name}
                </button>
              ))}
            </div>
          </>
        ) : !onBsc ? (
          <div className="c-wallet-row">
            <span className="c-wallet-text"><TriangleAlert size={16} aria-hidden /> {short(account.address)} is on another network.</span>
            <button type="button" className="c-btn is-primary" onClick={toBsc}>Switch to BNB testnet</button>
          </div>
        ) : (
          <WalletLine address={account.address as Address} ready={!!session} />
        )}
        {connectError && <p className="c-error" role="alert">{connectError}</p>}
      </section>

      <nav className="c-tabs" role="tablist" aria-label="Who are you">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="c-tab" onClick={() => setTab(t.id)}>
            <b>{t.label}</b><span>{t.who}</span>
          </button>
        ))}
      </nav>

      <div role="tabpanel">
        {tab === "pay" && <PayTab session={session} />}
        {tab === "received" && <ReceivedTab session={session} />}
        {tab === "audit" && <AuditTab session={session} />}
        {tab === "public" && <PublicTab session={session} />}
      </div>
    </div>
  );
}

function WalletLine({ address, ready }: { address: Address; ready: boolean }) {
  const [gas, setGas] = useState<bigint | null>(null);
  useEffect(() => { nativeBalance(address).then(setGas).catch(() => {}); }, [address]);
  const low = gas !== null && gas < BigInt(5e15);
  return (
    <div className="c-wallet-row">
      <span className="c-wallet-text">
        <span className="c-dot" aria-hidden /> <a href={addressUrl(address)} target="_blank" rel="noreferrer">{short(address)}</a>
        <span className="c-quiet">· {gas === null ? "…" : `${(Number(gas) / 1e18).toFixed(4)} tBNB`} · {ready ? "encryption ready" : "starting encryption…"}</span>
      </span>
      {low && <a className="c-btn" href={FAUCET} target="_blank" rel="noreferrer">Get tBNB for fees <ArrowUpRight size={13} aria-hidden /></a>}
    </div>
  );
}

function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ label: string; hash?: string } | null>(null);
  const run = useCallback(async (key: string, fn: () => Promise<{ label: string; hash?: string } | void>) => {
    setBusy(key); setError(null); setDone(null);
    try { const r = await fn(); if (r) setDone(r); } catch (e) { setError(plain(e)); } finally { setBusy(null); }
  }, []);
  return { busy, error, done, run, setError };
}

function Result({ error, done }: { error: string | null; done: { label: string; hash?: string } | null }) {
  if (error) return <p className="c-error" role="alert">{error}</p>;
  if (done) return <p className="c-ok" role="status"><Check size={13} aria-hidden /> {done.label}{done.hash && <> · <a href={txUrl(done.hash)} target="_blank" rel="noreferrer">transaction <ArrowUpRight size={12} aria-hidden /></a></>}</p>;
  return null;
}

/* ── Pay ─────────────────────────────────────────────────────────────────────── */

function PayTab({ session }: { session: Session | null }) {
  const a = useAction();
  const [nonce, setNonce] = useState(0); // bumps after each change so encrypted reads refresh
  const [plainBal, setPlainBal] = useState<bigint | null>(null);
  const [cBal, setCBal] = useState<string | null>(null);
  const [treasury, setTreasury] = useState<Hex | null>(null);
  const [treasuryClear, setTreasuryClear] = useState<string | null>(null);
  const [operator, setOperator] = useState<boolean | null>(null);
  const [policy, setPolicyState] = useState<{ budget: Hex; reserve: Hex; version: number; active: boolean } | null>(null);
  const [policyClear, setPolicyClear] = useState<string | null>(null);
  const [amount, setAmount] = useState("250");
  const [budget, setBudget] = useState("");
  const [reserve, setReserve] = useState("");

  const me = session?.address ?? null;
  useEffect(() => {
    if (!me || !CONTRACT) return;
    plainUsdc(me).then(setPlainBal).catch(() => {});
    treasuryHandle(me).then(setTreasury).catch(() => {});
    policyOf(me).then(setPolicyState).catch(() => {});
    if (session) isOperator(session).then(setOperator).catch(() => {});
  }, [me, session, nonce]);
  // After a change, opened numbers are stale: close them and read the new handles.
  const refresh = () => { setCBal(null); setTreasuryClear(null); setPolicyClear(null); setNonce((n) => n + 1); };

  if (!session) return <Locked text="Connect a wallet on BNB Smart Chain testnet to pay privately." />;

  const dep = dollarsIn(amount);
  return (
    <div className="c-grid">
      <article className="c-card">
        <header><span className="c-step">1</span><h2>Test dollars</h2></header>
        <p className="c-quiet">Weep pays in cUSDC, Zama&apos;s confidential USDC. Its balance is encrypted: only you can open it.</p>
        <dl className="c-lines">
          <div><dt>Plain USDC (test) <Public /></dt><dd>{plainBal === null ? "…" : usd(plainBal)}</dd></div>
          <div><dt>Confidential cUSDC <Private /></dt><dd><Secret label="your cUSDC balance" value={cBal} busy={a.busy === "cbal"} onReveal={() => a.run("cbal", async () => { setCBal(usd(await confidentialBalance(session))); })} /></dd></div>
        </dl>
        <button type="button" className="c-btn is-primary" disabled={!!a.busy} onClick={() => a.run("faucet", async () => {
          const r = await getTestDollars(session, BigInt(1000) * UNIT, () => {});
          refresh();
          return { label: "1,000 test cUSDC added", hash: r.shield };
        })}>{a.busy === "faucet" ? <><Loader2 size={14} className="c-spin" aria-hidden /> Minting and wrapping…</> : "Get 1,000 test cUSDC"}</button>
      </article>

      <article className="c-card">
        <header><span className="c-step">2</span><h2>Treasury</h2></header>
        <p className="c-quiet">Move cUSDC into your Weep treasury. Payouts come from here, and the contract checks it without seeing it.</p>
        <dl className="c-lines">
          <div><dt>Your treasury <Private /></dt><dd><Secret label="your treasury" value={treasuryClear} busy={a.busy === "treasury"} onReveal={() => treasury && a.run("treasury", async () => { setTreasuryClear(usd((await reveal(session, [treasury]))[treasury.toLowerCase()] as bigint)); })} /></dd></div>
          <div><dt>Weep may move your cUSDC <Public /></dt><dd>{operator === null ? "…" : operator ? "Yes, for 30 days" : "Not yet"}</dd></div>
        </dl>
        {operator === false && (
          <button type="button" className="c-btn" disabled={!!a.busy} onClick={() => a.run("operator", async () => { const h = await allowWeep(session); refresh(); return { label: "Weep can now move cUSDC you deposit", hash: h }; })}>
            {a.busy === "operator" ? <><Loader2 size={14} className="c-spin" aria-hidden /> Allowing…</> : "Allow Weep (once)"}
          </button>
        )}
        <label className="c-field"><span>Amount</span><span className="c-money"><i>$</i><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} aria-label="Amount to deposit or withdraw" /></span></label>
        <div className="c-row">
          <button type="button" className="c-btn is-primary" disabled={!!a.busy || !dep || !operator} onClick={() => a.run("deposit", async () => { const h = await deposit(session, dep!); refresh(); return { label: `Deposited (encrypted). Reveal your treasury to check.`, hash: h }; })}>
            {a.busy === "deposit" ? <><Loader2 size={14} className="c-spin" aria-hidden /> Encrypting…</> : "Deposit"}
          </button>
          <button type="button" className="c-btn" disabled={!!a.busy || !dep} onClick={() => a.run("withdraw", async () => { const h = await withdraw(session, dep!); refresh(); return { label: "Withdrawn. More than the treasury holds moves nothing.", hash: h }; })}>
            {a.busy === "withdraw" ? <><Loader2 size={14} className="c-spin" aria-hidden /> Encrypting…</> : "Withdraw"}
          </button>
        </div>
      </article>

      <article className="c-card">
        <header><span className="c-step">3</span><h2>Limits <span className="c-optional">optional</span></h2></header>
        <p className="c-quiet">A most-per-payout budget and a reserve the treasury always keeps. Both stay encrypted. A payout that breaks either pays nobody.</p>
        <dl className="c-lines">
          <div><dt>Limits <Public /></dt><dd>{policy === null ? "…" : policy.active ? `On (version ${policy.version})` : "Off"}</dd></div>
          {policy?.active && (
            <div><dt>Budget · reserve <Private /></dt><dd><Secret label="your limits" value={policyClear} busy={a.busy === "policy"} onReveal={() => a.run("policy", async () => {
              const r = await reveal(session, [policy.budget, policy.reserve]);
              setPolicyClear(`${usd(r[policy.budget.toLowerCase()] as bigint)} · ${usd(r[policy.reserve.toLowerCase()] as bigint)}`);
            })} /></dd></div>
          )}
        </dl>
        <div className="c-row">
          <label className="c-field"><span>Budget per payout</span><span className="c-money"><i>$</i><input inputMode="decimal" placeholder="500" value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^0-9.]/g, ""))} /></span></label>
          <label className="c-field"><span>Always keep</span><span className="c-money"><i>$</i><input inputMode="decimal" placeholder="50" value={reserve} onChange={(e) => setReserve(e.target.value.replace(/[^0-9.]/g, ""))} /></span></label>
        </div>
        <div className="c-row">
          <button type="button" className="c-btn" disabled={!!a.busy || !dollarsIn(budget)} onClick={() => a.run("setpolicy", async () => { const h = await setPolicy(session, dollarsIn(budget)!, dollarsIn(reserve) ?? BigInt(0)); refresh(); return { label: "Limits saved, encrypted", hash: h }; })}>
            {a.busy === "setpolicy" ? <><Loader2 size={14} className="c-spin" aria-hidden /> Encrypting…</> : "Save limits"}
          </button>
          {policy?.active && <button type="button" className="c-btn is-quiet" disabled={!!a.busy} onClick={() => a.run("clear", async () => { const h = await clearPolicy(session); refresh(); return { label: "Limits removed", hash: h }; })}>Remove limits</button>}
        </div>
      </article>

      <Result error={a.error} done={a.done} />
      <NewPayout session={session} onPaid={refresh} />
      <History session={session} nonce={nonce} />
    </div>
  );
}

function NewPayout({ session, onPaid }: { session: Session; onPaid: () => void }) {
  const [text, setText] = useState("");
  const [auditor, setAuditor] = useState("");
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paid, setPaid] = useState<{ id: bigint; hash: string } | null>(null);
  const parsed = useMemo(() => (text.trim() ? parsePayout(text) : null), [text]);
  const p = useMemo(() => (parsed ? plan(parsed.total, parsed.rows) : null), [parsed]);
  const ref = useMemo(() => newRef(), [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = parsed?.rows ?? [];
  const tooMany = rows.length > MAX_RECIPIENTS;
  const tooBig = !!p && p.cents.some((c) => fromCents(c) > MAX_ROW);
  const self = rows.some((r) => r.contact.toLowerCase() === session.address.toLowerCase());
  const badAuditor = auditor.trim() !== "" && !isAddress(auditor);
  const issue = parsed?.questions[0] ?? p?.issue ?? (tooMany ? `One private payout can pay up to ${MAX_RECIPIENTS} people.` : null) ?? (tooBig ? "Each person can get up to $1,000,000 in one payout." : null) ?? (self ? "You can't pay yourself." : null) ?? (badAuditor ? "The auditor needs a wallet address (0x…)." : null);
  const ready = !!p && !issue && rows.length > 0;

  const send = async () => {
    if (!p || !ready) return;
    setError(null); setPaid(null);
    try {
      const r = await payPrivately(session, rows.map((row, i) => ({ to: row.contact as Address, amount: fromCents(p.cents[i]) })), ref, auditor.trim() ? (auditor.trim() as Address) : null, setProgress);
      setPaid({ id: r.id, hash: r.hash });
      onPaid();
    } catch (e) { setError(plain(e)); } finally { setProgress(null); }
  };

  return (
    <article className="c-card is-wide">
      <header><span className="c-step">4</span><h2>New private payout</h2></header>
      <p className="c-quiet">Write it the way you&apos;d say it. This is read on your device by fixed rules: no server or model ever sees your amounts.</p>
      <textarea className="c-input" rows={4} value={text} onChange={(e) => { setText(e.target.value); setPaid(null); }} spellCheck={false}
        placeholder={"Split $300 between 0x3Eeb…3962, 0xEe04…4A94 and 0x0FC2…1c46\n— or one per line: Ama 0x… $120"} aria-label="Who to pay" />
      {parsed && (
        <ul className="c-rows">
          {rows.map((r, i) => (
            <li key={r.contact}>
              <span className="c-who"><b>{r.name || `Person ${i + 1}`}</b><a href={addressUrl(r.contact)} target="_blank" rel="noreferrer">{short(r.contact)}</a></span>
              <span className="c-amt">{p && p.cents[i] > 0 ? usd(fromCents(p.cents[i])) : "—"}{p?.extraCents.includes(i) && <i title="Gets the leftover cent so it adds up exactly">+1¢</i>}</span>
              <span className="c-onchain"><Lock size={11} aria-hidden /> on-chain: ciphertext</span>
            </li>
          ))}
          {p && p.totalCents > 0 && <li className="is-total"><span>Total</span><span className="c-amt">{usd(fromCents(p.totalCents))}</span><span className="c-onchain"><Lock size={11} aria-hidden /> encrypted</span></li>}
        </ul>
      )}
      {issue && <p className="c-ask" role="status">{issue}</p>}
      <label className="c-field"><span>Auditor <span className="c-optional">optional · sees the total only</span></span><input className="c-text" value={auditor} onChange={(e) => setAuditor(e.target.value.trim())} placeholder="0x… (an accountant, a manager)" spellCheck={false} /></label>
      <button type="button" className="c-btn is-primary is-big" disabled={!ready || !!progress} onClick={send}>
        {progress ? <><Loader2 size={15} className="c-spin" aria-hidden /> {PROGRESS[progress]}…</> : <><Lock size={15} aria-hidden /> Pay {rows.length || ""} {rows.length === 1 ? "person" : "people"} privately</>}
      </button>
      {error && <p className="c-error" role="alert">{error}</p>}
      {paid && <Receipt session={session} id={paid.id} hash={paid.hash} />}
    </article>
  );
}

function Receipt({ session, id, hash }: { session: Session; id: bigint; hash?: string }) {
  const [p, setP] = useState<Payout | null>(null);
  const [rowHandles, setRowHandles] = useState<Hex[]>([]);
  const [clear, setClear] = useState<Record<string, bigint | boolean> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { readPayout(id).then(setP).catch(() => {}); paidAll(id).then(setRowHandles).catch(() => {}); }, [id]);
  if (!p) return <p className="c-quiet">Loading payout #{id.toString()}…</p>;
  const open = async () => {
    setBusy(true); setError(null);
    try { setClear(await reveal(session, [p.ok, p.total, ...rowHandles])); } catch (e) { setError(plain(e)); } finally { setBusy(false); }
  };
  const ok = clear ? (clear[p.ok.toLowerCase()] as boolean) : null;
  return (
    <div className="c-receipt">
      <header>
        <b>Payout #{id.toString()}</b>
        {ok === null ? <span className="c-quiet">Only you can see how it went</span> : ok ? <span className="c-badge is-ok"><Check size={12} aria-hidden /> Paid in full</span> : <span className="c-badge is-held"><TriangleAlert size={12} aria-hidden /> Held: nobody was paid</span>}
        {hash && <a href={txUrl(hash)} target="_blank" rel="noreferrer">transaction <ArrowUpRight size={12} aria-hidden /></a>}
      </header>
      {ok === false && <p className="c-quiet">The treasury, a budget or the reserve didn&apos;t allow it, so every person received an encrypted zero. To anyone else this payout looks exactly like a paid one.</p>}
      <div className="c-split">
        <div>
          <h3><EyeOff size={13} aria-hidden /> What you see</h3>
          <ul className="c-rows is-tight">
            {p.recipients.map((r, i) => (
              <li key={r}><span className="c-who"><a href={addressUrl(r)} target="_blank" rel="noreferrer">{short(r)}</a></span><span className="c-amt">{clear && rowHandles[i] ? usd(clear[rowHandles[i].toLowerCase()] as bigint) : "•••"}</span></li>
            ))}
            <li className="is-total"><span>Total paid</span><span className="c-amt">{clear ? usd(clear[p.total.toLowerCase()] as bigint) : "•••"}</span></li>
          </ul>
          {!clear && <button type="button" className="c-btn" onClick={open} disabled={busy}>{busy ? <><Loader2 size={14} className="c-spin" aria-hidden /> Opening with your signature…</> : <><Eye size={14} aria-hidden /> Reveal amounts</>}</button>}
          {error && <p className="c-error" role="alert">{error}</p>}
        </div>
        <div>
          <h3><Globe size={13} aria-hidden /> What everyone else sees</h3>
          <ul className="c-rows is-tight is-public">
            {p.recipients.map((r, i) => <li key={r}><span className="c-who">{short(r)}</span><code>{rowHandles[i] ? short(rowHandles[i]) : "…"}</code></li>)}
            <li className="is-total"><span>Total</span><code>{short(p.total)}</code></li>
          </ul>
          <p className="c-quiet">Addresses and time are public. Amounts, the total and whether it paid are ciphertext.</p>
        </div>
      </div>
    </div>
  );
}

function History({ session, nonce }: { session: Session; nonce: number }) {
  const [ids, setIds] = useState<bigint[] | null>(null);
  const [open, setOpen] = useState<bigint | null>(null);
  useEffect(() => { if (CONTRACT) sentBy(session.address).then((x) => setIds(x.reverse())).catch(() => setIds([])); }, [session.address, nonce]);
  if (!ids?.length) return null;
  return (
    <article className="c-card is-wide">
      <header><h2>Your payouts</h2></header>
      <ul className="c-list">
        {ids.slice(0, 12).map((id) => (
          <li key={id.toString()}>
            <button type="button" className="c-link" onClick={() => setOpen(open === id ? null : id)}>Payout #{id.toString()}</button>
            {open === id && <Receipt session={session} id={id} />}
          </li>
        ))}
      </ul>
    </article>
  );
}

/* ── Received ────────────────────────────────────────────────────────────────── */

function ReceivedTab({ session }: { session: Session | null }) {
  const [items, setItems] = useState<{ p: Payout; handle: Hex }[] | null>(null);
  const [clear, setClear] = useState<Record<string, bigint>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!session || !CONTRACT) return;
    receivedBy(session.address).then(async (ids) => {
      const list = await Promise.all(ids.slice(-20).reverse().map(async (id) => ({ p: await readPayout(id), handle: await paidTo(id, session.address) })));
      setItems(list);
    }).catch(() => setItems([]));
  }, [session]);
  if (!session) return <Locked text="Connect the wallet you were paid at to open your amounts." />;
  const openAll = async () => {
    if (!items) return;
    setBusy(true); setError(null);
    try { setClear((await reveal(session, items.map((x) => x.handle))) as Record<string, bigint>); } catch (e) { setError(plain(e)); } finally { setBusy(false); }
  };
  return (
    <article className="c-card is-wide">
      <header><h2>Paid to you</h2></header>
      <p className="c-quiet">Only this wallet can open these amounts. The people you were paid alongside can&apos;t see yours, and you can&apos;t see theirs.</p>
      {items === null ? <p className="c-quiet">Looking…</p> : items.length === 0 ? <p className="c-quiet">Nothing paid to {short(session.address)} yet.</p> : (
        <>
          <ul className="c-rows">
            {items.map(({ p, handle }) => (
              <li key={p.id.toString()}>
                <span className="c-who"><b>Payout #{p.id.toString()}</b><span className="c-quiet">from {short(p.payer)} · {when(p.at)} · {p.recipients.length} people</span></span>
                <span className="c-amt">{clear[handle.toLowerCase()] !== undefined ? usd(clear[handle.toLowerCase()]) : "•••"}</span>
                <span className="c-onchain"><Lock size={11} aria-hidden /> yours only</span>
              </li>
            ))}
          </ul>
          {!Object.keys(clear).length && <button type="button" className="c-btn is-primary" onClick={openAll} disabled={busy}>{busy ? <><Loader2 size={14} className="c-spin" aria-hidden /> Opening with your signature…</> : <><Eye size={14} aria-hidden /> Reveal my amounts</>}</button>}
          {Object.values(clear).some((v) => v === BigInt(0)) && <p className="c-quiet">$0.00 means that payout was held (it didn&apos;t pass the payer&apos;s checks), so nobody in it was paid.</p>}
        </>
      )}
      {error && <p className="c-error" role="alert">{error}</p>}
    </article>
  );
}

/* ── Audit ───────────────────────────────────────────────────────────────────── */

function PayoutPicker({ onPick }: { onPick: (id: bigint) => void }) {
  const [v, setV] = useState("");
  return (
    <form className="c-row" onSubmit={(e) => { e.preventDefault(); if (/^\d+$/.test(v)) onPick(BigInt(v)); }}>
      <label className="c-field"><span>Payout number</span><input className="c-text" inputMode="numeric" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ""))} placeholder="0" /></label>
      <button type="submit" className="c-btn" disabled={!v}>Open</button>
    </form>
  );
}

function AuditTab({ session }: { session: Session | null }) {
  const [p, setP] = useState<Payout | null>(null);
  const [total, setTotal] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!session) return <Locked text="Connect the auditor wallet the payer named." />;
  const pick = async (id: bigint) => { setError(null); setTotal(null); try { setP(await readPayout(id)); } catch { setError("There's no payout with that number."); setP(null); } };
  const mine = p && p.auditor.toLowerCase() === session.address.toLowerCase();
  return (
    <article className="c-card is-wide">
      <header><h2>Audit a payout</h2></header>
      <p className="c-quiet">A payer can name one auditor per payout. The auditor can open the total, and nothing else: no individual amounts.</p>
      <PayoutPicker onPick={pick} />
      {p && (
        <dl className="c-lines">
          <div><dt>Payer <Public /></dt><dd>{short(p.payer)}</dd></div>
          <div><dt>People paid <Public /></dt><dd>{p.recipients.length}</dd></div>
          <div><dt>Auditor <Public /></dt><dd>{p.auditor === "0x0000000000000000000000000000000000000000" ? "none named" : short(p.auditor)}</dd></div>
          <div><dt>Total <Private /></dt><dd><Secret label="the total" value={total} busy={busy} onReveal={() => { setBusy(true); setError(null); reveal(session, [p.total]).then((r) => setTotal(usd(r[p.total.toLowerCase()] as bigint))).catch((e) => setError(mine ? plain(e) : "This wallet isn't the auditor for this payout, so the network refused to open it.")).finally(() => setBusy(false)); }} /></dd></div>
          <div><dt>Each person&apos;s amount <Private /></dt><dd className="c-quiet">not shared with auditors</dd></div>
        </dl>
      )}
      {error && <p className="c-error" role="alert">{error}</p>}
    </article>
  );
}

/* ── Public view ─────────────────────────────────────────────────────────────── */

function PublicTab({ session }: { session: Session | null }) {
  const [p, setP] = useState<Payout | null>(null);
  const [rows, setRows] = useState<Hex[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tryResult, setTry] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (id: bigint) => {
    setError(null); setTry(null);
    try { setP(await readPayout(id)); setRows(await paidAll(id)); } catch { setError("There's no payout with that number."); setP(null); }
  };
  const attempt = async () => {
    if (!session || !p || !rows[0]) return;
    setBusy(true); setTry(null);
    try {
      const r = await reveal(session, [rows[0]]);
      setTry(`This wallet is allowed to open it: ${usd(r[rows[0].toLowerCase()] as bigint)}. (You are the payer or this recipient.)`);
    } catch { setTry("Refused. The network won't open an amount for a wallet the contract didn't allow."); } finally { setBusy(false); }
  };
  return (
    <article className="c-card is-wide">
      <header><h2>What the chain shows</h2></header>
      <p className="c-quiet">Everything here is read straight from BNB Smart Chain, the way any observer would. No wallet needed.</p>
      <PayoutPicker onPick={pick} />
      {p && (
        <>
          <dl className="c-lines">
            <div><dt>Payer <Public /></dt><dd><a href={addressUrl(p.payer)} target="_blank" rel="noreferrer">{short(p.payer)}</a></dd></div>
            <div><dt>When <Public /></dt><dd>{when(p.at)}</dd></div>
            <div><dt>Limits in force <Public /></dt><dd>{p.policyVersion ? `version ${p.policyVersion}` : "none"}</dd></div>
            <div><dt>Total <Private /></dt><dd><code>{p.total}</code></dd></div>
            <div><dt>Passed the checks? <Private /></dt><dd><code>{p.ok}</code></dd></div>
          </dl>
          <ul className="c-rows is-public">
            {p.recipients.map((r, i) => <li key={r}><span className="c-who"><a href={addressUrl(r)} target="_blank" rel="noreferrer">{short(r)}</a></span><code>{rows[i] ?? "…"}</code></li>)}
          </ul>
          <div className="c-try">
            <p><b>Try to read an amount.</b> Each value above is a handle to an encrypted number. Ask the network to open the first one with your wallet.</p>
            <button type="button" className="c-btn" onClick={attempt} disabled={!session || busy || isZeroHandle(rows[0] ?? "0x")}>
              {busy ? <><Loader2 size={14} className="c-spin" aria-hidden /> Asking…</> : session ? "Try to open it" : "Connect a wallet to try"}
            </button>
            {tryResult && <p className={tryResult.startsWith("Refused") ? "c-ok" : "c-quiet"} role="status">{tryResult}</p>}
          </div>
        </>
      )}
      {error && <p className="c-error" role="alert">{error}</p>}
      <p className="c-quiet c-foot">Contract <a href={addressUrl(CONTRACT ?? "")} target="_blank" rel="noreferrer">{CONTRACT ? short(CONTRACT) : "not set"}</a> · token <a href={addressUrl(CUSDC)} target="_blank" rel="noreferrer">cUSDC {short(CUSDC)}</a></p>
    </article>
  );
}

function Locked({ text }: { text: string }) {
  return <article className="c-card is-wide is-locked"><Lock size={18} aria-hidden /><p>{text}</p></article>;
}
