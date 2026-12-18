"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, Eye, Lock, X } from "lucide-react";
import type { Address, Hex } from "viem";
import { connectDirect, connectPreferred, directProvider, preferredWallet, restoreAllowed, switchDirect, switchProvider, useDirectWallets, type Eip1193, type WalletInfo } from "../wallet-store";
import { requestConnect, useWallet } from "../wallet-bridge";
import { plan, type Row } from "../allocate";
import { parsePayout } from "./parse";
import {
  BSC, CONTRACT, FAUCET, MAX_RECIPIENTS, MAX_ROW, UNIT, addTestMoney, addressUrl, clearPolicy, fromCents, isZeroHandle, nativeBalance,
  newRef, openSession, paidAll, paidTo, payPrivately, plain, policyOf, readPayout, receivedBy, reveal, setPolicy, short, treasuryHandle,
  txUrl, usd, withdraw, type Payout, type Progress, type Session,
} from "./fhe";
import { assignProfiles } from "../profiles";
import { AmountView, Avatar, Keypad, PeoplePill, SwipeToConfirm, Toggle, type Person } from "./ui";
import "./confidential.css";

/**
 * Private pay, one card: who → how much → check → swipe to pay → paid. Amounts are encrypted in the browser before they
 * leave it, and show only when the wallet allowed to see them opens them.
 */
type View = "send" | "received";
type Stage = "who" | "amount" | "check" | "done" | "add";
type Member = Person & { cents?: number };

const EASE = [0.2, 0.8, 0.2, 1] as const;
const isAddress = (s: string) => /^0x[0-9a-fA-F]{40}$/.test(s.trim());
const toUnits = (s: string) => {
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? BigInt(Math.round(n * 100)) * (UNIT / BigInt(100)) : null;
};
const PROGRESS: Record<Progress, string> = { encrypt: "Encrypting", sign: "Confirm in your wallet", settle: "Paying" };
let keySeq = 0;
const nextKey = () => `p${++keySeq}`;

function useFade() {
  const reduce = useReducedMotion();
  return { initial: { opacity: 0, y: reduce ? 0 : 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: reduce ? 0 : -6 }, transition: { duration: reduce ? 0 : 0.24, ease: EASE } };
}

/**
 * The wallet this page works with. A wallet extension connected here comes first. Otherwise the account signed in
 * through clan's own window (email, passkey, or a phone wallet over WalletConnect), which is the only way in on
 * browsers with no wallet extensions, Safari above all.
 */
type Linked = { address: string; chainId: number; provider: Eip1193; name: string };
function useSignedIn(skip: boolean): Linked | null {
  const { address: bridgeAddress, provider: bridgeProvider, via } = useWallet();
  const [linked, setLinked] = useState<Linked | null>(null);
  useEffect(() => {
    if (skip || !bridgeAddress || !bridgeProvider) return;
    let live = true;
    let off = () => {};
    const address = bridgeAddress;
    const name = via && !via.includes("@") ? via : "your wallet";
    bridgeProvider().then(async (provider) => {
      const read = async () => Number(await provider.request({ method: "eth_chainId" }).catch(() => 0));
      const set = (chainId: number) => live && setLinked({ address, chainId, provider, name });
      set(await read());
      const onChain = (id: unknown) => set(Number(id));
      provider.on?.("chainChanged", onChain);
      off = () => provider.removeListener?.("chainChanged", onChain);
    }).catch(() => {});
    return () => { live = false; off(); setLinked(null); };
  }, [skip, bridgeAddress, bridgeProvider, via]);
  return skip ? null : linked;
}

