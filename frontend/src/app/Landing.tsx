"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Kinetic from "./Kinetic";

/**
 * The landing, on one screen and centred: the line, what clan does, the one sentence on privacy and the one way in;
 * then, beneath all the words, a small scene of money moving.
 */
export default function Landing() {
  return (
    <div className="page land">
      <h1 className="land-title"><span className="land-line"><Kinetic text="Gratitude, onchain." /></span></h1>
      <p className="land-say rise" style={{ ["--d" as string]: "360ms" }}>
        <span>Say who gets what.</span> <span className="land-say-2">clan pays them all.</span>
      </p>
      <p className="land-sub rise" style={{ ["--d" as string]: "520ms" }}>
        Every amount can stay private, seen only by the person it&apos;s for.
      </p>
      <Link href="/start" className="land-cta rise" style={{ ["--d" as string]: "640ms" }}>
        Get started
        <ArrowRight className="land-cta-arrow" size={20} strokeWidth={2.25} aria-hidden />
      </Link>
      <Transfer />
    </div>
  );
}

/* ── The scene: a wallet sends, the clan coin turns, a happy face receives ─────────────
   Built in CSS 3D (no images): an orange leather wallet, a silver coin with a ridged edge and a soft pink block,
   floating over a glossy dark stage that picks up their colours. Drawn at 460 × 250 and scaled by --k. */

const CYCLE = 3.6;                         // seconds for one round of three coins
const HOP = 1.4;                           // seconds for one coin to cross
const GAP = 0.3;                           // between coins
const X = [150, 190, 232, 276, 318];       // the arc: out of the wallet, over the coin, into the face
const Y = [104, 40, 16, 40, 106];

const mix = (a: string, b: string, t: number) => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t)).join(",")})`;
};

/** A soft solid: the face in front, then one layer per pixel of depth, shading from the face's edge colour to shadow. */
function Block({ w, h, d, r, face, edge, shade, children }: { w: number; h: number; d: number; r: number; face: string; edge: string; shade: string; children?: React.ReactNode }) {
  return (
    <div className="blk" style={{ width: w, height: h }}>
      {Array.from({ length: d }, (_, i) => (
        <span key={i} className="blk-layer" style={{ borderRadius: r, background: mix(edge, shade, i / (d - 1)), transform: `translateZ(${-(i + 1)}px)` }} />
      ))}
      <span className="blk-face" style={{ borderRadius: r, background: face }}>{children}</span>
    </div>
  );
}

/** The clan coin: two silver faces and a milled edge, each ridge lit by where it faces. */
const RIDGES = 30;
function Coin() {
  const R = 66, T = 24;
  const seg = (2 * Math.PI * R) / RIDGES + 1;
  return (
    <div className="coin" style={{ width: R * 2, height: R * 2 }}>
      {Array.from({ length: RIDGES }, (_, i) => {
        const a = (360 / RIDGES) * i;
        const lit = 0.5 + 0.5 * Math.cos(((a - 60) * Math.PI) / 180);    // light from the upper right, where the edge shows
        const metal = mix("#7d776f", "#faf6f0", lit);
        return (
          <span key={i} className="coin-ridge"
            style={{ width: seg, height: T, marginLeft: -seg / 2, marginTop: -T / 2, background: i % 2 ? mix("#0e0e11", "#3a3a40", lit) : metal,
              transform: `rotateZ(${a}deg) translateY(${-R + 0.5}px) rotateX(90deg)` }} />
        );
      })}
      <span className="coin-face" style={{ transform: `translateZ(${T / 2}px)` }}><span className="coin-sheen" /><b>c</b></span>
      <span className="coin-face" style={{ transform: `rotateY(180deg) translateZ(${T / 2}px)` }}><b>c</b></span>
    </div>
  );
}

function Transfer() {
  const reduce = useReducedMotion();
  return (
    <div className="land-scene rise" style={{ ["--d" as string]: "120ms" }} aria-hidden>
      <div className="scene">
        {/* The stage: a glossy dark plinth, its top catching each object's colour */}
        <div className="stage">
          <span className="stage-body" />
          <span className="stage-top">
            <span className="stage-glow" style={{ left: "14%", background: "#ff6a13" }} />
            <span className="stage-glow" style={{ left: "41%", background: "#f4efe8", opacity: 0.32 }} />
            <span className="stage-glow" style={{ left: "66%", background: "#f79cc4" }} />
          </span>
        </div>

        <div className="obj obj-wallet">
          <div className="obj-tilt" style={{ transform: "rotateX(10deg) rotateY(30deg) rotateZ(-7deg)" }}>
            <Block w={124} h={96} d={28} r={20} face="linear-gradient(155deg, #ff8a3a 0%, #ff6a13 45%, #ee5707 100%)" edge="#f05c08" shade="#8a3204">
              <span className="leather" />
              <span className="stitch" />
              <span className="wallet-flap"><span className="leather" /><span className="stitch stitch-flap" /><span className="wallet-snap" /></span>
            </Block>
          </div>
        </div>

        <div className="obj obj-coin">
          <div className="obj-tilt" style={{ transform: "rotateX(8deg) rotateZ(-4deg)" }}>
            <div className="coin-sway"><Coin /></div>
          </div>
        </div>

        <div className="obj obj-face">
          <div className="obj-tilt" style={{ transform: "rotateX(12deg) rotateY(-30deg) rotateZ(7deg)" }}>
            <div className="face-hop">
              <Block w={104} h={104} d={30} r={28} face="linear-gradient(155deg, #ffc8df 0%, #f9a6cb 50%, #f293bf 100%)" edge="#f190bd" shade="#9e4373">
                <svg className="face-smile" viewBox="0 0 40 40" width="46" height="46">
                  <circle cx="13" cy="15" r="2.6" fill="#141414" />
                  <circle cx="27" cy="15" r="2.6" fill="#141414" />
                  <path d="M12 22.5 Q20 30.5 28 22.5" fill="none" stroke="#141414" strokeWidth="3" strokeLinecap="round" />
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
              initial={{ x: X[0], y: Y[0], opacity: 0, scale: 0.55 }}
              animate={{ x: X, y: Y, opacity: [0, 1, 1, 1, 0], scale: [0.55, 0.95, 1.05, 0.95, 0.55], rotate: [0, 60, 120, 180, 240] }}
              transition={{ duration: HOP, delay: 0.35 + i * GAP, repeat: Infinity, repeatDelay: CYCLE - HOP, ease: "easeInOut", times: [0, 0.25, 0.5, 0.75, 1] }} />
          ))
        )}
      </div>
    </div>
  );
}
