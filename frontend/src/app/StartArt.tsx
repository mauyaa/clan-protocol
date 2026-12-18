import { Coin, INK, Solid, arch, circle, lay, path, roundRect, type CoinSpec, type P, type Slant } from "./privacy/PrivacyArt";
import type { WayArt } from "./roles";

/**
 * One small drawing for each way into clan, in the privacy drawing's style (the tile draws the grid paper behind it): bold outlines, solid forms
 * whose side runs from black into colour. Each shows the thing itself: one coin becoming three, a coin dropping into a
 * wallet, a code to scan, a padlock, a tip split three ways, tips stacking up, a table code.
 */

const BLUE = "#4d86ff", GREEN = "#3fd99a", PURPLE = "#7a5cff", VIOLET = "#9a72ff", YELLOW = "#ffd23f", PINK = "#ff6fd0", ORANGE = "#ff7a3d", CREAM = "#f3efe4";

/** A side gradient across a shape: black where it turns under, then into the given colours. */
function Grad({ id, pts, colors }: { id: string; pts: P[]; colors: string[] }) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={Math.min(...xs)} y1={Math.max(...ys)} x2={Math.max(...xs) + 16} y2={Math.min(...ys)}>
      <stop offset="0" stopColor={INK} />
      <stop offset=".42" stopColor={INK} />
      {colors.map((c, i) => <stop key={i} offset={.43 + (.57 * i) / Math.max(1, colors.length - 1)} stopColor={c} />)}
    </linearGradient>
  );
}

const coin = (x: number, y: number, r: number, face: string, edge: string, turn = 0, flat = 0.6): CoinSpec => ({ x, y, r, face, edge, turn, flat });

/** A short curved arrow, drawn in ink. */
function Arrow({ d, head }: { d: string; head: [number, number, number] }) {
  const [x, y, a] = head;
  const t = (a * Math.PI) / 180, s = 7;
  const p1 = [x - s * Math.cos(t - 0.5), y - s * Math.sin(t - 0.5)], p2 = [x - s * Math.cos(t + 0.5), y - s * Math.sin(t + 0.5)];
  return (
    <g fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} strokeDasharray="1 6" />
      <path d={`M${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L${x} ${y} L${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`} />
    </g>
  );
}

/** A QR-like code laid on a face: three finder squares and a scatter of modules. */
function Code({ s, size }: { s: Slant; size: number }) {
  const u = size / 7;
  const sq = (x: number, y: number, w: number, r = 1.5) => path(roundRect(x, y, x + w, y + w, r, 3).map((p) => lay(s, p)));
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <path d={sq(x, y, u * 2.2, 2)} fill={INK} />
      <path d={sq(x + u * 0.55, y + u * 0.55, u * 1.1, 1)} fill={CREAM} />
      <path d={sq(x + u * 0.8, y + u * 0.8, u * 0.6, 0.6)} fill={INK} />
    </g>
  );
  const h = size / 2;
  const dots: P[] = [[0.2, -0.3], [0.5, 0.1], [-0.1, 0.4], [0.3, 0.55], [0.6, 0.6], [-0.5, 0.2], [0.05, -0.05], [0.55, -0.55]];
  return (
    <g>
      {finder(-h, -h)}{finder(h - u * 2.2, -h)}{finder(-h, h - u * 2.2)}
      {dots.map(([x, y], i) => <path key={i} d={sq(x * h - u * 0.35, y * h - u * 0.35, u * 0.7, 0.6)} fill={INK} />)}
    </g>
  );
}

function SendArt({ id }: { id: string }) {
  return (
    <>
      <Arrow d="M118 84 Q160 50 204 58" head={[204, 58, 8]} />
      <Arrow d="M124 108 L206 112" head={[206, 112, 2]} />
      <Arrow d="M118 134 Q160 164 204 160" head={[204, 160, -6]} />
      <Coin c={coin(82, 104, 40, BLUE, VIOLET, -14, 0.62)} id={`${id}-c0`} />
      <Coin c={coin(238, 56, 21, YELLOW, GREEN, 10, 0.6)} id={`${id}-c1`} />
      <Coin c={coin(248, 108, 21, GREEN, BLUE, -8, 0.6)} id={`${id}-c2`} />
      <Coin c={coin(238, 160, 21, PINK, VIOLET, 12, 0.6)} id={`${id}-c3`} />
    </>
  );
}

