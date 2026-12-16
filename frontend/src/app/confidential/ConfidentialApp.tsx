"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUp, ArrowUpRight, ChevronLeft, Eye, Lock } from "lucide-react";
import type { Address, Hex } from "viem";
import { connectDirect, directProvider, switchDirect, useDirectWallets } from "../wallet-store";
import { plan } from "../allocate";
import { parsePayout } from "./parse";
import {
  BSC, CONTRACT, FAUCET, MAX_RECIPIENTS, MAX_ROW, UNIT, addTestMoney, addressUrl, clearPolicy, fromCents, isZeroHandle, nativeBalance,
  newRef, openSession, paidAll, paidTo, payPrivately, plain, policyOf, readPayout, receivedBy, reveal, setPolicy, short, treasuryHandle,
  txUrl, usd, withdraw, type Payout, type Progress, type Session,
} from "./fhe";
import "./confidential.css";

/**
 * Private pay, one card like Send: connect → (add test money) → who are you paying → check → paid.
 * Amounts are encrypted in the browser before they leave it; numbers show only when the wallet allowed to see them opens them.
 */
type View = "send" | "received";
type Stage = "say" | "check" | "done";
const isAddress = (s: string) => /^0x[0-9a-fA-F]{40}$/.test(s.trim());
const dollarsIn = (s: string) => {
  const n = Number(s.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? BigInt(Math.round(n * 100)) * (UNIT / BigInt(100)) : null;
};
const initials = (n: string) => n.replace(/^0x/i, "").trim().slice(0, 2).toUpperCase() || "?";
const PROGRESS: Record<Progress, string> = { encrypt: "Encrypting", sign: "Confirm in your wallet", settle: "Paying" };

export default function ConfidentialApp() {
  const { wallets, account } = useDirectWallets();
  const [opened, setOpened] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [view, setView] = useState<View>("send");
  const onBsc = account?.chainId === BSC.id;
  const address = (account?.address ?? null) as Address | null;
  const session = opened && address && onBsc && opened.address.toLowerCase() === address.toLowerCase() ? opened : null;

  useEffect(() => {
    let live = true;
    const provider = directProvider();
    if (!address || !onBsc || !provider) return;
    openSession(provider, address).then((s) => live && setOpened(s)).catch((e) => live && setError(plain(e)));
    return () => { live = false; };
  }, [address, onBsc]);

  const connect = async (rdns: string) => {
    setError(null); setConnecting(rdns);
    try { await connectDirect(rdns, BSC); } catch (e) { setError(plain(e)); } finally { setConnecting(null); }
  };

  return (
    <div className="pay m-wide">
      <div className="pay-card c-card">
        <header className="pay-to">
          <span className="c-lock" aria-hidden><Lock size={15} /></span>
          <span className="pay-to-text">
            <span className="pay-to-name">Private pay</span>
            <span className="pay-status"><span className="pay-live" aria-hidden />Amounts stay encrypted</span>
          </span>
          {session && (
            <span className="c-switch" role="tablist" aria-label="View">
              <button type="button" role="tab" aria-selected={view === "send"} onClick={() => setView("send")}>Send</button>
              <button type="button" role="tab" aria-selected={view === "received"} onClick={() => setView("received")}>Received</button>
            </span>
          )}
        </header>

        {!CONTRACT ? (
          <p className="m-quiet">Private pay is coming to this site soon.</p>
        ) : !account ? (
          <>
            <h1 className="m-ask">Connect your wallet</h1>
            <div className="c-wallets">
              {wallets.length === 0 && <p className="m-quiet">Install MetaMask or another browser wallet to continue.</p>}
              {wallets.map((w) => (
                <button key={w.rdns} type="button" className="c-wallet" onClick={() => connect(w.rdns)} disabled={!!connecting}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.icon} alt="" width={24} height={24} />
                  <span>{connecting === w.rdns ? "Connecting…" : w.name}</span>
                </button>
              ))}
            </div>
          </>
        ) : !onBsc ? (
          <>
            <h1 className="m-ask">Switch to BNB Smart Chain testnet</h1>
            <button type="button" className="pay-send" onClick={() => switchDirect(BSC).catch((e) => setError(plain(e)))}>Switch network</button>
          </>
        ) : !session ? (
          <p className="m-quiet c-center"><span className="m-spin" aria-hidden /> Getting ready…</p>
        ) : view === "send" ? (
          <Send session={session} />
        ) : (
          <Received session={session} />
        )}
        {error && <p className="m-error" role="alert">{error}</p>}
      </div>
    </div>
  );
}

