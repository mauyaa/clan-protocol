"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronRight, HandHeart, Lock, Users, Wallet } from "lucide-react";
import Kinetic from "./Kinetic";
import { SIDES, WAYS, type Side, type WayIcon } from "./roles";
import { Avatar, Toggle } from "./confidential/ui";
import { assignProfiles } from "./profiles";
import "./confidential/confidential.css";

const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * The landing's two scenes on one stage, so moving between them never reloads or flashes:
 *   "/"      — one line, one sentence, one action, and the clan: a group paid at once, then sealed.
 *   "/start" — one card with every way in, for individuals or for a business.
 * The URL follows with history.pushState, so Back returns to the first scene and a refresh keeps the choice.
 */
export default function Hero() {
  const choosing = usePathname() === "/start";
  const reduce = useReducedMotion();
  const start = () => window.history.pushState(null, "", "/start");
  const scene = { initial: { opacity: 0, y: reduce ? 0 : 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: reduce ? 0 : -12 }, transition: { duration: reduce ? 0 : 0.32, ease: EASE } };
  return (
    <AnimatePresence mode="wait" initial={false}>
      {choosing ? (
        <motion.div key="start" className="page hero-stage" {...scene}><Chooser /></motion.div>
      ) : (
        <motion.div key="intro" className="page hero-stage" {...scene}><Intro onStart={start} /></motion.div>
      )}
    </AnimatePresence>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <div className="hero-copy">
      <h1 className="hero-title"><Kinetic text="Your people, paid." accent="paid." /></h1>
      <p className="hero-sub rise" style={{ ["--d" as string]: "260ms" }}>
        One payment reaches everyone, to the exact cent. Private when it matters.
      </p>
      <div className="hero-actions rise" style={{ ["--d" as string]: "380ms" }}>
        <button type="button" className="btn-connect hero-cta" onClick={onStart}>Get started</button>
        <Link href="/confidential" className="hero-quiet"><Lock size={13} strokeWidth={2.2} aria-hidden />Pay privately</Link>
      </div>
      <Clan />
    </div>
  );
}

/* ── The clan: five people paid in one go, then each share sealed ───────────────── */

const PEOPLE = ["0x5a1c0e2b", "0x9f3d71aa", "0x27b4c8e1", "0xc61e09d4", "0x83fa52b7"];
const SHARES = ["30", "25", "25", "22", "18"]; // adds up to the $120 the caption names
type Beat = "gather" | "paid" | "sealed";

/**
 * Decorative and calm: it plays once (people gather, each share lands and is ticked, then the amounts seal), and
 * rests. Pointing at it lifts the seal for as long as you look. Reduced motion shows the resting state at once.
 */
function Clan() {
  const reduce = useReducedMotion();
  const [beat, setBeat] = useState<Beat>("gather");
  const [peek, setPeek] = useState(false);
  useEffect(() => {
    if (reduce) { const t = setTimeout(() => setBeat("sealed"), 0); return () => clearTimeout(t); }
    const a = setTimeout(() => setBeat("paid"), 1500);
    const b = setTimeout(() => setBeat("sealed"), 4300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [reduce]);
  const faces = assignProfiles(PEOPLE);
  const shown = beat !== "gather";
  const sealed = beat === "sealed" && !peek;
  return (
    <div className="clan rise" style={{ ["--d" as string]: "560ms" }} aria-hidden onPointerEnter={() => setPeek(true)} onPointerLeave={() => setPeek(false)}>
      <div className="c-pill is-compact clan-pill" style={{ ["--av" as string]: "var(--clan-av)" }}>
        <ul className="c-pill-people">
          {PEOPLE.map((a, i) => (
            <li key={a} style={{ zIndex: i + 1 }}>
              <AnimatePresence>
                {shown && (
                  <motion.span className={`clan-share${sealed ? " is-sealed" : ""}`}
                    initial={reduce ? false : { opacity: 0, y: 8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.4, delay: reduce || beat === "sealed" ? 0 : i * 0.09, ease: EASE }}>
                    <span className="clan-share-value">${SHARES[i]}</span>
                    <span className="clan-share-dots">•••</span>
                  </motion.span>
                )}
              </AnimatePresence>
              <motion.span className="clan-face" initial={reduce ? false : { opacity: 0, y: 10, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.6, delay: reduce ? 0 : 0.7 + i * 0.08, ease: EASE }}>
                <Avatar address={a} profile={faces.get(a)} size={56} done={shown && !reduce ? beat === "paid" : false} />
              </motion.span>
            </li>
          ))}
        </ul>
        <AnimatePresence>
          {beat === "sealed" && (
            <motion.span className="clan-lock" initial={reduce ? false : { opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 26 }}>
              <Lock size={12} strokeWidth={2.6} />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <p className="clan-caption">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={beat === "sealed" ? "s" : "p"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25, ease: EASE }}>
            {beat === "sealed" ? "Each share, seen only by the person it's for." : "$120 to five people, in one payment."}
          </motion.span>
        </AnimatePresence>
      </p>
    </div>
  );
}

/* ── The ways in ─────────────────────────────────────────────────────────────── */

/** Which side the chooser shows: individual by default, remembered on this device once someone switches. */
const SIDE_KEY = "weep.side";
function readSide(): Side {
  try { return localStorage.getItem(SIDE_KEY) === "business" ? "business" : "individual"; } catch { return "individual"; }
}
function onSideChange(cb: () => void) {
  window.addEventListener("weep:side", cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener("weep:side", cb); window.removeEventListener("storage", cb); };
}
function saveSide(s: Side) {
  try { localStorage.setItem(SIDE_KEY, s); } catch {}
  window.dispatchEvent(new Event("weep:side"));
}

const ICONS: Record<WayIcon, typeof Lock> = { send: ArrowUpRight, money: Wallet, tip: HandHeart, private: Lock, team: Users };

function Chooser() {
  const reduce = useReducedMotion();
  const side = useSyncExternalStore(onSideChange, readSide, () => "individual" as Side);
  return (
    <div className="ways">
      <h1 className="ways-title"><Kinetic text="What would you like to do?" /></h1>
      <div className="ways-switch rise" style={{ ["--d" as string]: "200ms" }}>
        <Toggle label="Who it's for" value={side} onChange={saveSide} options={SIDES} />
      </div>
      <div className="pay-card ways-card rise" style={{ ["--d" as string]: "280ms" }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.ul key={side} className="ways-list"
            initial={{ opacity: 0, y: reduce ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -6 }}
            transition={{ duration: reduce ? 0 : 0.2, ease: EASE }}>
            {WAYS[side].map((w) => {
              const Icon = ICONS[w.icon];
              return (
                <li key={w.href + w.title}>
                  <Link href={w.href} className="way">
                    <span className={`way-icon${w.icon === "private" ? " is-private" : ""}`} aria-hidden><Icon size={18} strokeWidth={1.8} /></span>
                    <span className="way-text">
                      <span className="way-title">{w.title}</span>
                      <span className="way-line">{w.line}</span>
                    </span>
                    <ChevronRight className="way-chevron" size={18} aria-hidden />
                  </Link>
                </li>
              );
            })}
          </motion.ul>
        </AnimatePresence>
      </div>
    </div>
  );
}
