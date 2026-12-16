"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Avatar } from "./confidential/ui";
import { assignProfiles } from "./profiles";

/**
 * What clan does, one thing at a time, at the top of the money document. Each card shows the thing itself in miniature,
 * not a description of it, and moves on after a few seconds. Segments along the top show where you are and how long
 * is left; tap one to jump. Pointing at it, focusing it or holding a finger on it pauses; swipe or use the arrow keys to
 * move. Reduced motion keeps the same cards and drops the movement.
 */
const SECONDS = 3.2;
const AMA = "0x3Eeb3Cf83ba9088C828FB82940ac5E0003363962";
const KAI = "0xEe049e92592C4dE41568776DaD6884b6042F4A94";
const SAM = "0xDa361E3aDa8DE22233704a04401bDb80eCa9d223";
const FACES = assignProfiles([AMA, KAI, SAM]);
const face = (a: string) => FACES.get(a.toLowerCase());

type Slide = { id: string; title: string; line: string; href: string; cta: string; art: React.ReactNode };

function Faces({ size = 40 }: { size?: number }) {
  return (
    <span className="sc-faces">
      {[AMA, KAI, SAM].map((a, i) => (
        <motion.span key={a} initial={{ opacity: 0, scale: 0.7, filter: "blur(4px)" }} animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} transition={{ delay: 0.15 + i * 0.08, type: "spring", stiffness: 420, damping: 30 }}>
          <Avatar address={a} profile={face(a)} size={size} />
        </motion.span>
      ))}
    </span>
  );
}

const rise = (d: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.35, ease: [0.2, 0.8, 0.2, 1] as const } });

const SLIDES: Slide[] = [
  {
    id: "send", title: "Pay several people at once", line: "Say who gets what in plain words. clan works out every cent.", href: "/send", cta: "Send",
    art: (
      <div className="sc-art">
        <motion.span className="sc-chip" {...rise(0.05)}>&ldquo;$60 to Sam, Ama and Kai&rdquo;</motion.span>
        <Faces />
        <motion.span className="sc-figure" {...rise(0.4)}>$20.00 <small>each</small></motion.span>
      </div>
    ),
  },
  {
    id: "private", title: "Private pay", line: "Amounts are encrypted before they leave your browser. Only each person sees theirs.", href: "/confidential", cta: "Pay privately",
    art: (
      <div className="sc-art">
        <Faces />
        <span className="sc-cipher">
          <motion.span initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 1.1, duration: 0.3 }}>$120.00</motion.span>
          <motion.span initial={{ opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ delay: 1.1, duration: 0.4 }}>••••••</motion.span>
        </span>
        <motion.span className="sc-tag" {...rise(1.4)}>Encrypted with Zama · BNB Chain</motion.span>
      </div>
    ),
  },
  {
    id: "tip", title: "Tip the whole team", line: "Scan a code, choose an amount, and see exactly who it reaches.", href: "/tip", cta: "Tip",
    art: (
      <div className="sc-art">
        <motion.span className="sc-figure" {...rise(0.05)}>$10.00</motion.span>
        <Faces size={36} />
        <motion.span className="sc-chip" {...rise(0.45)}>Shared 3 ways</motion.span>
      </div>
    ),
  },
  {
    id: "merchant", title: "Tip rules, set once", line: "Businesses decide how tips are shared. The team is paid automatically.", href: "/merchant", cta: "Merchant Portal",
    art: (
      <div className="sc-art">
        <div className="sc-split" aria-hidden>
          <motion.span className="sc-split-a" initial={{ width: "0%" }} animate={{ width: "70%" }} transition={{ delay: 0.1, type: "spring", stiffness: 120, damping: 20 }} />
          <motion.span className="sc-split-b" initial={{ width: "0%" }} animate={{ width: "30%" }} transition={{ delay: 0.35, type: "spring", stiffness: 120, damping: 20 }} />
        </div>
        <motion.span className="sc-chip" {...rise(0.6)}>70% floor · 30% kitchen</motion.span>
      </div>
    ),
  },
  {
    id: "names", title: "Pay a name, not a code", line: "ENS names like ama.eth are looked up live, so money reaches the right wallet.", href: "/send", cta: "Send",
    art: (
      <div className="sc-art">
        <motion.span className="sc-name" {...rise(0.05)}><Avatar address={AMA} profile={face(AMA)} size={32} ring={false} /> ama.eth</motion.span>
        <motion.span className="sc-arrow" {...rise(0.35)}>↓</motion.span>
        <motion.code className="sc-addr" {...rise(0.55)}>0x3Eeb…3962</motion.code>
      </div>
    ),
  },
  {
    id: "fund", title: "Pay with what you hold", line: "Short on dollars? clan swaps exactly the shortfall through Uniswap first.", href: "/send", cta: "Send",
    art: (
      <div className="sc-art">
        <motion.span className="sc-chip" {...rise(0.05)}>0.012 ETH</motion.span>
        <motion.span className="sc-arrow" {...rise(0.3)}>↓</motion.span>
        <motion.span className="sc-figure" {...rise(0.5)}>$40.00 <small>exactly</small></motion.span>
      </div>
    ),
  },
  {
    id: "money", title: "Everything you've received", line: "How much, from whom and when, the moment it lands.", href: "/money", cta: "My money",
    art: (
      <div className="sc-art sc-list">
        {[{ a: KAI, v: "+$20.00", t: "just now" }, { a: SAM, v: "+$35.00", t: "2 min ago" }].map((r, i) => (
          <motion.span key={r.a} className="sc-row" {...rise(0.1 + i * 0.15)}>
            <Avatar address={r.a} profile={face(r.a)} size={28} ring={false} /><b>{r.v}</b><small>{r.t}</small>
          </motion.span>
        ))}
      </div>
    ),
  },
];