/* ── Balance: hidden until you open it ───────────────────────────────────────── */

function Balance({ session, nonce, onChanged }: { session: Session; nonce: number; onChanged: () => void }) {
  const [handle, setHandle] = useState<Hex | null>(null);
  const [shown, setShown] = useState<{ h: Hex; v: bigint } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [gas, setGas] = useState<bigint | null>(null);
  const [manage, setManage] = useState(false);
  useEffect(() => { treasuryHandle(session.address).then(setHandle).catch(() => {}); nativeBalance(session.address).then(setGas).catch(() => {}); }, [session.address, nonce]);

  const empty = handle !== null && isZeroHandle(handle);
  const value = empty ? BigInt(0) : shown && shown.h === handle ? shown.v : null;
  const open = async () => {
    if (!handle) return;
    setBusy("open"); setError(null);
    try { setShown({ h: handle, v: (await reveal(session, [handle]))[handle.toLowerCase()] as bigint }); } catch (e) { setError(plain(e)); } finally { setBusy(null); }
  };
  const add = async () => {
    setBusy("add"); setError(null);
    try { await addTestMoney(session, BigInt(1000) * UNIT, (n, of) => setBusy(`add ${n}/${of}`)); onChanged(); } catch (e) { setError(plain(e)); } finally { setBusy(null); }
  };
  const noGas = gas !== null && gas < BigInt(3e15);

  return (
    <div className="c-balance">
      <div className="c-balance-row">
        <span className="c-balance-label">Private balance</span>
        {value !== null ? (
          <b className="c-balance-value">{usd(value)}</b>
        ) : (
          <button type="button" className="c-reveal" onClick={open} disabled={!!busy} aria-label="Show balance">
            <span aria-hidden>••••</span> {busy === "open" ? <span className="m-spin" aria-hidden /> : <Eye size={15} aria-hidden />}
          </button>
        )}
      </div>
      {noGas ? (
        <a className="m-text-btn m-link c-left" href={FAUCET} target="_blank" rel="noreferrer">Get tBNB for network fees <ArrowUpRight size={13} aria-hidden /></a>
      ) : (
        <div className="c-balance-actions">
          <button type="button" className="m-text-btn c-left" onClick={add} disabled={!!busy}>
            {busy?.startsWith("add") ? <>Adding test money {busy.slice(4)}…</> : "+ Add $1,000 test money"}
          </button>
          {!empty && <button type="button" className="m-text-btn" onClick={() => setManage((m) => !m)}>{manage ? "Done" : "Limits"}</button>}
        </div>
      )}
      {manage && <Manage session={session} onChanged={onChanged} />}
      {error && <p className="m-error" role="alert">{error}</p>}
    </div>
  );
}

