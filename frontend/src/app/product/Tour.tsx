import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import StartArt, { GROUND } from "../StartArt";
import type { WayArt } from "../roles";

/* Everything clan does, one card each: a drawing, a name, one short line, and the screen it opens. */
const CARDS: { href: string; art: WayArt; title: string; line: string; tag?: string }[] = [
  { href: "/send", art: "send", title: "Pay a group", line: "One payment. Everyone paid, to the cent." },
  { href: "/send", art: "agent", title: "Pay by name", line: "An email, a .eth name or a wallet." },
  { href: "/money", art: "money", title: "Get paid", line: "Share your link. It lands in your wallet." },
  { href: "/confidential", art: "private", title: "Pay privately", line: "Amounts only they can see.", tag: "Preview" },
  { href: "/merchant", art: "team", title: "Team splits", line: "Set the split once. Pay out in one tap." },
  { href: "/customer", art: "table", title: "Table codes", line: "Guests tip one person or the team." },
  { href: "/tip", art: "scan", title: "Tip anyone", line: "Scan a code. All of it reaches them." },
  { href: "/employee", art: "tips", title: "Your tips", line: "Every tip, the moment it lands." },
];

/** "/product": the whole product on one screen, no scrolling, on every device. */
export default function Tour() {
  return (
    <div className="pb page">
      <h1 className="pb-title rise" style={{ ["--d" as string]: "0ms" }}>Everything for shared earnings.</h1>
      <ul className="pb-grid">
        {CARDS.map((c, i) => (
          <li key={c.title} className="rise" style={{ ["--d" as string]: `${60 + i * 40}ms` }}>
            <Link href={c.href} className="pb-card"><span className="pb-in">
              <span className="pb-art" style={{ background: GROUND[c.art] }}><StartArt art={c.art} id={`pb-${c.art}-${i}`} />{c.tag && <span className="pb-tag">{c.tag}</span>}</span>
              <span className="pb-text">
                <span className="pb-name">{c.title}<ArrowUpRight className="pb-go" size={15} aria-hidden /></span>
                <span className="pb-line">{c.line}</span>
                {c.tag && <span className="pb-tag pb-tag-text" aria-hidden>{c.tag}</span>}
              </span>
            </span></Link>
          </li>
        ))}
      </ul>
      <div className="pb-end rise" style={{ ["--d" as string]: "420ms" }}>
        <Link href="/start" className="pb-cta">Get started<ArrowRight size={17} strokeWidth={2.2} aria-hidden /></Link>
      </div>
    </div>
  );
}