export default function ConfidentialApp() {
  const { wallets, account: direct } = useDirectWallets();
  const signedIn = useSignedIn(!!direct);
  const account = direct ?? signedIn;
  const [opened, setOpened] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [view, setView] = useState<View>("send");
  const onBsc = account?.chainId === BSC.id;
  const address = (account?.address ?? null) as Address | null;
  const session = opened && address && onBsc && opened.address.toLowerCase() === address.toLowerCase() ? opened : null;

  useEffect(() => {
    let live = true;
    const provider = direct ? directProvider() : signedIn?.provider;
    if (!address || !onBsc || !provider) return;
    openSession(provider, address).then((s) => live && setOpened(s)).catch((e) => live && setError(plain(e)));
    return () => { live = false; };
  }, [address, onBsc]); // eslint-disable-line react-hooks/exhaustive-deps -- the provider follows the address

  // Connected already, here or on another page: carry it in without asking again
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (direct || !wallets.length) return;
    let live = true;
    restoreAllowed().finally(() => live && setChecked(true));
    return () => { live = false; };
  }, [direct, wallets.length]);

  const connect = async (rdns?: string) => {
    setError(null); setConnecting(rdns ?? "preferred");
    try { await (rdns ? connectDirect(rdns, BSC) : connectPreferred(BSC)); } catch (e) { setError(plain(e)); } finally { setConnecting(null); }
  };
  const toBsc = async () => {
    setError(null);
    try {
      if (direct) await switchDirect(BSC);
      else if (signedIn) await switchProvider(signedIn.provider, signedIn.name, BSC);
    } catch (e) { setError(plain(e)); }
  };

  return (
    <div className="pay m-wide">
      <div className="pay-card c-card">
        {/* One quiet row: where you are, and who you are. Your portrait wears a small lock, like a seal: everything here is private. */}
        <header className="c-head">
          {session ? (
            <Toggle label="View" value={view} onChange={setView} options={[{ id: "send", label: "Send" }, { id: "received", label: "Received" }]} />
          ) : (
            <h2 className="c-head-word">private</h2>
          )}
          <span className="c-seal" data-tip="Amounts stay encrypted" tabIndex={0}
            aria-label={session ? `Signed in as ${session.address}. Amounts stay encrypted.` : "Amounts stay encrypted."}>
            {session ? <Avatar address={session.address} size={36} ring={false} /> : <span className="c-seal-anon"><Avatar address="0x0" profile={13} size={36} ring={false} /></span>}
            <span className="c-seal-lock" aria-hidden><Lock size={9} strokeWidth={2.6} /></span>
          </span>
        </header>

        {!CONTRACT ? (
          <p className="m-quiet">Private pay is coming to this site soon.</p>
        ) : !account ? (
          <>
            <ConnectOne wallets={wallets} connecting={connecting} onConnect={connect} checking={!!wallets.length && !checked} />
            <OnChain />
          </>
        ) : !onBsc ? (
          <div className="c-connect">
            {/* Already connected (perhaps from another page): one press moves the same wallet to BNB Smart Chain */}
            <button type="button" className="pay-send c-connect-btn" onClick={toBsc}>Continue on BNB Smart Chain</button>
          </div>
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

/* ── On-chain now: two real payouts, readable by anyone, no wallet needed ───────── */

/** The live run on BNB Smart Chain testnet (confidential/evidence/bsc-testnet-e2e.md): payout #0 paid everyone,
 *  payout #1 went over the payer's encrypted budget and paid nobody. Only that deployment has a published answer. */
const LIVE_RUN = {
  contract: "0x521abbdf46051848f3b0a9d9a0b960c02eb96d8a",
  evidence: "https://github.com/mauyaa/clan-protocol/blob/main/confidential/evidence/bsc-testnet-e2e.md",
  tx: { 0: "0xe6c8b75e9d58f06081422caa244d0975d972634cd77c78cb45e1a75c7f57f5da", 1: "0x6fab26b50c83c7379365e07e7c7121f6f576740dbc7bd0ef4bd4d58eab32c0f8" } as Record<number, string>,
  outcome: { 0: "Paid everyone, $300 in total", 1: "Over budget, so it paid nobody" } as Record<number, string>,
};

/**
 * What a stranger sees of clan's private payouts, read straight from the chain: who was paid, when, and ciphertext.
 * The two payouts from the live run sit side by side: one paid, one was held. From here they look the same.
 */
function OnChain() {
  const [rows, setRows] = useState<{ p: Payout; handles: Hex[] }[] | null>(null);
  const [answer, setAnswer] = useState(false);
  const known = CONTRACT?.toLowerCase() === LIVE_RUN.contract;
  useEffect(() => {
    let live = true;
    const ids = known ? [BigInt(0), BigInt(1)] : [];
    Promise.all(ids.map(async (id) => ({ p: await readPayout(id), handles: await paidAll(id) })))
      .then((r) => { if (live) setRows(r); }).catch(() => { if (live) setRows([]); });
    return () => { live = false; };
  }, [known]);
  if (!known || (rows && !rows.length)) return null;
  const when = (at: number) => new Date(at * 1000).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <section className="c-chain" aria-labelledby="c-chain-title">
      <p className="c-chain-kicker">On-chain now · BNB testnet</p>
      <h3 id="c-chain-title" className="c-chain-title">One paid everyone. One paid nobody.</h3>
      <p className="c-chain-sub">This is everything the chain shows. Can you tell which is which?</p>
      <div className="c-chain-list">
        {(rows ?? [null, null]).map((r, i) => {
          const faces = r ? assignProfiles(r.p.recipients) : null;
          return (
            <article key={i} className="c-chain-item" aria-busy={!r}>
              <header>
                <b>Payout #{i}</b>
                <span>{r ? when(r.p.at) : "Reading…"}</span>
                <a href={txUrl(LIVE_RUN.tx[i])} target="_blank" rel="noreferrer" className="c-link" aria-label={`Payout ${i} on BscScan`}>BscScan <ArrowUpRight size={12} aria-hidden /></a>
              </header>
              <ul>
                {(r?.p.recipients ?? [null, null, null]).map((a, j) => (
                  <li key={j}>
                    {a ? <Avatar address={a} profile={faces?.get(a.toLowerCase())} size={24} ring={false} /> : <span className="c-chain-dot" />}
                    <span className="c-handle">{a ? short(a) : "…"}</span>
                    <code className="c-handle c-cipher">{r?.handles[j] ? `${r.handles[j].slice(0, 12)}…` : "…"}</code>
                  </li>
                ))}
              </ul>
              <p className="c-chain-total"><span>Total</span><code className="c-handle c-cipher">{r ? `${r.p.total.slice(0, 12)}…` : "…"}</code></p>
              {answer && <p className={`c-chain-answer${i === 0 ? " is-paid" : ""}`}>{LIVE_RUN.outcome[i]}</p>}
            </article>
          );
        })}
      </div>
      {answer ? (
        <p className="c-chain-note">Only the payer could open these. We published the answer from our <a href={LIVE_RUN.evidence} target="_blank" rel="noreferrer">live run</a>; the chain never shows it.</p>
      ) : (
        <button type="button" className="m-text-btn" onClick={() => setAnswer(true)} disabled={!rows}>Which one paid?</button>
      )}
    </section>
  );
}

/* ── Connect ─────────────────────────────────────────────────────────────────── */

/**
 * One button. It opens the wallet you use (the last one here, or the browser's own) and moves it to BNB Smart Chain in
 * the same approval. Anyone with several wallets can pick another underneath; nobody has to.
 */
function ConnectOne({ wallets, connecting, onConnect, checking }: { wallets: WalletInfo[]; connecting: string | null; onConnect: (rdns?: string) => void; checking: boolean }) {
  const [others, setOthers] = useState(false);
  // Wallets announce themselves a moment after the page loads; only say "no wallet" once they've had time to
  const [waited, setWaited] = useState(false);
  useEffect(() => { const t = setTimeout(() => setWaited(true), 900); return () => clearTimeout(t); }, []);
  const preferred = wallets.length ? preferredWallet() : null;
  const rest = wallets.filter((w) => w.rdns !== preferred?.rdns);
  if (!wallets.length) {
    if (!waited) return <div className="c-connect" aria-busy="true"><span className="pay-send c-connect-btn is-waiting" aria-hidden /></div>;
    // No wallet extension (Safari, most phones): clan's own window, with email, a passkey, or a phone wallet over WalletConnect
    return (
      <div className="c-connect">
        <button type="button" className="pay-send c-connect-btn" onClick={requestConnect}>
          <span>Connect wallet</span>
        </button>
      </div>
    );
  }
  return (
    <div className="c-connect">
      <button type="button" className="pay-send c-connect-btn" onClick={() => onConnect()} disabled={!!connecting || checking}>
        {/* eslint-disable-next-line @next/next/no-img-element -- data: URI announced by the wallet */}
        {preferred && <img src={preferred.icon} alt="" width={22} height={22} />}
        <span>{connecting ? "Check your wallet" : "Connect wallet"}</span>
      </button>
      {rest.length > 0 && (others ? (
        <div className="c-wallets">
          {rest.map((w) => (
            <button key={w.rdns} type="button" className="c-wallet" onClick={() => onConnect(w.rdns)} disabled={!!connecting}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.icon} alt="" width={28} height={28} />
              <span>{connecting === w.rdns ? "Connecting…" : w.name}</span>
            </button>
          ))}
        </div>
      ) : (
        <button type="button" className="m-text-btn c-connect-more" onClick={() => setOthers(true)}>Use another wallet</button>
      ))}
    </div>
  );
}

/* ── Balance ─────────────────────────────────────────────────────────────────── */

function Balance({ session, nonce, onAdd, onChanged }: { session: Session; nonce: number; onAdd: () => void; onChanged: () => void }) {
  const [handle, setHandle] = useState<Hex | null>(null);
  const [shown, setShown] = useState<{ h: Hex; v: bigint } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manage, setManage] = useState(false);
  useEffect(() => { treasuryHandle(session.address).then(setHandle).catch(() => {}); }, [session.address, nonce]);

  const empty = handle !== null && isZeroHandle(handle);
  const value = empty ? BigInt(0) : shown && shown.h === handle ? shown.v : null;
  const open = async () => {
    if (!handle) return;
    setBusy(true); setError(null);
    try { setShown({ h: handle, v: (await reveal(session, [handle]))[handle.toLowerCase()] as bigint }); } catch (e) { setError(plain(e)); } finally { setBusy(false); }
  };
  return (
    <div className="c-balance">
      <div className="c-balance-row">
        <span className="c-balance-label">Private balance</span>
        {value !== null ? (
          <motion.b key={String(value)} className="c-balance-value" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{usd(value)}</motion.b>
        ) : (
          <button type="button" className="c-reveal" onClick={open} disabled={busy} aria-label="Show balance">
            <span aria-hidden>••••</span> {busy ? <span className="m-spin" aria-hidden /> : <Eye size={15} aria-hidden />}
          </button>
        )}
      </div>
      <div className="c-balance-actions">
        <button type="button" className="m-text-btn c-left" onClick={onAdd}>+ Add money</button>
        {!empty && <button type="button" className="m-text-btn" onClick={() => setManage((m) => !m)} aria-expanded={manage}>{manage ? "Done" : "Limits"}</button>}
      </div>
      <AnimatePresence initial={false}>
        {manage && (
          <motion.div key="manage" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: EASE }} style={{ overflow: "hidden" }}>
            <Manage session={session} onChanged={onChanged} />
          </motion.div>
        )}
      </AnimatePresence>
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
  const dollars = (s: string) => toUnits(s.replace(/[^0-9.]/g, ""));
  useEffect(() => { policyOf(session.address).then((p) => setActive(p.active)).catch(() => {}); }, [session.address, busy]);
  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key); setError(null);
    try { await fn(); onChanged(); } catch (e) { setError(plain(e)); } finally { setBusy(null); }
  };
  return (
    <div className="c-manage">
      <div className="c-fields">
        <label><span>Max per payment</span><input inputMode="decimal" placeholder="$500" value={budget} onChange={(e) => setBudget(e.target.value)} /></label>
        <label><span>Always keep</span><input inputMode="decimal" placeholder="$50" value={keep} onChange={(e) => setKeep(e.target.value)} /></label>
      </div>
      <div className="c-balance-actions">
        <button type="button" className="m-text-btn c-left" disabled={!!busy || !dollars(budget)} onClick={() => run("limits", () => setPolicy(session, dollars(budget)!, dollars(keep) ?? BigInt(0)))}>
          {busy === "limits" ? "Saving…" : "Save limits"}
        </button>
        {active && <button type="button" className="m-text-btn" disabled={!!busy} onClick={() => run("clear", () => clearPolicy(session))}>{busy === "clear" ? "Removing…" : "Remove limits"}</button>}
      </div>
      <div className="c-fields">
        <label><span>Withdraw</span><input inputMode="decimal" placeholder="$100" value={out} onChange={(e) => setOut(e.target.value)} /></label>
      </div>
      <button type="button" className="m-text-btn c-left" disabled={!!busy || !dollars(out)} onClick={() => run("out", () => withdraw(session, dollars(out)!))}>
        {busy === "out" ? "Withdrawing…" : "Withdraw to wallet"}
      </button>
      {error && <p className="m-error" role="alert">{error}</p>}
    </div>
  );
}

