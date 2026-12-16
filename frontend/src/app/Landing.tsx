"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import Kinetic from "./Kinetic";

/**
 * The landing, on one screen and centred: a small scene of money moving, then what clan does in a line.
 * Below it, the one sentence on privacy and the one way in.
 */
export default function Landing() {
  return (
    <div className="page land">
      <Transfer />
      <h1 className="land-title"><span className="land-line"><Kinetic text="Gratitude, onchain." /></span></h1>
      <p className="land-say rise" style={{ ["--d" as string]: "360ms" }}>
        <span>Say who gets what.</span> <span className="land-say-2">clan pays them all.</span>
      </p>
      <p className="land-sub rise" style={{ ["--d" as string]: "520ms" }}>
        Every amount can stay private, seen only by the person it&apos;s for.
      </p>
      <Link href="/start" className="btn-connect land-cta rise" style={{ ["--d" as string]: "640ms" }}>Get started</Link>
    </div>
  );
}

/* ── The scene: a wallet sends, the clan coin turns, a happy person receives ────────
   Built in CSS 3D (no images): solid, rounded blocks and a real coin with a ridged edge, lit from the top left. */

const CYCLE = 3.4;                        // seconds for one round of three coins
const HOP = 1.35;                         // seconds for one coin to cross
const GAP = 0.3;                          // between coins
const X = [92, 156, 209, 262, 330];       // the arc in scene space (440 × 200): wallet, over the coin, to the person
const Y = [96, 22, -4, 22, 96];

/** A solid block: the face in front, then one layer per pixel of depth behind it, every fifth one a light stripe. */
function Block({ w, h, d, r, face, side, stripe, behind, children }: { w: number; h: number; d: number; r: number; face: string; side: string; stripe: string; behind?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="blk" style={{ width: w, height: h }}>
      {behind}
      {Array.from({ length: d }, (_, i) => (
        <span key={i} className="blk-layer" style={{ borderRadius: r, background: (i + 1) % 5 === 0 ? stripe : side, transform: `translateZ(${-(i + 1)}px)` }} />
      ))}
      <span className="blk-face" style={{ borderRadius: r, background: face }}>{children}</span>
    </div>
  );
}

const EDGE = 44;                           // ridges around the coin
function Coin() {
  const R = 62, T = 18;
  const seg = (2 * Math.PI * R) / EDGE + 0.8;
  return (
    <div className="coin" style={{ width: R * 2, height: R * 2 }}>
      {Array.from({ length: EDGE }, (_, i) => (
        <span key={i} className="coin-ridge"
          style={{ width: seg, height: T, marginLeft: -seg / 2, marginTop: -T / 2, background: i % 3 === 0 ? "#f7ffd9" : "#5f7d12",
            transform: `rotateZ(${(360 / EDGE) * i}deg) translateY(${-R + 0.5}px) rotateX(90deg)` }} />
      ))}
      <span className="coin-face" style={{ transform: `translateZ(${T / 2}px)` }}><b>c</b></span>
      <span className="coin-face" style={{ transform: `rotateY(180deg) translateZ(${T / 2}px)` }}><b>c</b></span>
    </div>
  );
}

function Transfer() {
  const reduce = useReducedMotion();
  return (
    <div className="land-scene rise" style={{ ["--d" as string]: "120ms" }} aria-hidden>
      <div className="scene">
        <span className="scene-shadow" style={{ left: 36, width: 112 }} />
        <span className="scene-shadow" style={{ left: 160, width: 128 }} />
        <span className="scene-shadow" style={{ left: 312, width: 96 }} />

        {/* Wallet: orange, a flap and a clasp */}
        <div className="obj obj-wallet">
          <div className="obj-tilt" style={{ transform: "rotateX(24deg) rotateY(26deg) rotateZ(-8deg)" }}>
            <Block w={104} h={78} d={22} r={16} face="linear-gradient(160deg, #ffa26e, #ff7e3d 60%)" side="#8f3412" stripe="#ffd6bd"
              behind={<span className="wallet-note" />}>
              <span className="wallet-flap"><span className="wallet-clasp" /></span>
            </Block>
          </div>
        </div>

        {/* The clan coin: turns slowly, its ridged edge catching the light */}
        <div className="obj obj-coin">
          <div className="obj-tilt" style={{ transform: "rotateX(12deg)" }}>
            <div className="coin-spin"><Coin /></div>
          </div>
        </div>

        {/* Person: pink, smiling, lifts as the coins land */}
        <div className="obj obj-person">
          <div className="obj-tilt" style={{ transform: "rotateX(24deg) rotateY(-26deg) rotateZ(8deg)" }}>
            <div className="person-hop">
              <Block w={88} h={88} d={22} r={20} face="linear-gradient(160deg, #ffc0e6, #f79ad2 60%)" side="#8d2464" stripe="#ffe1f3">
                <svg className="person-smile" viewBox="0 0 40 40" width="44" height="44">
                  <circle cx="13" cy="15" r="3.2" fill="#5b123f" />
                  <circle cx="27" cy="15" r="3.2" fill="#5b123f" />
                  <path d="M11 23 Q20 32 29 23" fill="none" stroke="#5b123f" strokeWidth="3.4" strokeLinecap="round" />
                </svg>
              </Block>
            </div>
          </div>
        </div>

        {/* Coins in flight; with reduced motion, one rests above the clan coin */}
        {reduce ? (
          <span className="flyer" style={{ transform: `translate(${X[2]}px, ${Y[2]}px)` }} />
        ) : (
          [0, 1, 2].map((i) => (
            <motion.span key={i} className="flyer"
              initial={{ x: X[0], y: Y[0], opacity: 0, scale: 0.6 }}
              animate={{ x: X, y: Y, opacity: [0, 1, 1, 1, 0], scale: [0.6, 1, 1.08, 1, 0.6], rotate: [0, 90, 180, 270, 360] }}
              transition={{ duration: HOP, delay: 0.3 + i * GAP, repeat: Infinity, repeatDelay: CYCLE - HOP, ease: "easeInOut", times: [0, 0.25, 0.5, 0.75, 1] }} />
          ))
        )}
      </div>
    </div>
  );
}