function MoneyArt({ id }: { id: string }) {
  const s: Slant = { x: 156, y: 124, a: 1, b: -0.08, c: 0.06, d: 0.92 };
  const body = roundRect(-74, -40, 74, 46, 16).map((p) => lay(s, p));
  const flap = roundRect(30, -14, 84, 16, 12).map((p) => lay(s, p));
  return (
    <>
      <defs><Grad id={`${id}-g`} pts={body} colors={[GREEN, BLUE]} /></defs>
      <Solid pts={body} dir={[0.5, 1]} depth={14} side={`url(#${id}-g)`} face={GREEN} />
      <path d={path(roundRect(-74, -22, 74, -10, 2).map((p) => lay(s, p)))} fill={INK} opacity=".14" />
      <Solid pts={flap} dir={[0.5, 1]} depth={6} side={INK} face={CREAM} />
      <path d={path(circle(56, 1, 5, 16).map((p) => lay(s, p)))} fill={INK} />
      <g stroke={INK} strokeWidth="2.2" strokeLinecap="round"><path d="M138 22 L138 34 M150 16 L150 30" /></g>
      <Coin c={coin(146, 56, 20, YELLOW, GREEN, -10, 0.55)} id={`${id}-c`} />
    </>
  );
}

function ScanArt({ id, tone = PINK, tone2 = VIOLET }: { id: string; tone?: string; tone2?: string }) {
  const s: Slant = { x: 138, y: 100, a: 0.96, b: -0.16, c: 0.1, d: 0.98 };
  const card = roundRect(-48, -68, 48, 68, 16).map((p) => lay(s, p));
  const screen = roundRect(-38, -46, 38, 46, 8).map((p) => lay(s, p));
  return (
    <>
      <defs><Grad id={`${id}-g`} pts={card} colors={[tone2, tone]} /></defs>
      <Solid pts={card} dir={[1, 0.36]} depth={14} side={`url(#${id}-g)`} face={tone} />
      <path d={path(screen)} fill={CREAM} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <Code s={s} size={56} />
      <path d={path(roundRect(-12, -60, 12, -54, 3, 3).map((p) => lay(s, p)))} fill={INK} />
      <Coin c={coin(242, 74, 22, YELLOW, GREEN, 14, 0.6)} id={`${id}-c`} />
    </>
  );
}

function PrivateArt({ id }: { id: string }) {
  const s: Slant = { x: 150, y: 112, a: 0.5, b: -0.16, c: 0.1, d: 0.5 };
  const body = roundRect(-100, -62, 100, 98, 26).map((p) => lay(s, p));
  const inset = roundRect(-84, -46, 84, 82, 16).map((p) => lay(s, p));
  const shackle = arch(0, -66, 72, 44, -40).map((p) => lay(s, p));
  const key = circle(0, 6, 16, 24).map((p) => lay(s, p));
  const stem = ([[-8, 14], [8, 14], [13, 50], [-13, 50]] as P[]).map((p) => lay(s, p));
  return (
    <>
      <defs>
        <Grad id={`${id}-g`} pts={body} colors={[GREEN, BLUE, PINK]} />
        <Grad id={`${id}-h`} pts={shackle} colors={[BLUE, GREEN]} />
      </defs>
      <Solid pts={shackle} dir={[1, 0.42]} depth={13} side={`url(#${id}-h)`} face={CREAM} />
      <Solid pts={body} dir={[1, 0.42]} depth={16} side={`url(#${id}-g)`} face={CREAM} />
      <path d={path(inset)} fill={PURPLE} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d={path(key)} fill={INK} />
      <path d={path(stem)} fill={INK} />
      <Coin c={coin(244, 66, 20, VIOLET, PINK, -30, 0.7)} id={`${id}-c0`} />
      <Coin c={coin(238, 150, 18, YELLOW, GREEN, 12, 0.6)} id={`${id}-c1`} />
    </>
  );
}

function TeamArt({ id }: { id: string }) {
  // A tip split three ways, 60 / 30 / 10, on a flattened disc
  const s: Slant = { x: 150, y: 96, a: 1, b: 0, c: 0, d: 0.56 };
  const r = 78;
  const rim = circle(0, 0, r, 64).map((p) => lay(s, p));
  const wedge = (a0: number, a1: number) => {
    const pts: P[] = [[0, 0]];
    for (let i = 0; i <= 24; i++) { const t = ((a0 + ((a1 - a0) * i) / 24) * Math.PI) / 180; pts.push([r * Math.cos(t), r * Math.sin(t)]); }
    return path(pts.map((p) => lay(s, p)));
  };
  return (
    <>
      <defs><Grad id={`${id}-g`} pts={rim} colors={[ORANGE, PINK]} /></defs>
      <Solid pts={rim} dir={[0, 1]} depth={20} side={`url(#${id}-g)`} face={CREAM} />
      <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
        <path d={wedge(-90, 126)} fill={GREEN} />
        <path d={wedge(126, 234)} fill={BLUE} />
        <path d={wedge(234, 270)} fill={YELLOW} />
      </g>
      <path d={path(circle(0, 0, 14, 24).map((p) => lay(s, p)))} fill={CREAM} stroke={INK} strokeWidth="2.2" />
    </>
  );
}

