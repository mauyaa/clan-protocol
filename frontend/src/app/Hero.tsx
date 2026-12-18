"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Kinetic from "./Kinetic";
import { SIDES, WAYS, type Side } from "./roles";
import StartArt, { GROUND } from "./StartArt";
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
export function saveSide(s: Side) {
  try { localStorage.setItem(SIDE_KEY, s); } catch {}
  window.dispatchEvent(new Event("weep:side"));
}

/** The side chosen here or on /product: one choice, remembered on this device. */
export function useSide() {
  return useSyncExternalStore(onSideChange, readSide, () => "individual" as Side);
}

function Ways() {
  const reduce = useReducedMotion();
  const side = useSide();
  return (
    <div className="ways">
      <h1 className="ways-title"><Kinetic text="What would you like to do?" /></h1>
      <div className="ways-switch rise" style={{ ["--d" as string]: "80ms" }}>
        <Toggle label="Who it's for" value={side} onChange={saveSide} options={SIDES} />
      </div>
      <div className="ways-stage rise" style={{ ["--d" as string]: "140ms" }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.ul key={side} className="ways-grid"
            initial={{ opacity: 0, y: reduce ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -8 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: EASE }}>
            {WAYS[side].map((w) => (
              <li key={w.href + w.title}>
                <Link href={w.href} className="wt" style={{ ["--tint" as string]: GROUND[w.art] }}>
                  <span className="wt-art"><StartArt art={w.art} id={`wt-${side}-${w.art}`} /></span>
                  <span className="wt-body">
                    <span className="wt-head">
                      <span className="wt-title">{w.title}</span>
                      {w.preview && <span className="wt-tag">Preview</span>}
                      <ArrowRight className="wt-go" size={16} aria-hidden />
                    </span>
                    <span className="wt-line">{w.line}</span>
                  </span>
                </Link>
              </li>
            ))}
          </motion.ul>
        </AnimatePresence>
      </div>
    </div>
  );
}