function Manage({ session, onChanged }: { session: Session; onChanged: () => void }) {
  const [budget, setBudget] = useState("");
  const [keep, setKeep] = useState("");
  const [out, setOut] = useState("");
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { policyOf(session.address).then((p) => setActive(p.active)).catch(() => {}); }, [session.address, busy]);
  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key); setError(null);
    try { await fn(); onChanged(); } catch (e) { setError(plain(e)); } finally { setBusy(null); }
  };
  return (
    <div className="c-manage">
      <div className="c-fields">
        <label><span>Max per payout</span><input inputMode="decimal" placeholder="$500" value={budget} onChange={(e) => setBudget(e.target.value)} /></label>
        <label><span>Always keep</span><input inputMode="decimal" placeholder="$50" value={keep} onChange={(e) => setKeep(e.target.value)} /></label>
      </div>
      <div className="c-balance-actions">
        <button type="button" className="m-text-btn c-left" disabled={!!busy || !dollarsIn(budget)} onClick={() => run("limits", () => setPolicy(session, dollarsIn(budget)!, dollarsIn(keep) ?? BigInt(0)))}>
          {busy === "limits" ? "Saving…" : "Save limits"}
        </button>
        {active && <button type="button" className="m-text-btn" disabled={!!busy} onClick={() => run("clear", () => clearPolicy(session))}>{busy === "clear" ? "Removing…" : "Remove limits"}</button>}
      </div>
      <div className="c-fields">
        <label><span>Withdraw</span><input inputMode="decimal" placeholder="$100" value={out} onChange={(e) => setOut(e.target.value)} /></label>
      </div>
      <button type="button" className="m-text-btn c-left" disabled={!!busy || !dollarsIn(out)} onClick={() => run("out", () => withdraw(session, dollarsIn(out)!))}>
        {busy === "out" ? "Withdrawing…" : "Withdraw to wallet"}
      </button>
      {error && <p className="m-error" role="alert">{error}</p>}
    </div>
  );
}

/* ── Send ────────────────────────────────────────────────────────────────────── */

function Send({ session }: { session: Session }) {
  const [stage, setStage] = useState<Stage>("say");
  const [nonce, setNonce] = useState(0);
  const [text, setText] = useState("");
  const [auditor, setAuditor] = useState("");
  const [showAuditor, setShowAuditor] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paid, setPaid] = useState<{ id: bigint; hash: string; totalCents: number } | null>(null);

  const parsed = useMemo(() => (text.trim() ? parsePayout(text) : null), [text]);
  const p = useMemo(() => (parsed ? plan(parsed.total, parsed.rows) : null), [parsed]);
  const ref = useMemo(() => newRef(), [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = parsed?.rows ?? [];
  const issue =
    parsed?.questions[0] ?? p?.issue ??
    (rows.length > MAX_RECIPIENTS ? `Up to ${MAX_RECIPIENTS} people per payout.` : null) ??
    (p && p.cents.some((c) => fromCents(c) > MAX_ROW) ? "Up to $1,000,000 per person." : null) ??
    (rows.some((r) => r.contact.toLowerCase() === session.address.toLowerCase()) ? "You can't pay yourself." : null) ??
    (auditor && !isAddress(auditor) ? "The auditor needs a wallet address." : null);
  const ready = !!p && !issue && rows.length > 0;

  const send = async () => {
    if (!p || !ready) return;
    setError(null);
    try {
      const r = await payPrivately(session, rows.map((row, i) => ({ to: row.contact as Address, amount: fromCents(p.cents[i]) })), ref, auditor ? (auditor as Address) : null, setProgress);
      setPaid({ id: r.id, hash: r.hash, totalCents: p.totalCents });
      setStage("done");
      setNonce((n) => n + 1);
    } catch (e) { setError(plain(e)); } finally { setProgress(null); }
  };

  if (stage === "done" && paid) {
    return <Done session={session} paid={paid} onAgain={() => { setText(""); setAuditor(""); setPaid(null); setStage("say"); }} />;
  }

  if (stage === "check") {
    return (
      <>
        <div className="c-back-row">
          <button type="button" className="m-back" onClick={() => setStage("say")} aria-label="Back" disabled={!!progress}><ChevronLeft size={18} /></button>
          <span className="c-back-title">Check it</span>
        </div>
        <ul className="c-people">
          {rows.map((r, i) => (
            <li key={r.contact}>
              <span className="i-avatar" aria-hidden>{initials(r.name || r.contact)}</span>
              <span className="c-person"><b>{r.name || short(r.contact)}</b>{r.name && <small>{short(r.contact)}</small>}</span>
              <b className="c-amt">{p && p.cents[i] > 0 ? usd(fromCents(p.cents[i])) : "—"}</b>
            </li>
          ))}
        </ul>
        {p && p.totalCents > 0 && <div className="c-total"><span>Total</span><b>{usd(fromCents(p.totalCents))}</b></div>}
        {issue && <p className="c-issue" role="status">{issue}</p>}
        {showAuditor ? (
          <label className="c-fields c-one"><span>Auditor (sees the total only)</span><input value={auditor} onChange={(e) => setAuditor(e.target.value.trim())} placeholder="0x…" spellCheck={false} /></label>
        ) : (
          <button type="button" className="m-text-btn c-left" onClick={() => setShowAuditor(true)}>+ Add an auditor</button>
        )}
        <button type="button" className={`pay-send${progress ? " is-busy" : ""}`} onClick={send} disabled={!ready || !!progress} aria-busy={!!progress || undefined}>
          {progress ? `${PROGRESS[progress]}…` : <><Lock size={15} aria-hidden className="c-inline" /> Pay {p?.totalCents ? usd(fromCents(p.totalCents)) : ""} privately</>}
        </button>
        {error && <p className="m-error" role="alert">{error}</p>}
      </>
    );
  }

  return (
    <>
      <Balance session={session} nonce={nonce} onChanged={() => setNonce((n) => n + 1)} />
      <h1 className="m-ask">Who are you paying?</h1>
      <div className="m-composer">
        <label className="sr-only" htmlFor="c-text">Who you&apos;re paying, and how much</label>
        <textarea id="c-text" className="m-input" rows={5} value={text} spellCheck={false} onChange={(e) => setText(e.target.value)}
          placeholder={"$90 to 0x3Eeb…, 0xEe04… and 0x0FC2…\nor one per line: Ama 0x… $40"}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && text.trim()) setStage("check"); }} />
        <button type="button" className="m-send" onClick={() => setStage("check")} disabled={!text.trim()} aria-label="Next"><ArrowUp size={18} strokeWidth={2.5} aria-hidden /></button>
      </div>
      <p className="m-quiet">Only each person sees their own amount.</p>
    </>
  );
}

