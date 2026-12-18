"use client";

import { useEffect, useRef } from "react";

/* ── The stage: someone at work, and what their work earns ─────────────────────────────
   A flat, drawn person at a laptop, in a pale chair. Beside them a light rises from the floor, and in it the assets
   clan pays out float upward: USDC, ETH and confidential cUSDC, as thick coins turning in the light.
   Deep indigo ground, large clean shapes, fine lavender lines only for objects, light specks only on the black. */

const NAVY = "#100e25";      // the ground: deep indigo, darker than the reference
const NAVY_LOW = "#11102c";
const INK = "#18141e";
const SKIN = "#f4774b";
const MUSTARD = "#eabd3c";
const SHOE = "#a49dfd";
const LINE = "rgba(205, 199, 255, .7)";   // lavender line for objects drawn in outline

type Kind = "usdc" | "eth" | "cusdc";
type CoinSpec = { kind: Kind; x: number; r: number; delay: number; spin: number; drift: number };

/** The coins in the light. Each rises from the floor to the top in RISE seconds, starting `delay` seconds in. */
const COINS: CoinSpec[] = [
  { kind: "usdc", x: 600, r: 40, delay: 0, spin: 1, drift: 22 },
  { kind: "eth", x: 676, r: 34, delay: 2.75, spin: -1, drift: -18 },
  { kind: "cusdc", x: 540, r: 32, delay: 5.5, spin: 1, drift: 16 },
  { kind: "usdc", x: 640, r: 28, delay: 8.25, spin: -1, drift: -14 },
];
const RISE = 11;
const FLOOR = 314;

const COIN_LOOK: Record<Kind, { rim: string; face: string; edge: string; mark: string }> = {
  usdc: { rim: "#c4bfff", face: "#f8f7ff", edge: "#6e64d6", mark: "#2a2470" },
  eth: { rim: "#b9aef8", face: "#f4f1ff", edge: "#5e549e", mark: "#2a2470" },
  cusdc: { rim: "#f5a524", face: "#fff1cf", edge: "#b8740d", mark: "#3a2600" },
};

const q = (v: number) => Math.round(v * 100) / 100;

/* Shapes used twice (as a fill and a clip, or a fill and a line), in the figure's 736-unit frame */
const SWEATER = "M366 230 Q430 214 486 248 Q556 290 580 352 Q598 404 594 468 L520 470 L420 440 L356 400 L352 262 Q352 236 366 230 Z";
const CHAIR = "M262 650 L258 440 Q256 402 292 392 Q340 378 390 384 Q470 392 540 420 Q600 444 628 470 Q652 494 646 540 L636 650 Z";
const CHAIR_EDGE = "M258 600 L258 440 Q256 402 292 392 Q340 378 390 384 Q470 392 540 420 Q600 444 628 470 Q652 494 646 540 L636 650";

/** A thick coin seen at a tilt: `open` is how much of its face shows (1 = flat on, toward 0 = edge on). */
function coinPaths(r: number, open: number) {
  const ry = r * open, d = q(r * 0.26 * Math.sqrt(1 - open * open) + 3);
  const side = `M${-r} 0 L${-r} ${d} A${r} ${q(ry)} 0 0 0 ${r} ${d} L${r} 0 A${r} ${q(ry)} 0 0 1 ${-r} 0 Z`;
  const stripe = (x: number) => {
    const y = q(ry * Math.sqrt(1 - (x / r) ** 2));
    return `M${q(x)} ${y} L${q(x)} ${q(y + d)}`;
  };
  return { ry: q(ry), side, stripes: `${stripe(-r * 0.62)} ${stripe(-r * 0.5)} ${stripe(r * 0.34)}` };
}

function Coin({ spec, open, angle }: { spec: CoinSpec; open: number; angle: number }) {
  const look = COIN_LOOK[spec.kind], r = spec.r;
  const { ry, side, stripes } = coinPaths(r, open);
  return (
    <g transform={`rotate(${q(angle)})`}>
      <path d={side} fill={look.edge} />
      <path d={stripes} stroke="#fff" strokeOpacity=".85" strokeWidth="2.6" />
      <ellipse rx={r} ry={ry} fill={look.rim} />
      <ellipse rx={q(r * 0.76)} ry={q(ry * 0.76)} fill={look.face} />
      <g transform={`scale(1 ${q(open)})`} fill={look.mark}>
        {spec.kind === "usdc" && <text y={q(r * 0.3)} textAnchor="middle" className="stage-dollar" style={{ fontSize: q(r * 0.9) }}>$</text>}
        {spec.kind === "eth" && (
          <g transform={`scale(${q(r / 30)})`}>
            <path d="M0 -15 L9 0 L0 5 L-9 0 Z" />
            <path d="M0 8 L9 2.5 L0 15 L-9 2.5 Z" opacity=".7" />
          </g>
        )}
        {spec.kind === "cusdc" && (
          <g transform={`scale(${q(r / 30)})`}>
            <path d="M-6 -3 v-4.5 a6 6 0 0 1 12 0 v4.5" fill="none" stroke={look.mark} strokeWidth="3" />
            <rect x="-10" y="-3" width="20" height="15" rx="3" />
            <circle cy="4" r="2.2" fill={look.face} />
          </g>
        )}
      </g>
    </g>
  );
}