/* ── Send ────────────────────────────────────────────────────────────────────── */

function Send({ session }: { session: Session }) {
  const fade = useFade();
  const [stage, setStage] = useState<Stage>("who");
  const [nonce, setNonce] = useState(0);
  const [people, setPeople] = useState<Member[]>([]);
  const [amount, setAmount] = useState("");
  const [auditor, setAuditor] = useState("");
  const [showAuditor, setShowAuditor] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paid, setPaid] = useState<{ id: bigint; hash: string } | null>(null);
  const refresh = () => setNonce((n) => n + 1);

  // Fixed amounts from a pasted list pay exactly those; otherwise the amount is split equally, to the cent.
  const fixed = people.length > 0 && people.every((p) => p.cents !== undefined);
  const rows: Row[] = people.map((p) => (fixed ? { name: p.name, contact: p.address, mode: "fixed", value: (p.cents ?? 0) / 100 } : { name: p.name, contact: p.address, mode: "equal", value: 0 }));
  const p = plan(fixed ? null : Number(amount) || null, rows);
  const faces = assignProfiles(people.map((m) => m.address)); // the same portraits as the pill
  const ref = useMemo(() => newRef(), [people, amount]); // eslint-disable-line react-hooks/exhaustive-deps
  const issue =
    (people.length > MAX_RECIPIENTS ? `Up to ${MAX_RECIPIENTS} people per payment.` : null) ??
    (p.cents.some((c) => fromCents(c) > MAX_ROW) ? "Up to $1,000,000 per person." : null) ??
    (auditor && !isAddress(auditor) ? "The auditor needs a wallet address." : null) ??
    p.issue;

  const pay = async () => {
    if (issue) return;
    setError(null);
    try {
      const r = await payPrivately(session, people.map((m, i) => ({ to: m.address as Address, amount: fromCents(p.cents[i]) })), ref, auditor ? (auditor as Address) : null, setProgress);
      setPaid({ id: r.id, hash: r.hash });
      setStage("done");
      refresh();
    } catch (e) { setError(plain(e)); } finally { setProgress(null); }
  };
  const reset = () => { setPeople([]); setAmount(""); setAuditor(""); setShowAuditor(false); setPaid(null); setStage("who"); };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {stage === "who" && (
        <motion.div key="who" className="c-stage" {...fade}>
          <Balance session={session} nonce={nonce} onAdd={() => setStage("add")} onChanged={refresh} />
          <Who me={session.address} people={people} setPeople={setPeople} onNext={() => setStage(fixed ? "check" : "amount")} />
        </motion.div>
      )}

      {stage === "add" && (
        <motion.div key="add" className="c-stage" {...fade}>
          <AddMoney session={session} onBack={() => setStage("who")} onDone={() => { refresh(); setStage("who"); }} />
        </motion.div>
      )}

      {stage === "amount" && (
        <motion.div key="amount" className="c-stage" {...fade}>
          <Back title="How much?" onBack={() => setStage("who")} />
          <PeoplePill people={people} size={36} />
          <AmountView value={amount} sub={people.length > 1 && p.totalCents > 0 && !p.issue ? `${usd(fromCents(p.cents[people.length - 1]))} each` : "In total"} />
          <Keypad value={amount} onChange={setAmount} />
          <button type="button" className="pay-send" disabled={!(Number(amount) > 0) || !!p.issue} onClick={() => setStage("check")}>Next</button>
        </motion.div>
      )}

      {stage === "check" && (
        <motion.div key="check" className="c-stage" {...fade}>
          <Back title="Check it" onBack={() => setStage(fixed ? "who" : "amount")} disabled={!!progress} />
          <ul className="c-people">
            {people.map((m, i) => (
              <li key={m.key}>
                <Avatar address={m.address} profile={faces.get(m.address.toLowerCase())} size={40} ring={false} />
                <span className="c-person"><b>{m.name || short(m.address)}</b>{m.name && <small>{short(m.address)}</small>}</span>
                <b className="c-amt">{usd(fromCents(p.cents[i] ?? 0))}</b>
              </li>
            ))}
          </ul>
          <div className="c-total"><span>Total</span><b>{usd(fromCents(p.totalCents))}</b></div>
          {issue && <p className="c-issue" role="status">{issue}</p>}
          {showAuditor ? (
            <label className="c-fields c-one"><span>Auditor · sees the total only</span><input value={auditor} onChange={(e) => setAuditor(e.target.value.trim())} placeholder="0x…" spellCheck={false} autoFocus /></label>
          ) : (
            <button type="button" className="m-text-btn c-left" onClick={() => setShowAuditor(true)}>+ Add an auditor</button>
          )}
          <SwipeToConfirm label={`Swipe to pay ${usd(fromCents(p.totalCents))}`} busy={!!progress} busyLabel={progress ? PROGRESS[progress] : null} disabled={!!issue} onConfirm={pay} />
          {error && <p className="m-error" role="alert">{error}</p>}
        </motion.div>
      )}

      {stage === "done" && paid && (
        <motion.div key="done" className="c-stage" {...fade}>
          <Done session={session} paid={paid} people={people} onAgain={reset} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Back({ title, onBack, disabled }: { title: string; onBack: () => void; disabled?: boolean }) {
  return (
    <div className="c-back-row">
      <button type="button" className="m-back" onClick={onBack} aria-label="Back" disabled={disabled}><ChevronLeft size={18} /></button>
      <span className="c-back-title">{title}</span>
    </div>
  );
}

/** Who: the people being paid, as profiles. Add one at a time, or paste a list. */
function Who({ me, people, setPeople, onNext }: { me: string; people: Member[]; setPeople: (f: (p: Member[]) => Member[]) => void; onNext: () => void }) {
  const [adding, setAdding] = useState(people.length === 0);
  const [selected, setSelected] = useState<string | null>(null);
  const [addr, setAddr] = useState("");
  const [name, setName] = useState("");
  const [paste, setPaste] = useState(false);
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const addrRef = useRef<HTMLInputElement>(null);
  const sel = people.find((p) => p.key === selected) ?? null;

  const add = () => {
    const a = addr.trim();
    if (!isAddress(a)) return setNote("Enter a wallet address (0x…).");
    if (a.toLowerCase() === me.toLowerCase()) return setNote("That's your own wallet.");
    if (people.some((p) => p.address.toLowerCase() === a.toLowerCase())) return setNote("Already added.");
    if (people.length >= MAX_RECIPIENTS) return setNote(`Up to ${MAX_RECIPIENTS} people per payment.`);
    setPeople((ps) => [...ps.map((p) => ({ ...p, cents: undefined })), { key: nextKey(), address: a, name: name.trim() }]);
    setAddr(""); setName(""); setNote(null);
    addrRef.current?.focus();
  };
  const readList = () => {
    const r = parsePayout(text);
    if (r.questions.length) return setNote(r.questions[0]);
    const pl = plan(r.total, r.rows);
    if (pl.issue) return setNote(pl.issue);
    const fresh = r.rows.filter((row) => row.contact.toLowerCase() !== me.toLowerCase());
    setPeople(() => fresh.map((row, i) => ({ key: nextKey(), address: row.contact, name: row.name, cents: pl.cents[r.rows.indexOf(row)] ?? pl.cents[i] })));
    setPaste(false); setAdding(false); setNote(null); setText("");
  };

  return (
    <>
      <h1 className="m-ask">Who are you paying?</h1>
      <div className="c-who">
        <PeoplePill people={people} selected={selected} onSelect={setSelected} onAdd={() => { setAdding(true); setPaste(false); setSelected(null); window.setTimeout(() => addrRef.current?.focus(), 30); }} />
        <AnimatePresence initial={false} mode="wait">
          {sel ? (
            <motion.div key={`sel-${sel.key}`} className="c-selected" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span className="c-person"><b>{sel.name || "No name"}</b><a href={addressUrl(sel.address)} target="_blank" rel="noreferrer">{short(sel.address)}</a></span>
              <button type="button" className="c-remove" onClick={() => { setPeople((ps) => ps.filter((p) => p.key !== sel.key)); setSelected(null); }} aria-label={`Remove ${sel.name || short(sel.address)}`}><X size={15} aria-hidden /> Remove</button>
            </motion.div>
          ) : people.length > 0 ? (
            <motion.p key="count" className="c-count" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{people.length} {people.length === 1 ? "person" : "people"}</motion.p>
          ) : null}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false} mode="wait">
        {paste ? (
          <motion.div key="paste" className="c-form" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22, ease: EASE }}>
            <div className="m-composer">
              <label className="sr-only" htmlFor="c-list">A list of people and amounts</label>
              <textarea id="c-list" className="m-input c-list" rows={4} value={text} spellCheck={false} autoFocus onChange={(e) => setText(e.target.value)} placeholder={"Ama 0x… $40\nKai 0x… $35"} />
            </div>
            <div className="c-balance-actions">
              <button type="button" className="m-text-btn c-left" onClick={() => setPaste(false)}>Cancel</button>
              <button type="button" className="m-text-btn" onClick={readList} disabled={!text.trim()}>Use this list</button>
            </div>
          </motion.div>
        ) : adding ? (
          <motion.form key="add" className="c-form" onSubmit={(e) => { e.preventDefault(); add(); }} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22, ease: EASE }}>
            <div className="c-fields">
              <label className="c-grow"><span>Wallet</span><input ref={addrRef} value={addr} onChange={(e) => { setAddr(e.target.value.trim()); setNote(null); }} placeholder="0x…" spellCheck={false} autoComplete="off" /></label>
              <label><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional" maxLength={24} /></label>
            </div>
            <div className="c-balance-actions">
              <button type="button" className="m-text-btn c-left" onClick={() => { setPaste(true); setNote(null); }}>Paste a list</button>
              <button type="submit" className="m-text-btn" disabled={!addr}>Add</button>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>
      {note && <p className="c-issue" role="status">{note}</p>}

      <button type="button" className="pay-send" disabled={!people.length} onClick={onNext}>{people.length ? "Next" : "Add someone to pay"}</button>
    </>
  );
}