function Done({ session, paid, onAgain }: { session: Session; paid: { id: bigint; hash: string; totalCents: number }; onAgain: () => void }) {
  const [p, setP] = useState<Payout | null>(null);
  const [handles, setHandles] = useState<Hex[]>([]);
  const [clear, setClear] = useState<Record<string, bigint | boolean> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publicView, setPublicView] = useState(false);
  useEffect(() => { readPayout(paid.id).then(setP).catch(() => {}); paidAll(paid.id).then(setHandles).catch(() => {}); }, [paid.id]);
  const open = async () => {
    if (!p) return;
    setBusy(true); setError(null);
    try { setClear(await reveal(session, [p.ok, p.total, ...handles])); } catch (e) { setError(plain(e)); } finally { setBusy(false); }
  };
  const held = clear && p ? clear[p.ok.toLowerCase()] === false : false;
  return (
    <div className="pay-done c-done">
      <svg className="pay-check" viewBox="0 0 64 64" aria-hidden><circle cx="32" cy="32" r="29" /><path d="M20 33 l8 8 l16 -18" /></svg>
      <h1 className="pay-done-amount">{held ? "Held" : "Paid privately"}</h1>
      <p className="pay-done-sub">{held ? "It went over your balance or limits, so nobody was paid." : `${p?.recipients.length ?? ""} people paid in one transaction.`}</p>
      {p && (
        <ul className="c-people">
          {p.recipients.map((r, i) => (
            <li key={r}>
              <span className="i-avatar" aria-hidden>{initials(r)}</span>
              <span className="c-person"><a href={addressUrl(r)} target="_blank" rel="noreferrer">{short(r)}</a></span>
              {publicView ? <code className="c-handle">{handles[i] ? `${handles[i].slice(0, 10)}…` : "…"}</code>
                : <b className="c-amt">{clear && handles[i] ? usd(clear[handles[i].toLowerCase()] as bigint) : "••••"}</b>}
            </li>
          ))}
        </ul>
      )}
      {!clear && !publicView && <button type="button" className="btn-connect pay-again" onClick={open} disabled={busy}>{busy ? "Opening…" : <><Eye size={15} aria-hidden className="c-inline" /> Show amounts</>}</button>}
      <button type="button" className="m-text-btn" onClick={() => setPublicView((v) => !v)}>{publicView ? "Back to my view" : "What everyone else sees"}</button>
      {error && <p className="m-error" role="alert">{error}</p>}
      <div className="c-done-links">
        <a href={txUrl(paid.hash)} target="_blank" rel="noreferrer" className="m-text-btn m-link">Receipt <ArrowUpRight size={13} aria-hidden /></a>
        <button type="button" className="m-text-btn" onClick={onAgain}>New payment</button>
      </div>
    </div>
  );
}