/** Where a coin is at time `s` (seconds): rising, drifting a little, turning, fading in and out at the ends. */
function coinAt(c: CoinSpec, s: number) {
  const u = (((s + c.delay) % RISE) + RISE) % RISE / RISE;
  const y = FLOOR - 14 - u * 240;
  const x = c.x + c.drift * Math.sin(u * Math.PI * 1.2);
  const open = 0.42 + 0.38 * (0.5 + 0.5 * Math.sin((s + c.delay) * 0.9 * c.spin));
  const angle = c.spin * (-28 + 22 * Math.sin((s + c.delay) * 0.55));
  const fade = Math.min(1, u / 0.12, (1 - u) / 0.32);
  return { x, y, open, angle, opacity: Math.max(0, fade) };
}

export default function Stage() {
  const coins = useRef<(SVGGElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      const s = (now - t0) / 1000 + 2.5;
      COINS.forEach((c, i) => {
        const el = coins.current[i];
        if (!el) return;
        const p = coinAt(c, s);
        el.setAttribute("transform", `translate(${q(p.x)} ${q(p.y)})`);
        el.style.opacity = String(q(p.opacity));
        const inner = el.firstElementChild as SVGGElement | null;
        if (inner) {
          const { ry, side, stripes } = coinPaths(c.r, p.open);
          inner.setAttribute("transform", `rotate(${q(p.angle)})`);
          const [sideEl, stripeEl, rim, face, mark] = Array.from(inner.children) as SVGElement[];
          sideEl.setAttribute("d", side);
          stripeEl.setAttribute("d", stripes);
          rim.setAttribute("ry", String(ry));
          face.setAttribute("ry", String(q(ry * 0.76)));
          mark.setAttribute("transform", `scale(1 ${q(p.open)})`);
        }
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="land-stage rise" style={{ ["--d" as string]: "320ms" }} aria-hidden>
      <svg viewBox="0 0 840 340" className="land-stage-svg" role="presentation">
        <defs>
          <linearGradient id="st-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={NAVY} />
            <stop offset=".6" stopColor={NAVY_LOW} />
            <stop offset="1" stopColor="#0f0f26" />
          </linearGradient>
          <linearGradient id="st-light" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#d9d4ff" stopOpacity=".85" />
            <stop offset=".35" stopColor="#a9a1f2" stopOpacity=".42" />
            <stop offset=".8" stopColor="#7d74d6" stopOpacity=".08" />
            <stop offset="1" stopColor="#7d74d6" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="st-pool" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".7" stopColor="#eae6fc" />
            <stop offset="1" stopColor="#c9c2fb" />
          </radialGradient>
          {/* Light specks on the black, as in the reference; the colours stay clean and flat */}
          <filter id="st-grain-light" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed="7" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 30 -21.8" result="raw" />
            <feComponentTransfer in="raw" result="dots"><feFuncA type="linear" slope=".4" /></feComponentTransfer>
            <feComposite in="dots" in2="SourceGraphic" operator="in" result="speck" />
            <feComposite in="speck" in2="SourceGraphic" operator="over" />
          </filter>
          <clipPath id="st-sweater"><path d={SWEATER} /></clipPath>
        </defs>

        <rect width="840" height="340" fill="url(#st-ground)" />

        {/* The light: a beam widening as it rises, from a bright disc ringed in white */}
        <path d="M512 316 L708 316 L800 0 L420 0 Z" fill="url(#st-light)" />
        <ellipse cx="610" cy="316" rx="118" ry="12" fill="url(#st-pool)" />
        <ellipse cx="610" cy="318" rx="134" ry="15" fill="none" stroke="#fdfcff" strokeWidth="2.2" strokeOpacity=".9" />

        {/* The person, the chair and the table. Drawn in a 736-unit frame facing left, then mirrored and scaled into
            place so they face the light. As in print, the chair has no colour of its own: it is the ground, drawn in
            line, and it hides what is behind it. */}
        <g transform="translate(452 -87) scale(-0.62 0.62)" strokeLinecap="round" strokeLinejoin="round">
          {/* Table and laptop, in line */}
          <g stroke={LINE} strokeWidth="2.2" fill="none">
            <path d="M112 300 L150 414 L262 414" />
            <path d="M150 414 L74 650 M184 418 Q186 496 250 512" />
          </g>

          {/* The far knee, round and black, over the back of the chair */}
          <path d="M566 356 Q604 330 642 350 Q666 370 660 420 Q652 470 604 476 L566 470 Z" fill={INK} filter="url(#st-grain-light)" />

          {/* Sweater: one long slab from the shoulders down behind the chair's arm, striped */}
          <path d={SWEATER} fill={MUSTARD} />
          <g clipPath="url(#st-sweater)" stroke="#fde7a0" strokeWidth="2.4">
            <path d="M330 268 L640 268 M330 300 L640 300 M330 346 L640 346 M330 418 L640 418" />
          </g>
          {/* The arm's edge and a fold, down the back */}
          <path d="M436 292 Q452 342 452 406 M462 344 Q470 382 466 414" stroke={INK} strokeWidth="2" fill="none" />

          {/* The chair: the ground's own colour, in line */}
          <path d={CHAIR} fill="#0e0d22" />
          <path d={CHAIR_EDGE} stroke={LINE} strokeWidth="2.2" fill="none" />
          <path d="M268 650 Q268 616 302 616 L592 616 Q624 616 626 650" stroke={LINE} strokeWidth="2.2" fill="none" />

          {/* The near leg: one long capsule from the knee to the floor, in front of the chair; the thigh runs under the arm */}
          <path d="M342.2 429.4 L258.2 613.4 A42 42 0 0 1 181.8 578.6 L265.8 394.6 A42 42 0 0 1 342.2 429.4 Z" fill={INK} filter="url(#st-grain-light)" />

          {/* Shoes, flat, toes forward, with lace holes */}
          <path d="M118 650 Q120 634 148 630 L196 623 Q214 621 222 633 L226 650 Z" fill={SHOE} />
          <path d="M208 650 Q210 633 232 629 L252 627 Q262 628 262 640 L262 650 Z" fill="#8d85f0" />
          <circle cx="188" cy="634" r="2.4" fill={NAVY} /><circle cx="200" cy="631" r="2.4" fill={NAVY} />

          {/* Forearm, and the hand resting on the keys */}
          <path d="M298 350 L372 348 L378 386 L300 390 Q288 370 298 350 Z" fill={MUSTARD} />
          <path d="M302 352 Q282 346 258 350 Q236 352 220 362 Q204 370 196 380 Q192 388 198 390 Q204 391 210 384 L216 378 Q210 390 214 396 Q220 400 226 392 L232 384 Q228 396 234 400 Q240 402 246 394 L252 386 Q262 392 280 392 L302 390 Z" fill={SKIN} />
          <path d="M258 362 Q246 370 236 374 M226 372 Q220 378 214 380" stroke="#b9531f" strokeWidth="1.8" fill="none" />

          {/* Neck, the collar of a white shirt, and the head in profile */}
          <path d="M356 222 L378 222 L382 248 L358 248 Z" fill={SKIN} />
          <path d="M350 244 Q368 252 390 240" stroke="#fbf6ea" strokeWidth="2.6" fill="none" />
          <path d="M380 176 Q352 170 342 194 Q338 202 334 210 Q330 217 336 219 L337 222 Q334 226 338 230 Q342 238 356 238 L372 238 Q392 232 396 208 Q396 184 380 176 Z" fill={SKIN} />
          {/* Hair: tight curls on top, cut flat at the back */}
          <g fill={INK}>
            <circle cx="340" cy="180" r="10" /><circle cx="351" cy="170" r="10" /><circle cx="364" cy="165" r="10" />
            <circle cx="378" cy="165" r="10" /><circle cx="390" cy="171" r="10" /><circle cx="398" cy="183" r="9.5" />
            <path d="M332 176 L406 174 Q410 210 400 228 L388 228 Q388 205 374 197 Q354 192 334 196 Z" />
          </g>
          {/* Glasses, earbud, and its wire down the shirt */}
          <g stroke="#fbf6ea" strokeWidth="2" fill="none">
            <circle cx="346" cy="205" r="9" />
            <path d="M355 203 L372 199" />
            <path d="M374 214 Q370 290 364 350" strokeOpacity=".9" />
          </g>
          <ellipse cx="375" cy="207" rx="4" ry="6" fill="#fbf6ea" />
        </g>
      </svg>
      {/* The coins move every frame, so they get their own layer over the still scene: moving them never makes the
          browser redraw the grain filters underneath (Safari draws those on the CPU). */}
      <svg viewBox="0 0 840 340" className="land-stage-svg land-stage-coins" role="presentation">
        {COINS.map((c, i) => {
          const p = coinAt(c, 2.5 + i * 0.4);
          return (
            <g key={i} ref={(el) => { coins.current[i] = el; }} transform={`translate(${q(p.x)} ${q(p.y)})`} style={{ opacity: q(p.opacity) }}>
              <Coin spec={c} open={p.open} angle={p.angle} />
            </g>
          );
        })}

      </svg>
    </div>
  );
}