export default function Showcase() {
  const reduce = useReducedMotion();
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycle, setCycle] = useState(0); // restarts the progress bar when a slide is chosen by hand
  const touchX = useRef<number | null>(null);
  const go = useCallback((n: number) => { setAt((n + SLIDES.length) % SLIDES.length); setCycle((c) => c + 1); }, []);

  useEffect(() => {
    if (paused) return;
    const t = window.setTimeout(() => go(at + 1), SECONDS * 1000);
    return () => window.clearTimeout(t);
  }, [at, paused, cycle, go]);

  const s = SLIDES[at];
  return (
    <section
      className="sc" aria-roledescription="carousel" aria-label="What clan does" tabIndex={0}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(at + 1); if (e.key === "ArrowLeft") go(at - 1); }}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={(e) => {
        const dx = touchX.current === null ? 0 : e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(at + (dx < 0 ? 1 : -1));
        touchX.current = null; setPaused(false);
      }}
    >
      <div className="sc-bars" role="tablist" aria-label="Choose">
        {SLIDES.map((x, i) => (
          <button key={x.id} type="button" role="tab" aria-selected={i === at} aria-label={x.title} className="sc-bar" onClick={() => go(i)} tabIndex={-1}>
            <span className="sc-bar-fill"
              style={i < at ? { transform: "scaleX(1)" } : i > at ? { transform: "scaleX(0)" } : undefined}
              key={i === at ? `run-${cycle}-${at}` : x.id}
              data-run={i === at ? (paused ? "paused" : "running") : undefined} />
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={s.id} className="sc-slide" aria-live={paused ? "polite" : "off"}
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24, filter: "blur(4px)" }}
          animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24, filter: "blur(4px)" }}
          transition={{ duration: reduce ? 0.15 : 0.32, ease: [0.2, 0.8, 0.2, 1] }}>
          <div className="sc-stage">{s.art}</div>
          <div className="sc-copy">
            <span className="sc-count">{String(at + 1).padStart(2, "0")}<span>/{String(SLIDES.length).padStart(2, "0")}</span></span>
            <h2 className="sc-title">{s.title}</h2>
            <p className="sc-line">{s.line}</p>
            <Link href={s.href} className="sc-cta">{s.cta} <ArrowRight size={14} aria-hidden /></Link>
          </div>
        </motion.div>
      </AnimatePresence>
      <style>{`.sc-bar-fill[data-run] { animation: sc-fill ${SECONDS}s linear forwards; }`}</style>
    </section>
  );
}