function TipsArt({ id }: { id: string }) {
  return (
    <>
      <Coin c={coin(150, 154, 40, BLUE, VIOLET, 0, 0.46)} id={`${id}-c0`} />
      <Coin c={coin(150, 137, 40, GREEN, BLUE, 0, 0.46)} id={`${id}-c1`} />
      <Coin c={coin(150, 120, 40, YELLOW, GREEN, 0, 0.46)} id={`${id}-c2`} />
      <g stroke={INK} strokeWidth="2.2" strokeLinecap="round"><path d="M228 26 L228 40 M240 20 L240 36" /></g>
      <Coin c={coin(236, 64, 20, PINK, VIOLET, -16, 0.62)} id={`${id}-c3`} />
    </>
  );
}

function TableArt({ id }: { id: string }) {
  // A table tent with the venue's code on it
  const s: Slant = { x: 146, y: 98, a: 0.94, b: -0.12, c: 0.2, d: 0.9 };
  const card = roundRect(-56, -60, 56, 62, 12).map((p) => lay(s, p));
  const panel = roundRect(-44, -46, 44, 34, 8).map((p) => lay(s, p));
  const label = roundRect(-30, 42, 30, 50, 4, 3).map((p) => lay(s, p));
  return (
    <>
      <defs><Grad id={`${id}-g`} pts={card} colors={[YELLOW, ORANGE]} /></defs>
      <Solid pts={card} dir={[1, 0.5]} depth={18} side={`url(#${id}-g)`} face={ORANGE} />
      <path d={path(panel)} fill={CREAM} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <Code s={{ ...s, y: s.y - 6 * s.d, x: s.x - 6 * s.c }} size={54} />
      <path d={path(label)} fill={INK} />
      <Coin c={coin(256, 70, 21, GREEN, BLUE, 12, 0.6)} id={`${id}-c`} />
    </>
  );
}

function AgentArt({ id }: { id: string }) {
  // An identity card read from ENS: a portrait, two lines of record, and a seal that it checks out
  const s: Slant = { x: 146, y: 104, a: 0.97, b: -0.14, c: 0.12, d: 0.97 };
  const card = roundRect(-82, -54, 82, 54, 14).map((p) => lay(s, p));
  const photo = roundRect(-66, -36, -18, 20, 8, 4).map((p) => lay(s, p));
  const head = circle(-42, -16, 10, 20).map((p) => lay(s, p));
  const bust = Array.from({ length: 17 }, (_, i) => { const t = Math.PI + (Math.PI * i) / 16; return [-42 + 17 * Math.cos(t), 20 + 14 * Math.sin(t)] as P; }).map((p) => lay(s, p));
  const line = (y: number, w: number) => path(roundRect(-4, y, -4 + w, y + 8, 4, 3).map((p) => lay(s, p)));
  const seal = circle(0, 0, 21, 28).map(([x, y]) => [x + 236, y + 62] as P);
  return (
    <>
      <defs><Grad id={`${id}-g`} pts={card} colors={[BLUE, GREEN]} /></defs>
      <Solid pts={card} dir={[1, 0.36]} depth={14} side={`url(#${id}-g)`} face={CREAM} />
      <path d={path(photo)} fill={BLUE} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d={path(head)} fill={CREAM} stroke={INK} strokeWidth="2.2" />
      <path d={path(bust)} fill={CREAM} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d={line(-30, 62)} fill={INK} />
      <path d={line(-12, 44)} fill={INK} opacity=".45" />
      <path d={line(6, 52)} fill={INK} opacity=".45" />
      <path d={path(seal)} fill={GREEN} stroke={INK} strokeWidth="2.2" />
      <path d="M226 62 L233 69 L247 54" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

const ART: Record<WayArt, (p: { id: string }) => React.ReactNode> = {
  send: SendArt, money: MoneyArt, scan: ScanArt, private: PrivateArt, team: TeamArt, tips: TipsArt, table: TableArt, agent: AgentArt,
};

/** Each drawing's ground: a soft, happy tint of its own main colour (no grid: the drawing is the only thing to read). */
export const GROUND: Record<WayArt, string> = {
  send: "#dfe8ff", money: "#d8f5e7", scan: "#ffe1f3", private: "#e7e0ff", team: "#d8f5e7", tips: "#fff2c2", table: "#ffe5d4", agent: "#d9f1f7",
};

export default function StartArt({ art, id }: { art: WayArt; id: string }) {
  const Draw = ART[art];
  return (
    // The tint is the svg box's own background, so it fills the tile or banner edge to edge whatever its shape,
    // while the whole drawing always shows (meet), never cropped
    <svg viewBox="0 0 320 200" className="wt-svg" preserveAspectRatio="xMidYMid meet" style={{ background: GROUND[art] }} aria-hidden focusable="false">
      <Draw id={id} />
    </svg>
  );
}