/* ── Received ────────────────────────────────────────────────────────────────── */

function Received({ session }: { session: Session }) {
  const [items, setItems] = useState<{ p: Payout; handle: Hex }[] | null>(null);
  const [clear, setClear] = useState<Record<string, bigint> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    receivedBy(session.address)
      .then((ids) => Promise.all(ids.slice(-20).reverse().map(async (id) => ({ p: await readPayout(id), handle: await paidTo(id, session.address) }))))
      .then(setItems)
      .catch(() => setItems([]));
  }, [session.address]);
  const open = async () => {
    if (!items?.length) return;
    setBusy(true); setError(null);
    try { setClear((await reveal(session, items.map((x) => x.handle))) as Record<string, bigint>); } catch (e) { setError(plain(e)); } finally { setBusy(false); }
  };
  return (
    <>
      <h1 className="m-ask">Paid to you</h1>
      {items === null ? <p className="m-quiet c-center"><span className="m-spin" aria-hidden /></p>
        : items.length === 0 ? <p className="m-quiet">Nothing yet. Payments to {short(session.address)} show up here.</p>
        : (
          <>
            <ul className="c-people">
              {items.map(({ p, handle }) => (
                <li key={p.id.toString()}>
                  <span className="i-avatar" aria-hidden>{initials(p.payer)}</span>
                  <span className="c-person"><b>From {short(p.payer)}</b><small>{new Date(p.at * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</small></span>
                  <b className="c-amt">{clear ? usd(clear[handle.toLowerCase()] ?? BigInt(0)) : "••••"}</b>
                </li>
              ))}
            </ul>
            {!clear && <button type="button" className="pay-send" onClick={open} disabled={busy}>{busy ? "Opening…" : "Show my amounts"}</button>}
          </>
        )}
      {error && <p className="m-error" role="alert">{error}</p>}
      <Audit session={session} />
    </>
  );
}

function Audit({ session }: { session: Session }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState("");
  const [total, setTotal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!open) return <button type="button" className="m-text-btn" onClick={() => setOpen(true)}>Audit a payout</button>;
  const check = async () => {
    setBusy(true); setError(null); setTotal(null);
    try {
      const p = await readPayout(BigInt(id));
      setTotal(usd((await reveal(session, [p.total]))[p.total.toLowerCase()] as bigint));
    } catch (e) { setError(/no payout|UnknownPayout/i.test(String(e)) ? "No payout with that number." : plain(e)); } finally { setBusy(false); }
  };
  return (
    <div className="c-manage">
      <div className="c-fields">
        <label><span>Payout number</span><input inputMode="numeric" value={id} onChange={(e) => setId(e.target.value.replace(/\D/g, ""))} placeholder="0" /></label>
      </div>
      {total ? <p className="c-audit">Total paid <b>{total}</b></p>
        : <button type="button" className="m-text-btn c-left" onClick={check} disabled={!id || busy}>{busy ? "Opening…" : "Show total"}</button>}
      {error && <p className="m-error" role="alert">{error}</p>}
    </div>
  );
}