function AddMoney({ session, onBack, onDone }: { session: Session; onBack: () => void; onDone: () => void }) {
  const [amount, setAmount] = useState("");
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [gas, setGas] = useState<bigint | null>(null);
  useEffect(() => { nativeBalance(session.address).then(setGas).catch(() => {}); }, [session.address]);
  const noGas = gas !== null && gas < BigInt(3e15);
  const units = toUnits(amount);
  const go = async () => {
    if (!units) return;
    setError(null); setStep("Starting");
    try { await addTestMoney(session, units, (n, of) => setStep(`Step ${n} of ${of}`)); onDone(); } catch (e) { setError(plain(e)); } finally { setStep(null); }
  };
  return (
    <>
      <Back title="Add money" onBack={onBack} disabled={!!step} />
      <AmountView value={amount} sub="Test cUSDC" note="Free on testnet · kept encrypted" />
      <Keypad value={amount} onChange={setAmount} max={100_000} />
      {noGas && (
        <a className="c-gas" href={FAUCET} target="_blank" rel="noreferrer">
          <span>First, get free tBNB for network fees</span><ArrowUpRight size={15} aria-hidden />
        </a>
      )}
      <SwipeToConfirm label={units ? `Swipe to add ${usd(units)}` : "Enter an amount"} disabled={!units || noGas} busy={!!step} busyLabel={step} onConfirm={go} />
      {error && <p className="m-error" role="alert">{error}</p>}
    </>
  );
}

