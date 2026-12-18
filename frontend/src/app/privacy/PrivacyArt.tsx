/* ── Privacy, drawn ──────────────────────────────────────────────────────────────────────
   A giant padlock, seen at an angle, keeps the coins around it; a small person holds it and looks up.
   The lock and coins: bold outlines, solid forms with a side that runs from black into colour.
   The person: flat colour, no outlines, small against what they hold.

   Every solid is built from a flat shape: its outline is sampled to points, laid into the picture by a slant
   (an affine map), and stacked a pixel at a time along one direction, so the side comes out exact; the back copy
   carries the outline, two lines close the silhouette where the outline runs parallel to that direction, and the
   face goes on top. All numbers are rounded, so the server and the browser draw the same picture. */

export const INK = "#141418";
/** The privacy colour: the same soft lilac as Pay privately on /start */
const GROUND = "#e7e0ff";

export type P = [number, number];
export type Slant = { x: number; y: number; a: number; b: number; c: number; d: number };

export const q = (v: number) => Math.round(v * 100) / 100;
export const lay = (s: Slant, [x, y]: P): P => [q(s.x + s.a * x + s.c * y), q(s.y + s.b * x + s.d * y)];
export const path = (pts: P[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join(" L")} Z`;

/** A rounded rectangle's outline as points. */
export function roundRect(x0: number, y0: number, x1: number, y1: number, r: number, n = 10): P[] {
  const out: P[] = [];
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= n; i++) {
      const t = ((from + (90 * i) / n) * Math.PI) / 180;
      out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
    }
  };
  corner(x1 - r, y0 + r, -90); corner(x1 - r, y1 - r, 0); corner(x0 + r, y1 - r, 90); corner(x0 + r, y0 + r, 180);
  return out;
}

/** A circle's outline as points. */
export const circle = (cx: number, cy: number, r: number, n = 48): P[] =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n)] as P);

/** The shackle: a thick arch, as one outline (outside up and over, inside back). */
export function arch(cx: number, top: number, outer: number, inner: number, foot: number, n = 24): P[] {
  const out: P[] = [];
  for (let i = 0; i <= n; i++) { const t = Math.PI + (Math.PI * i) / n; out.push([cx + outer * Math.cos(t), top + outer * Math.sin(t)]); }
  out.push([cx + outer, foot], [cx + inner, foot]);
  for (let i = 0; i <= n; i++) { const t = -(Math.PI * i) / n; out.push([cx + inner * Math.cos(t), top + inner * Math.sin(t)]); }
  out.push([cx - inner, foot], [cx - outer, foot]);
  return out;
}

/** The two silhouette lines of a shape stacked along `dir`: from its outline's extremes across that direction. */
function edges(pts: P[], dir: P): [P, P] {
  const len = Math.hypot(dir[0], dir[1]);
  const n: P = [-dir[1] / len, dir[0] / len];
  let lo = pts[0], hi = pts[0];
  for (const p of pts) {
    const v = p[0] * n[0] + p[1] * n[1];
    if (v < lo[0] * n[0] + lo[1] * n[1]) lo = p;
    if (v > hi[0] * n[0] + hi[1] * n[1]) hi = p;
  }
  return [lo, hi];
}

/** A closed subpath, wound the same way (positive area) as every other, so overlapping pieces fill as one with no holes. */
function wound(pts: P[]) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1; }
  return path(a < 0 ? [...pts].reverse() : pts);
}

/**
 * A flat shape given depth along `dir`. The side is the exact area the shape sweeps as it moves back: the back copy
 * plus one four-cornered strip per edge, all in a single path (a few hundred numbers, where stacking a copy per pixel
 * of depth took thousands of shapes and made pages slow to draw, Safari most of all).
 */
export function Solid({ pts, dir, depth, side, face, stroke = 2.2 }: { pts: P[]; dir: P; depth: number; side: string; face: string; stroke?: number }) {
  const d = path(pts);
  const len = Math.hypot(dir[0], dir[1]);
  const v: P = [q((dir[0] / len) * depth), q((dir[1] / len) * depth)];
  const back = pts.map(([x, y]) => [q(x + v[0]), q(y + v[1])] as P);
  const strips = pts.map((p, i) => {
    const n = pts[(i + 1) % pts.length];
    return wound([p, n, [q(n[0] + v[0]), q(n[1] + v[1])], [q(p[0] + v[0]), q(p[1] + v[1])]]);
  });
  const [e1, e2] = edges(pts, dir);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={path(back)} fill={side} stroke={INK} strokeWidth={stroke} />
      <path d={[wound(back), ...strips].join(" ")} fill={side} />
      <path d={`M${e1[0]} ${e1[1]} l${v[0]} ${v[1]} M${e2[0]} ${e2[1]} l${v[0]} ${v[1]}`} stroke={INK} strokeWidth={stroke} fill="none" />
      <path d={d} fill={face} stroke={INK} strokeWidth={stroke} />
    </g>
  );
}

/* ── The padlock ── */
const LOCK: Slant = { x: 352, y: 206, a: 0.9, b: -0.3, c: 0.2, d: 0.96 };
const LOCK_DIR: P = [1, 0.42];
const body = roundRect(-100, -62, 100, 98, 26).map((p) => lay(LOCK, p));
const bodyInset = roundRect(-84, -46, 84, 82, 16).map((p) => lay(LOCK, p));
const shackle = arch(0, -66, 72, 44, -40).map((p) => lay(LOCK, p));
const keyCircle = circle(0, 6, 16).map((p) => lay(LOCK, p));
const keyStem = ([[-8, 14], [8, 14], [13, 50], [-13, 50]] as P[]).map((p) => lay(LOCK, p));

/* ── The coins: where, how big, how tilted (turn, then flattened), and their colours ── */
export type CoinSpec = { x: number; y: number; r: number; turn: number; flat: number; face: string; edge: string };
const COINS: CoinSpec[] = [
  { x: 176, y: 118, r: 30, turn: -24, flat: 0.62, face: "#4d86ff", edge: "#7c5cff" },
  { x: 474, y: 74, r: 27, turn: 12, flat: 0.56, face: "#3fd99a", edge: "#3f86ff" },
  { x: 540, y: 196, r: 29, turn: -58, flat: 0.72, face: "#9a72ff", edge: "#ff5fc8" },
  { x: 506, y: 318, r: 28, turn: 8, flat: 0.6, face: "#ffd23f", edge: "#3fd99a" },
  { x: 404, y: 352, r: 25, turn: -36, flat: 0.66, face: "#ff6fd0", edge: "#9a72ff" },
  { x: 132, y: 236, r: 26, turn: 22, flat: 0.64, face: "#ffd23f", edge: "#3fd99a" },
];

function coinSlant(c: CoinSpec): Slant {
  const t = (c.turn * Math.PI) / 180, cos = Math.cos(t), sin = Math.sin(t);
  return { x: c.x, y: c.y, a: q(cos), b: q(sin), c: q(-sin * c.flat), d: q(cos * c.flat) };
}

export function Coin({ c, id }: { c: CoinSpec; id: string }) {
  const s = coinSlant(c);
  const rim = circle(0, 0, c.r).map((p) => lay(s, p));
  const ring = circle(0, 0, c.r * 0.7).map((p) => lay(s, p));
  const xs = rim.map((p) => p[0]);
  return (
    <g>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={Math.min(...xs)} y1="0" x2={Math.max(...xs) + 4} y2="0">
          <stop offset="0" stopColor={INK} />
          <stop offset=".46" stopColor={INK} />
          <stop offset=".47" stopColor={c.edge} />
          <stop offset="1" stopColor={c.face} />
        </linearGradient>
      </defs>
      <Solid pts={rim} dir={[0, 1]} depth={Math.round(c.r * 0.38)} side={`url(#${id})`} face={c.face} />
      <path d={path(ring)} fill="none" stroke={INK} strokeWidth="1.6" />
      <text textAnchor="middle" className="pa-dollar" transform={`matrix(${s.a} ${s.b} ${s.c} ${s.d} ${s.x} ${s.y})`} y={q(c.r * 0.3)} style={{ fontSize: q(c.r * 0.86) }}>$</text>
    </g>
  );
}

