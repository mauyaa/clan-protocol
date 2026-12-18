"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";
import MethodMark from "./MethodMark";
import { useLoginWithEmail, useLoginWithPasskey, useSignupWithPasskey } from "@privy-io/react-auth";
import { NETWORK_CHAIN, connectDirect, preferredWallet, useDirectWallets, type WalletInfo } from "./wallet-store";
import { readLastMethod, saveLastMethod, type LastMethod } from "./last-method";
import { NET } from "./network";
import { friendly } from "./errors";

type View = "start" | "code" | "wallet" | "passkey";

/** Each wallet press is one attempt (there is only one sign-in window); see pickWallet. */
let attempts = 0;
const nextAttempt = () => ++attempts;
const isCurrent = (n: number) => n === attempts;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const enter = { duration: 0.24, ease: [0, 0, 0.38, 0.9] as const };   // motion-medium-2, entrance
const exit = { duration: 0.15, ease: [0.2, 0, 1, 0.9] as const };     // motion-medium-1, exit

type Props = {
  open: boolean;
  onClose: () => void;
  onAllWallets: () => void;
};

/**
 * clan's sign-in: a wallet first, then email or a passkey. One title row (manual §8.4), one column,
 * one primary action. Laptops: a panel dropping from Connect at the top right. Phones: a bottom sheet.
 */