function Done({ session, paid, people, onAgain }: { session: Session; paid: { id: bigint; hash: string }; people: Member[]; onAgain: () => void }) {
  const reduce = useReducedMotion();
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
  const nameOf = (a: string) => people.find((m) => m.address.toLowerCase() === a.toLowerCase())?.name;
  const recipients = p?.recipients ?? people.map((m) => m.address as Address);
  const faces = assignProfiles(recipients);
  return (
    <div className="c-done">
      <PeoplePill people={recipients.map((a) => ({ key: a, address: a, name: nameOf(a) ?? "" }))} size={48} done={!held} />
      <motion.h1 className="pay-done-amount" initial={{ opacity: 0, y: reduce ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.35 }}>{held ? "Held" : "Paid privately"}</motion.h1>
      <p className="pay-done-sub">{held ? "It went over your balance or limits, so nobody was paid." : "Only each person can see what they got."}</p>
      <ul className="c-people">
        {recipients.map((a, i) => (
          <li key={a}>
            <Avatar address={a} profile={faces.get(a.toLowerCase())} size={36} ring={false} />
            <span className="c-person"><b>{nameOf(a) || short(a)}</b>{nameOf(a) && <small>{short(a)}</small>}</span>
            {publicView ? <code className="c-handle">{handles[i] ? `${handles[i].slice(0, 10)}…` : "…"}</code>
              : <b className="c-amt">{clear && handles[i] ? usd(clear[handles[i].toLowerCase()] as bigint) : "••••"}</b>}
          </li>
        ))}
      </ul>
      {!clear && !publicView && <button type="button" className="btn-connect pay-again" onClick={open} disabled={busy}>{busy ? "Opening…" : <><Eye size={15} aria-hidden className="c-inline" /> Show amounts</>}</button>}
      <button type="button" className="m-text-btn" onClick={() => setPublicView((v) => !v)}>{publicView ? "Back to my view" : "What everyone else sees"}</button>
      {error && <p className="m-error" role="alert">{error}</p>}
      <div className="c-done-links">
        <a href={txUrl(paid.hash)} target="_blank" rel="noreferrer" className="m-text-btn c-link">Receipt <ArrowUpRight size={13} aria-hidden /></a>
        <button type="button" className="m-text-btn" onClick={onAgain}>New payment</button>
      </div>
    </div>
  );
}