/** Bounds of a set of points, for gradients laid across a shape. */
const span = (pts: P[]) => ({ x0: Math.min(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])), x1: Math.max(...pts.map((p) => p[0])), y1: Math.max(...pts.map((p) => p[1])) });

export default function PrivacyArt() {
  const bb = span(body), sb = span(shackle);
  return (
    <figure className="privacy-art" aria-label="A small person holding a giant padlock, with coins around it: what is yours stays private">
      <svg viewBox="0 0 640 400" className="privacy-art-svg" aria-hidden>
        <defs>
          {/* The lock's side: black where it turns under, into green, blue and pink up the far edge */}
          <linearGradient id="pa-side" gradientUnits="userSpaceOnUse" x1={bb.x0} y1={bb.y1} x2={bb.x1 + 30} y2={bb.y0}>
            <stop offset="0" stopColor={INK} />
            <stop offset=".34" stopColor={INK} />
            <stop offset=".35" stopColor="#3fd99a" />
            <stop offset=".62" stopColor="#3f86ff" />
            <stop offset="1" stopColor="#ff6fd0" />
          </linearGradient>
          <linearGradient id="pa-shackle-side" gradientUnits="userSpaceOnUse" x1={sb.x0} y1={sb.y1} x2={sb.x1 + 30} y2={sb.y0}>
            <stop offset="0" stopColor={INK} />
            <stop offset=".5" stopColor={INK} />
            <stop offset=".51" stopColor="#3f86ff" />
            <stop offset="1" stopColor="#3fd99a" />
          </linearGradient>
        </defs>

        <rect width={640} height={400} fill={GROUND} />


        {/* The padlock: the shackle behind, then the body, its cream rim, purple face and keyhole */}
        <Solid pts={shackle} dir={LOCK_DIR} depth={24} side="url(#pa-shackle-side)" face="#f3efe4" />
        <Solid pts={body} dir={LOCK_DIR} depth={30} side="url(#pa-side)" face="#f3efe4" />
        <path d={path(bodyInset)} fill="#7a5cff" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d={path(keyCircle)} fill={INK} />
        <path d={path(keyStem)} fill={INK} />

        {COINS.map((c, i) => <Coin key={i} c={c} id={`pa-coin-${i}`} />)}

        {/* The person: small, flat colour, holding the lock's corner and looking up at it */}
        <g>
          <path d="M226 371 Q226 366 232 366 L240 366 L241 371 Z" fill="#e4e1d8" />
          <path d="M243 372 Q243 367 249 367 L257 367 L258 372 Z" fill="#e4e1d8" />
          <path d="M226 371 L241 371 M243 372 L258 372" stroke="#6d6a5c" strokeWidth="1.2" />
          <path d="M231 330 L254 330 L256 367 L247 367 L243 342 L240 366 L231 366 Z" fill="#8f8b72" />
          <path d="M243 342 L243 336" stroke="#6d6a5c" strokeWidth="1" />
          <path d="M230 304 Q224 318 226 330" stroke="#e9a37c" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M229 304 Q229 297 237 296 L249 296 Q257 297 258 304 L256 333 L230 333 Z" fill="#59b6ff" />
          <path d="M226 302 Q228 296 236 296 L232 310 L224 308 Z" fill="#59b6ff" />
          <path d="M235 310 L241 310 L241 316 L235 316 Z" fill="none" stroke="#2f86d6" strokeWidth="1" />
          <path d="M254 299 Q262 302 268 310" stroke="#59b6ff" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M266 308 Q272 314 280 318" stroke="#e9a37c" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="282" cy="319" r="4" fill="#e9a37c" />
          <path d="M240 288 L247 288 L247 297 L240 297 Z" fill="#e9a37c" />
          <circle cx="245" cy="279" r="10.5" fill="#e9a37c" />
          <path d="M234 278 Q233 266 245 266 Q256 266 256 276 Z" fill={INK} />
          <path d="M252 270 Q262 266 266 272 Q260 274 254 276 Z" fill={INK} />
          <path d="M234 278 Q232 284 236 286 Q236 280 238 278 Z" fill="#f2c94c" />
          <circle cx="249" cy="279" r="1.2" fill={INK} />
          <circle cx="254" cy="278.4" r="1.2" fill={INK} />
          <path d="M248 284 Q252 286.5 255 283.4" stroke={INK} strokeWidth="1.1" fill="none" strokeLinecap="round" />
        </g>
      </svg>
    </figure>
  );
}