export default function ConnectModal({ open, onClose, onAllWallets }: Props) {
  const reduce = useReducedMotion();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false); // false on the server, true in the browser
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("start");
  const [compact, setCompact] = useState(false);

  // Email
  const { sendCode, loginWithCode } = useLoginWithEmail();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const codeInput = useRef<HTMLInputElement>(null);

  // Passkey: a new account (and its wallet) from the device's fingerprint, face or screen lock, or sign back in
  const { signupWithPasskey } = useSignupWithPasskey();
  const { loginWithPasskey } = useLoginWithPasskey();

  // Wallets
  const { wallets } = useDirectWallets();
  const [pickedWallet, setPickedWallet] = useState<WalletInfo | null>(null);
  const [moreWallets, setMoreWallets] = useState(false);

  // Most recent sign-in in this browser, offered first
  const [last, setLast] = useState<LastMethod | null>(null);
  const [showEmailForm, setShowEmailForm] = useState(true);

  // Compact window class (< 600px): bottom sheet instead of a centred dialog
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 599px)");
    const set = () => setCompact(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  // Fresh first step each time it opens
  useEffect(() => {
    if (!open) return;
    nextAttempt();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setView("start"); setError(null); setCode(""); setBusy(false); setPickedWallet(null); setMoreWallets(false);
    const m = readLastMethod();
    const usable = m && (m.type === "email" || m.type === "wallet" || m.type === "all" || m.type === "passkey") ? m : null;
    setLast(usable);
    if (usable?.type === "email") setEmail(usable.email);
    setShowEmailForm(false); // email and passkey wait behind one quiet row; the wallet comes first
  }, [open]);

  // Focus: first control on open and on each step; Tab stays inside; Esc closes; page behind doesn't scroll
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key !== "Tab" || !dialog.current) return;
      const f = [...dialog.current.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), a[href]")];
      if (!f.length) return;
      const first = f[0], lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => dialog.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(), 30);
    return () => clearTimeout(t);
  }, [view, open, showEmailForm]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const requestCode = async (e?: React.FormEvent, to?: string) => {
    e?.preventDefault();
    const address = (to ?? email).trim();
    if (!EMAIL_RE.test(address)) { setError("Enter an email address in the format name@example.com."); return; }
    setBusy(true); setError(null);
    try {
      await sendCode({ email: address });
      setEmail(address); setView("code"); setCode(""); setResendIn(30);
    } catch {
      setError("We couldn't send a code to that address. Check it and try again.");
    }
    setBusy(false);
  };

  const verify = async (value: string) => {
    setBusy(true); setError(null);
    try {
      await loginWithCode({ code: value });
      saveLastMethod({ type: "email", email: email.trim() });
      onClose();
    } catch {
      setError("That code didn't match. Check the latest email and try again.");
      setCode("");
      codeInput.current?.focus();
    }
    setBusy(false);
  };

  const onCodeChange = (v: string) => {
    const digits = v.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    setError(null);
    if (digits.length === 6) void verify(digits);
  };

  const passkey = async (mode: "create" | "use") => {
    setView("passkey"); setBusy(true); setError(null);
    try {
      await (mode === "create" ? signupWithPasskey() : loginWithPasskey());
      saveLastMethod({ type: "passkey" });
      onClose();
    } catch {
      setError(mode === "create"
        ? "The passkey wasn't created. The prompt may have been closed. Try again."
        : "That didn't sign you in. If you're new to clan, choose Create a passkey.");
    }
    setBusy(false);
  };

  // Each press is one attempt; leaving the step (back, another wallet, closing) makes an attempt still waiting on the
  // wallet stale, so its late answer can't close the window or show an error over a different choice.
  const pickWallet = async (w: WalletInfo) => {
    const n = nextAttempt();
    setPickedWallet(w); setView("wallet"); setError(null); setBusy(true);
    try {
      await connectDirect(w.rdns, NETWORK_CHAIN);
      saveLastMethod({ type: "wallet", rdns: w.rdns, name: w.name });
      if (isCurrent(n)) onClose();
    } catch (e) {
      if (isCurrent(n)) setError(friendly(e, "Couldn't sign you in. Try again."));
    }
    if (isCurrent(n)) setBusy(false);
  };
  const backToList = () => { nextAttempt(); setView("start"); setShowEmailForm(false); setError(null); setBusy(false); };

  // One list, in the chooser's style: the way you used last comes first, then the rest. No titles, no repeats.
  const lastWallet = last?.type === "wallet" ? wallets.find((w) => w.rdns === last.rdns) : undefined;
  const preferredInfo = preferredWallet();
  const mainWallet = lastWallet ?? (preferredInfo ? wallets.find((w) => w.rdns === preferredInfo.rdns) : undefined);
  const otherWallets = wallets.filter((w) => w.rdns !== mainWallet?.rdns);
  type Row = { key: string; icon: React.ReactNode; label: string; run: () => void; recent?: boolean };
  const walletRow: Row = mainWallet
    ? { key: "w", icon: <MethodMark mark={{ kind: "wallet", icon: mainWallet.icon }} />, label: mainWallet.name, run: () => pickWallet(mainWallet), recent: !!lastWallet }
    : { key: "w", icon: <MethodMark mark={{ kind: "wallet" }} />, label: "Wallet", run: onAllWallets };
  const emailRow: Row = last?.type === "email"
    ? { key: "e", icon: <MethodMark mark={{ kind: "email" }} />, label: last.email, run: () => void requestCode(undefined, last.email), recent: true }
    : { key: "e", icon: <MethodMark mark={{ kind: "email" }} />, label: "Email", run: () => { setError(null); setShowEmailForm(true); } };
  const passkeyRow: Row = {
    key: "p", icon: <MethodMark mark={{ kind: "passkey" }} />, label: "Passkey", recent: last?.type === "passkey",
    run: last?.type === "passkey" ? () => void passkey("use") : () => { setView("passkey"); setError(null); },
  };
  const rows: Row[] = [
    ...(last?.type === "email" ? [emailRow, walletRow, passkeyRow] : last?.type === "passkey" ? [passkeyRow, walletRow, emailRow] : [walletRow, emailRow, passkeyRow]),
    ...(moreWallets ? otherWallets.map((w) => ({ key: w.rdns, icon: <MethodMark mark={{ kind: "wallet", icon: w.icon }} />, label: w.name, run: () => pickWallet(w) })) : []),
    {
      key: "more", label: "Other wallets", recent: last?.type === "all",
      // The other wallets in this browser, shown by their own logos, until they're listed above
      icon: <MethodMark mark={{ kind: "more", icons: moreWallets ? [] : otherWallets.map((w) => w.icon) }} />,
      run: otherWallets.length && !moreWallets ? () => setMoreWallets(true) : onAllWallets,
    },
  ];

  const startList = view === "start" && !showEmailForm;
  const title = view === "code" ? "Check your email"
    : view === "passkey" ? "Passkey"
    : view === "wallet" && pickedWallet ? `Open ${pickedWallet.name}`
    : showEmailForm ? "Email" : "Connect";

  const panelMotion = compact
    ? { initial: reduce ? { opacity: 0 } : { y: "100%" }, animate: { y: 0, opacity: 1, transition: enter }, exit: { y: reduce ? 0 : "100%", opacity: reduce ? 0 : 1, transition: exit } }
    // Laptops: it drops from the Connect button (top right), so it grows down and in from that corner
    : { initial: reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }, animate: { opacity: 1, scale: 1, y: 0, transition: enter }, exit: { opacity: 0, scale: reduce ? 1 : 0.97, y: reduce ? 0 : -4, transition: exit } };

  // Rendered at the top of the document, so no section's stacking can ever cover the dialog.
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="cm-overlay"
          initial={{ opacity: 0 }} animate={{ opacity: 1, transition: enter }} exit={{ opacity: 0, transition: exit }}
          onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} className="cm-panel" {...panelMotion}>
            {compact && <span className="cm-grabber" aria-hidden />}

            {/* Later steps only: back and what this step is. The list itself needs no heading; Esc or a press outside closes. */}
            <div className={startList ? "cm-sr" : "cm-titlebar"}>
              {!startList && (
                <button type="button" className="cm-icon" aria-label="Back" onClick={backToList}>
                  <ArrowLeft size={20} strokeWidth={1.75} />
                </button>
              )}
              <h2 id={titleId} className="cm-title">{title}</h2>
            </div>

            {view === "start" && !showEmailForm && (
              <div className="cm-body">
                <ul className="cm-list">
                  {rows.map((r, i) => (
                    <li key={r.key}>
                      <button type="button" className="cm-way" onClick={r.run} disabled={busy} data-autofocus={i === 0 ? true : undefined}>
                        <span className="cm-way-icon">{r.icon}</span>
                        <span className="cm-way-label">{r.label}</span>
                        {r.recent && <span className="cm-recent">Last used</span>}
                      </button>
                    </li>
                  ))}
                </ul>
                {error && <p className="cm-error cm-pad" role="alert">{error}</p>}
              </div>
            )}

            {view === "start" && showEmailForm && (
              <form className="cm-body cm-email cm-pad" onSubmit={requestCode} noValidate>
                <input
                  id="cm-email"
                  data-autofocus
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  aria-label="Email"
                  placeholder="name@example.com"
                  className="cm-input"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null); }}
                  aria-invalid={!!error}
                  aria-describedby={error ? "cm-email-error" : undefined}
                />
                {error && <p id="cm-email-error" className="cm-error" role="alert">{error}</p>}
                <button type="submit" className="cm-btn cm-btn-primary" disabled={busy}>
                  {busy && <Loader2 size={16} className="cm-spin" aria-hidden />}
                  {busy ? "Sending" : "Send code"}
                </button>
              </form>
            )}

            {view === "code" && (
              <div className="cm-body">
                <p className="cm-sub">Sent to <span className="cm-strong">{email.trim()}</span></p>
                <label htmlFor="cm-code" className="sr-only">6-digit code</label>
                <div className="cm-code" data-busy={busy} onClick={() => codeInput.current?.focus()}>
                  <input
                    id="cm-code"
                    ref={codeInput}
                    data-autofocus
                    className="cm-code-input"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={code}
                    onChange={(e) => onCodeChange(e.target.value)}
                    disabled={busy}
                    aria-invalid={!!error}
                    aria-describedby={error ? "cm-code-error" : undefined}
                  />
                  {Array.from({ length: 6 }, (_, i) => (
                    <span key={i} className="cm-cell" data-filled={i < code.length} data-active={!busy && i === Math.min(code.length, 5)} aria-hidden>
                      {code[i] ?? ""}
                    </span>
                  ))}
                </div>
                {busy && <p className="cm-status" role="status"><Loader2 size={16} className="cm-spin" aria-hidden /> Verifying</p>}
                {error && <p id="cm-code-error" className="cm-error" role="alert">{error}</p>}
                <button type="button" className="cm-link cm-more" disabled={resendIn > 0 || busy} onClick={() => requestCode()}>
                  {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                </button>
              </div>
            )}

            {view === "passkey" && (
              <div className="cm-body">
                <p className="cm-sub">Your fingerprint, face or screen lock.</p>
                <button type="button" data-autofocus className="cm-btn cm-btn-primary" onClick={() => passkey("create")} disabled={busy}>Create a passkey</button>
                <button type="button" className="cm-btn cm-btn-secondary" onClick={() => passkey("use")} disabled={busy}>Use my passkey</button>
                {busy && <p className="cm-status" role="status"><Loader2 size={16} className="cm-spin" aria-hidden /> Waiting for your passkey</p>}
                {error && <p className="cm-error" role="alert">{error}</p>}
              </div>
            )}

            {view === "wallet" && pickedWallet && (
              <div className="cm-body">
                <div className="cm-wallet-wait">
                  {/* eslint-disable-next-line @next/next/no-img-element -- data: URI from the wallet */}
                  <img src={pickedWallet.icon} alt="" width={40} height={40} className="cm-wallet-hero" />
                  {error ? <p className="cm-error" role="alert">{error}</p> : <p className="cm-sub" role="status">Approve it there. If asked, allow {NET.label}.</p>}
                  {busy && <Loader2 size={16} className="cm-spin cm-wait-spin" aria-hidden />}
                </div>
                {error && <button type="button" data-autofocus className="cm-btn cm-btn-primary" onClick={() => pickWallet(pickedWallet)}>Try {pickedWallet.name} again</button>}
                {/* Never stuck on one wallet: back to every way in, waiting or not */}
                <button type="button" className="cm-btn cm-btn-secondary" onClick={backToList} data-autofocus={error ? undefined : true}>
                  {error ? "Choose another way" : "Cancel"}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
