"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import Kinetic from "./Kinetic";
import { Avatar } from "./confidential/ui";
import { assignProfiles } from "./profiles";
import "./confidential/confidential.css";

const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * The landing, on one screen: what clan does in a line, and the proof beside it. A payment written in plain words
 * becomes exact shares: clan reads the words, the page does the arithmetic (to the cent, always adding up), and
 * nothing moves until you approve. The example is the real Send screen's job, so pressing it opens Send.
 */
export default function Landing() {
  return (
    <div className="page land">
      <div className="land-copy">
        <h1 className="land-title"><span className="land-line"><Kinetic text="Gratitude, onchain." /></span></h1>
        <p className="land-say rise" style={{ ["--d" as string]: "360ms" }}>
          <span>Say who gets what.</span> <span className="land-say-2">clan pays them all.</span>
        </p>
        <p className="land-sub rise" style={{ ["--d" as string]: "520ms" }}>
          Every amount can stay private, seen only by the person it&apos;s for.
        </p>
        <Link href="/start" className="btn-connect land-cta rise" style={{ ["--d" as string]: "640ms" }}>Get started</Link>
      </div>
      <Example />
    </div>
  );
}

/* ── The example: words in, exact shares out ─────────────────────────────────── */

const SAID = "$120 for dinner. Ama gets $40, split the rest between Kai, Sam and Lee.";
const ROWS = [
  { name: "Ama", reach: "ama.eth", how: "Fixed", cents: 4000, address: "0x4a6d000000000000000000000000000000000001" },
  { name: "Kai", reach: "0x7A3f…91C2", how: "Equal share", cents: 2667, address: "0x4b1e000000000000000000000000000000000002" },
  { name: "Sam", reach: "sam@fern.studio", how: "Equal share", cents: 2667, address: "0x4c5a000000000000000000000000000000000003" },
  { name: "Lee", reach: "lee.eth", how: "Equal share", cents: 2666, address: "0x4d1e000000000000000000000000000000000004" },
]; // $80 left after Ama, in three: 26.67 + 26.67 + 26.66, so it adds up to $120.00 exactly
const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
type Beat = "typing" | "reading" | "ready";

function Example() {
  const reduce = useReducedMotion();
  const [typed, setTyped] = useState(0);
  const [beat, setBeat] = useState<Beat>("typing");
  useEffect(() => {
    if (reduce) {
      const t = setTimeout(() => { setTyped(SAID.length); setBeat("ready"); }, 0);
      return () => clearTimeout(t);
    }
    let n = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const tick = () => {
      n += 1; setTyped(n);
      if (n < SAID.length) timers.push(setTimeout(tick, SAID[n - 1] === " " ? 34 : 22));
      else { setBeat("reading"); timers.push(setTimeout(() => setBeat("ready"), 900)); }
    };
    timers.push(setTimeout(tick, 1100));
    return () => timers.forEach(clearTimeout);
  }, [reduce]);
  const faces = assignProfiles(ROWS.map((r) => r.address));
  const total = ROWS.reduce((s, r) => s + r.cents, 0);
  return (
    <Link href="/send" className="land-demo-link rise" style={{ ["--d" as string]: "420ms" }}
      aria-label={`Example: “${SAID}” becomes Ama $40.00, Kai $26.67, Sam $26.67 and Lee $26.66, which adds up to $120.00. Open Send to write your own.`}>
      <div className="pay-card land-demo" aria-hidden>
        <div className="land-demo-head">
          <span>New payment</span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={beat} className={`land-demo-state is-${beat}`} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} transition={{ duration: 0.2, ease: EASE }}>
              {beat === "typing" ? "In your words" : beat === "reading" ? "Reading" : "Ready to check"}
            </motion.span>
          </AnimatePresence>
        </div>
        <p className="land-said">
          <span className="land-said-ghost">{SAID}</span>
          <span className="land-said-live">{SAID.slice(0, typed)}{beat === "typing" && <span className="land-caret" />}</span>
        </p>
        <ul className="land-rows">
          {ROWS.map((r, i) => (
            <motion.li key={r.name} className="land-row"
              initial={false}
              animate={beat === "ready" ? { opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 0, y: 8, filter: "blur(4px)" }}
              transition={{ duration: reduce ? 0 : 0.42, delay: reduce || beat !== "ready" ? 0 : i * 0.08, ease: EASE }}>
              <Avatar address={r.address} profile={faces.get(r.address)} size={32} ring={false} />
              <span className="land-row-who">
                <span className="land-row-name">{r.name}</span>
                <span className="land-row-reach">{r.reach}</span>
              </span>
              <span className="land-row-amount">
                <b>{usd(r.cents)}</b>
                <span>{r.how}</span>
              </span>
            </motion.li>
          ))}
        </ul>
        <motion.div className="land-demo-foot" initial={false} animate={{ opacity: beat === "ready" ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 0.45, ease: EASE }}>
          <span className="land-adds"><Check size={14} strokeWidth={2.6} />Adds up to {usd(total)}</span>
          <span className="land-try">Try yours<ArrowRight size={14} strokeWidth={2.2} /></span>
        </motion.div>
      </div>
    </Link>
  );
}
