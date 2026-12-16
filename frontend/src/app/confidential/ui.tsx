"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { ArrowRight, Check, ChevronsRight, Delete, Plus } from "lucide-react";

/**
 * The private page's touch pieces: profiles, a two-way switch, an amount that types itself in, a keypad, and a
 * swipe to confirm. Calm by design: motion explains what changed and then stops; nothing loops; every gesture has a
 * keyboard equivalent; reduced motion keeps the meaning and drops the movement.
 */
const SPRING = { type: "spring", stiffness: 520, damping: 38, mass: 0.8 } as const;
const SOFT = { type: "spring", stiffness: 300, damping: 30 } as const;

/* ── Profile ─────────────────────────────────────────────────────────────────── */

/** Two hues read from the wallet address, so the same person always looks the same, everywhere. */
function hues(address: string) {
  const a = address.toLowerCase().replace(/^0x/, "").padEnd(8, "0");
  const h1 = parseInt(a.slice(0, 4), 16) % 360;
  const h2 = (h1 + 28 + (parseInt(a.slice(4, 8), 16) % 70)) % 360;
  return [h1, h2] as const;
}

export type Person = { key: string; address: string; name: string };

/** A soft, glowing portrait: a blurred silhouette over the person's own colour field. */
export function Avatar({ address, size = 56, ring = true, done = false, label }: { address: string; size?: number; ring?: boolean; done?: boolean; label?: string }) {
  const [h1, h2] = hues(address);
  return (
    <span className={`c-avatar${ring ? " has-ring" : ""}`} style={{ width: size, height: size, ["--h1" as string]: h1, ["--h2" as string]: h2 }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 64 64" className="c-avatar-figure" aria-hidden focusable="false">
        <ellipse cx="32" cy="27" rx="10.5" ry="12" />
        <path d="M8 66 C10 49 20 42 32 42 C44 42 54 49 56 66 Z" />
      </svg>
      <AnimatePresence>
        {done && (
          <motion.span className="c-avatar-done" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SPRING}>
            <Check size={Math.max(10, size / 4.6)} strokeWidth={3} aria-hidden />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/**
 * People being paid, as one pill of overlapping portraits with a round "add" button. Pointing at the pill fans the
 * portraits out; choosing one lifts it. Up to five show; the rest are counted.
 */
export function PeoplePill({ people, onAdd, selected, onSelect, size = 56, done = false, max = 5 }: {
  people: Person[]; onAdd?: () => void; selected?: string | null; onSelect?: (key: string | null) => void; size?: number; done?: boolean; max?: number;
}) {
  const reduce = useReducedMotion();
  const shown = people.slice(0, max);
  const more = people.length - shown.length;
  return (
    <div className={`c-pill${onAdd ? "" : " is-compact"}`} style={{ ["--av" as string]: `${size}px` }}>
      <ul className="c-pill-people" aria-label={`${people.length} ${people.length === 1 ? "person" : "people"}`}>
        <AnimatePresence initial={false}>
          {shown.map((p, i) => (
            <motion.li key={p.key} layout={reduce ? false : "position"} style={{ zIndex: shown.length - i }}
              initial={reduce ? false : { opacity: 0, scale: 0.6, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)", y: selected === p.key ? -4 : 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(6px)" }}
              transition={{ ...SPRING, delay: done && !reduce ? 0.15 + i * 0.06 : 0 }}>
              {onSelect ? (
                <button type="button" className="c-pill-person" aria-pressed={selected === p.key} onClick={() => onSelect(selected === p.key ? null : p.key)} title={p.name || p.address}>
                  <Avatar address={p.address} size={size} done={done} label={p.name || p.address} />
                </button>
              ) : (
                <span className="c-pill-person" title={p.name || p.address}><Avatar address={p.address} size={size} done={done} label={p.name || p.address} /></span>
              )}
            </motion.li>
          ))}
          {more > 0 && (
            <motion.li key="more" layout={reduce ? false : "position"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <span className="c-pill-more" style={{ width: size, height: size }}>+{more}</span>
            </motion.li>
          )}
        </AnimatePresence>
      </ul>
      {onAdd && (
        <button type="button" className="c-pill-add" onClick={onAdd} aria-label="Add someone" style={{ width: size, height: size }}>
          <Plus size={Math.round(size * 0.36)} strokeWidth={1.75} aria-hidden />
        </button>
      )}
    </div>
  );
}

/* ── Two-way switch ──────────────────────────────────────────────────────────── */

export function Toggle<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const reduce = useReducedMotion();
  return (
    <div className="c-toggle" role="tablist" aria-label={label}>
      {options.map((o, i) => (
        <button key={o.id} type="button" role="tab" aria-selected={value === o.id} className="c-toggle-item" onClick={() => onChange(o.id)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            const next = options[(i + (e.key === "ArrowRight" ? 1 : options.length - 1)) % options.length];
            onChange(next.id);
            (e.currentTarget.parentElement?.children[options.indexOf(next)] as HTMLElement | undefined)?.focus();
          }}
          tabIndex={value === o.id ? 0 : -1}>
          {value === o.id && <motion.span layoutId="c-toggle-thumb" className="c-toggle-thumb" transition={reduce ? { duration: 0 } : SPRING} aria-hidden />}
          <span className="c-toggle-label">{o.label}<sup>{String(i + 1).padStart(2, "0")}</sup></span>
        </button>
      ))}
    </div>
  );
}

/* ── Amount ──────────────────────────────────────────────────────────────────── */

/** The amount, large. Each new digit settles in from a soft blur, the way a number comes into focus. */
export function AmountView({ value, sub, note }: { value: string; sub?: ReactNode; note?: ReactNode }) {
  const reduce = useReducedMotion();
  const chars = (value || "0").split("");
  const size = chars.length > 9 ? 44 : chars.length > 6 ? 56 : 72;
  return (
    <div className="c-amount" aria-live="polite" aria-label={`$${value || "0"}`}>
      <div className="c-amount-figure" style={{ fontSize: size }} aria-hidden>
        <span className="c-amount-cur">$</span>
        <AnimatePresence initial={false} mode="popLayout">
          {chars.map((c, i) => (
            <motion.span key={`${i}-${c}`} layout={reduce ? false : "position"} className={!value ? "is-empty" : undefined}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, filter: "blur(10px)", scale: 0.9 }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)", scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10, filter: "blur(8px)" }}
              transition={reduce ? { duration: 0.12 } : SOFT}>
              {c}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      {sub && <div className="c-amount-sub">{sub}</div>}
      {note && <div className="c-amount-note">{note}</div>}
    </div>
  );
}

/** Applies one key to an amount string: digits, one decimal point, two decimals, at most `max` dollars. */
export function applyKey(v: string, key: string, max = 1_000_000) {
  if (key === "back") return v.slice(0, -1);
  if (key === ".") return v.includes(".") ? v : (v || "0") + ".";
  if (!/^\d$/.test(key)) return v;
  if (v === "0") v = "";
  if (/\.\d{2}$/.test(v)) return v;
  const next = v + key;
  return Number(next) > max ? v : next;
}

/** A calm number pad. Physical keys work too (digits, point, Backspace), unless a text field has focus. */
export function Keypad({ value, onChange, max }: { value: string; onChange: (v: string) => void; max?: number }) {
  const [pressed, setPressed] = useState<string | null>(null);
  const valueRef = useRef(value);
  useEffect(() => { valueRef.current = value; }, [value]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key === "Backspace" ? "back" : e.key === "," ? "." : e.key;
      if (k !== "back" && k !== "." && !/^\d$/.test(k)) return;
      e.preventDefault();
      onChange(applyKey(valueRef.current, k, max));
      setPressed(k);
      window.setTimeout(() => setPressed((p) => (p === k ? null : p)), 140);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onChange, max]);
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];
  return (
    <div className="c-keypad" role="group" aria-label="Amount keypad">
      {keys.map((k) => (
        <button key={k} type="button" className={`c-key${pressed === k ? " is-pressed" : ""}`} aria-label={k === "back" ? "Delete" : k === "." ? "Decimal point" : k}
          onPointerDown={() => setPressed(k)} onPointerUp={() => setPressed(null)} onPointerLeave={() => setPressed((p) => (p === k ? null : p))}
          onClick={() => onChange(applyKey(value, k, max))}>
          {k === "back" ? <Delete size={20} strokeWidth={1.75} aria-hidden /> : k}
        </button>
      ))}
    </div>
  );
}

/* ── Swipe to confirm ────────────────────────────────────────────────────────── */

/**
 * Money moves only on a deliberate gesture: drag the handle to the end. A tap nudges it and shows the way instead of
 * paying. Keyboard: focus the handle and press Enter. While it works, the track shows progress and stays put.
 */
export function SwipeToConfirm({ label, busyLabel, busy, disabled, onConfirm }: { label: string; busyLabel?: string | null; busy?: boolean; disabled?: boolean; onConfirm: () => void }) {
  const reduce = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState(0);
  const x = useMotionValue(0);
  const fill = useTransform(x, (v) => v + 52);
  const textOpacity = useTransform(x, [0, Math.max(1, max * 0.55)], [1, 0]);
  const dragged = useRef(false);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => setMax(Math.max(0, el.clientWidth - 52 - 8));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Back to the start once the work is over (success moves on to another screen; failure lets them try again)
  useEffect(() => { if (!busy) animate(x, 0, reduce ? { duration: 0 } : SOFT); }, [busy, x, reduce]);

  const confirm = () => {
    if (disabled || busy) return;
    animate(x, max, reduce ? { duration: 0 } : { ...SOFT, stiffness: 420 });
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(12);
    onConfirm();
  };

  return (
    <div ref={track} className={`c-swipe${busy ? " is-busy" : ""}${disabled ? " is-disabled" : ""}`}>
      <motion.span className="c-swipe-fill" style={{ width: fill }} aria-hidden />
      <motion.span className="c-swipe-label" style={{ opacity: busy ? 1 : textOpacity }} aria-hidden>
        {busy ? <><span className="m-spin" /> {busyLabel ?? "Working"}…</> : <>{label} <ChevronsRight size={15} aria-hidden /></>}
      </motion.span>
      <motion.button type="button" className="c-swipe-knob" style={{ x }} disabled={disabled || busy}
        drag={disabled || busy ? false : "x"} dragConstraints={{ left: 0, right: max }} dragElastic={0.04} dragMomentum={false}
        onDragStart={() => { dragged.current = true; }}
        onDragEnd={() => {
          if (x.get() > max * 0.82) confirm();
          else animate(x, 0, reduce ? { duration: 0 } : SPRING);
          window.setTimeout(() => { dragged.current = false; }, 0);
        }}
        onClick={(e) => {
          if (dragged.current) return;
          // A click (not a key press) shows the gesture instead of paying
          if (e.detail > 0) { if (!reduce) animate(x, [0, 26, 0], { duration: 0.5, ease: "easeInOut" }); return; }
          confirm();
        }}
        aria-label={`${label}. Press Enter to confirm.`}>
        {busy ? <span className="m-spin" aria-hidden /> : <ArrowRight size={20} strokeWidth={2} aria-hidden />}
      </motion.button>
    </div>
  );
}
