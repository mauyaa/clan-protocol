"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Kinetic from "./Kinetic";
import Stage from "./Stage";

/**
 * The landing, on one screen and centred: what clan is for, what it does in one line, the one way in;
 * then the stage: someone at work, and what their work earns rising in the light.
 */
export default function Landing() {
  return (
    <div className="page land">
      <h1 className="land-title"><Kinetic text="Built for shared earnings." /></h1>
      <p className="land-sub rise" style={{ ["--d" as string]: "160ms" }}>
        <span>Set the terms.</span> <span>Receive payments.</span> <span>Distribute automatically.</span>
      </p>
      <Link href="/start" className="land-cta rise" style={{ ["--d" as string]: "240ms" }}>
        Get started
        <ArrowRight className="land-cta-arrow" size={20} strokeWidth={2.25} aria-hidden />
      </Link>
      <Stage />
    </div>
  );
}
