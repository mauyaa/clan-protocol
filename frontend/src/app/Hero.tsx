"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronRight, HandHeart, Lock, Users, Wallet } from "lucide-react";
import Kinetic from "./Kinetic";
import { SIDES, WAYS, type Side, type WayIcon } from "./roles";
import { Toggle } from "./confidential/ui";
import "./confidential/confidential.css";

const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * "/start": every way into clan on one card, for individuals or for a business. The landing ("/", Landing.tsx)
 * explains what clan does; this is where you pick what to do first.
 */
export default function Chooser() {
  return <div className="page hero-stage"><Ways /></div>;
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

function Ways() {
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