/* ── Received ────────────────────────────────────────────────────────────────── */

function Received({ session }: { session: Session }) {
  const fade = useFade();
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
    <motion.div className="c-stage" {...fade}>
      <h1 className="m-ask">Paid to you</h1>
      {items === null ? <p className="m-quiet c-center"><span className="m-spin" aria-hidden /></p>
        : items.length === 0 ? (
          <div className="c-empty">
            <span className="c-empty-me"><Avatar address={session.address} size={64} ring={false} /></span>
            <p className="m-quiet">Nothing yet. Payments to {short(session.address)} show up here.</p>
          </div>
        )
        : (
          <>
            <ul className="c-people">
              {items.map(({ p, handle }) => (
                <li key={p.id.toString()}>
                  <Avatar address={p.payer} size={40} ring={false} />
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
    </motion.div>
  );
}

function Audit({ session }: { session: Session }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState("");
  const [total, setTotal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!open) return <button type="button" className="m-text-btn" onClick={() => setOpen(true)}>Audit a payment</button>;
  const check = async () => {
    setBusy(true); setError(null); setTotal(null);
    try {
      const p = await readPayout(BigInt(id));
      setTotal(usd((await reveal(session, [p.total]))[p.total.toLowerCase()] as bigint));
    } catch (e) { setError(/UnknownPayout|no payout/i.test(String(e)) ? "No payment with that number." : plain(e)); } finally { setBusy(false); }
  };
  return (
    <div className="c-manage">
      <div className="c-fields">
        <label><span>Payment number</span><input inputMode="numeric" value={id} onChange={(e) => setId(e.target.value.replace(/\D/g, ""))} placeholder="0" autoFocus /></label>
      </div>
      {total ? <p className="c-audit">Total paid <b>{total}</b></p>
        : <button type="button" className="m-text-btn c-left" onClick={check} disabled={!id || busy}>{busy ? "Opening…" : "Show total"}</button>}
      {error && <p className="m-error" role="alert">{error}</p>}
    </div>
  );
}
