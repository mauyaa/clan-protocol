import { Children, isValidElement } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, CircleHelp, Info, TriangleAlert } from "lucide-react";
import { PAGES, href } from "./nav";
import { BuildCard, CopyButton, Spy } from "./client";
import { NET } from "../network";
import { X_URL } from "../SiteFooter";

/**
 * The parts every docs page is made of. A page is a <Doc> holding <S> sections; Doc takes its title, description and
 * group from nav.ts, lists the sections under "On this page", and links the pages either side.
 */

export const REPO = "https://github.com/Joseph-hackathon/Weep-Protocol";
export const SRC = `${REPO}/blob/main`;
export const SITE = "https://clanprotocol.vercel.app";
export const UPDATED = "16 December 2026";

export function meta(slug: string): Metadata {
  const p = PAGES.find((x) => x.slug === slug)!;
  return { title: `${p.title} · clan docs`, description: p.description };
}

type SProps = { id: string; title: string; children: React.ReactNode };

/** One section of a page, listed under "On this page". */
export function S(props: SProps) {
  void props;
  return null;
}

export function Doc({ slug, children, wide }: { slug: string; children: React.ReactNode; wide?: boolean }) {
  const i = PAGES.findIndex((p) => p.slug === slug);
  const page = PAGES[i], prev = PAGES[i - 1], next = PAGES[i + 1];
  const all = Children.toArray(children).filter(isValidElement);
  const intro = all.filter((c) => c.type !== S);
  const sections = all.filter((c) => c.type === S).map((c) => c.props as SProps);
  return (
    <>
      <article className={wide ? "dx-article dx-wide" : "dx-article"}>
        <header className="dx-head">
          <p className="dx-eyebrow">{page.group}</p>
          <h1>{page.title}</h1>
          <p className="dx-lead">{page.description}</p>
        </header>
        {intro.length > 0 && <div className="dx-body dx-intro">{intro}</div>}
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="dx-section" aria-labelledby={`${s.id}-h`}>
            <h2 id={`${s.id}-h`}><a href={`#${s.id}`} className="dx-anchor">{s.title}</a></h2>
            <div className="dx-body">{s.children}</div>
          </section>
        ))}
        <footer className="dx-foot">
          <nav className="dx-pager" aria-label="More docs">
            {prev ? (
              <Link href={href(prev.slug)} className="dx-pager-link" rel="prev">
                <span className="dx-pager-dir"><ArrowLeft size={13} aria-hidden />Previous</span>
                <span className="dx-pager-title">{prev.title}</span>
              </Link>
            ) : <span />}
            {next && (
              <Link href={href(next.slug)} className="dx-pager-link dx-pager-next" rel="next">
                <span className="dx-pager-dir">Next<ArrowRight size={13} aria-hidden /></span>
                <span className="dx-pager-title">{next.title}</span>
              </Link>
            )}
          </nav>
          <div className="dx-foot-aside">
            {slug !== "build" && <BuildCard className="dx-build dx-build-foot" />}
            <Help at="foot" />
          </div>
          <p className="dx-meta">
            Updated {UPDATED} · Live on {NET.label} · <Link href="/terms">Terms</Link> ·{" "}
            <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">Something unclear? Tell us</a>
          </p>
        </footer>
      </article>
      <aside className="dx-toc">
        {sections.length > 1 && (
          <nav aria-labelledby="dx-toc-label">
            <p id="dx-toc-label" className="dx-nav-label">On this page</p>
            <ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol>
          </nav>
        )}
        <Help at="rail" />
      </aside>
      <Spy />
    </>
  );
}

/** Where to go when the docs don't answer it: the issue tracker, and clan on X. */
function Help({ at }: { at: string }) {
  return (
    <section className="dx-help" aria-labelledby={`dx-help-${at}`}>
      <p id={`dx-help-${at}`} className="dx-help-title"><CircleHelp size={16} aria-hidden />Need help?</p>
      <p className="dx-help-text">Open an issue on GitHub, or message clan on X.</p>
      <a className="dx-help-link" href={`${REPO}/issues/new`} target="_blank" rel="noreferrer">
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden fill="currentColor"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.6 18.3 5 18.3 5c.7 1.7.3 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z" /></svg>
        <span>GitHub issues</span><ArrowUpRight size={14} aria-hidden className="dx-help-out" />
      </a>
      <a className="dx-help-link" href={X_URL} target="_blank" rel="noreferrer">
        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
        <span>clan on X</span><ArrowUpRight size={14} aria-hidden className="dx-help-out" />
      </a>
    </section>
  );
}

/** A note beside the text: `note` for useful context, `warn` for something that can cost money or time. */
export function Callout({ kind = "note", title, children }: { kind?: "note" | "warn"; title?: string; children: React.ReactNode }) {
  const Icon = kind === "warn" ? TriangleAlert : Info;
  return (
    <aside className={`dx-callout dx-callout-${kind}`}>
      <Icon size={16} aria-hidden className="dx-callout-icon" />
      <div>{title && <p className="dx-callout-title">{title}</p>}<div className="dx-callout-body">{children}</div></div>
    </aside>
  );
}

/** Numbered steps, each with a short title and what to do. */
export function Steps({ children }: { children: React.ReactNode }) {
  return <ol className="dx-steps">{children}</ol>;
}
export function Step({ title, children }: { title: string; children?: React.ReactNode }) {
  return <li><p className="dx-step-title">{title}</p>{children && <div className="dx-step-body">{children}</div>}</li>;
}

/* Code colour: a small, safe highlighter for the shapes these docs show (shell, JSON, JS, HTTP). Comments, strings,
   JSON keys, numbers, keywords and shell flags; everything else stays plain. */
const TOKEN = /((?:^|\s)(?:\/\/|#).*$)|("(?:[^"\\]|\\.)*"(?=\s*:))|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|(\b0x[0-9a-fA-F…]+|\b\d+(?:\.\d+)?\b)|(\b(?:const|let|await|async|function|return|import|from|export|new|true|false|null|undefined|curl|GET|POST)\b)|((?:^|\s)--?[a-zA-Z][\w-]*)/gm;
const KIND = ["", "c", "k", "s", "n", "w", "f"] as const;

function paint(line: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0, m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(line))) {
    const g = m.findIndex((v, i) => i > 0 && v !== undefined);
    if (m.index > last) out.push(line.slice(last, m.index));
    out.push(<span key={m.index} className={`dx-t-${KIND[g]}`}>{m[0]}</span>);
    last = m.index + m[0].length;
    if (m[0].length === 0) TOKEN.lastIndex++;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

/** A code block: its language or file name on a tab, line numbers, colour, and a copy button. */
export function Code({ label, children }: { label: string; children: string }) {
  const text = children.replace(/^\n+|\s+$/g, "");
  const lines = text.split("\n");
  return (
    <figure className="dx-code">
      <figcaption><span className="dx-code-tab">{label}</span><CopyButton text={text} /></figcaption>
      <pre tabIndex={0} className={lines.length > 1 ? "dx-numbered" : undefined}><code>{lines.map((l, i) => <span key={i} className="dx-ln">{paint(l)}</span>)}</code></pre>
    </figure>
  );
}

/** A table that scrolls sideways on narrow screens rather than squeezing. */
export function Table({ label, head, rows }: { label: string; head: React.ReactNode[]; rows: React.ReactNode[][] }) {
  return (
    <div className="dx-table" role="region" aria-label={label} tabIndex={0}>
      <table>
        <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** A link out of the docs (source, explorer), marked so it's clear it leaves. */
export function Out({ href: to, children }: { href: string; children: React.ReactNode }) {
  return <a href={to} target="_blank" rel="noreferrer" className="dx-out">{children}<ArrowUpRight size={12} aria-hidden /></a>;
}

/** An address, linked to the explorer. */
export function Addr({ a, kind = "address" }: { a: string; kind?: "address" | "tx" }) {
  return <a href={`${NET.explorer}/${kind}/${a}`} target="_blank" rel="noreferrer" className="dx-addr"><code>{a}</code></a>;
}

/** Cards that lead to other pages. */
export function Cards({ children }: { children: React.ReactNode }) {
  return <div className="dx-cards">{children}</div>;
}
export function Card({ slug, children }: { slug: string; children?: React.ReactNode }) {
  const p = PAGES.find((x) => x.slug === slug)!;
  return (
    <Link href={href(slug)} className="dx-card">
      <span className="dx-card-title">{p.title}<ArrowRight size={14} aria-hidden /></span>
      <span className="dx-card-text">{children ?? p.description}</span>
    </Link>
  );
}

/** A link to another docs page by its slug, with the page's own title unless given text. */
export function D({ to, children }: { to: string; children?: React.ReactNode }) {
  const p = PAGES.find((x) => x.slug === to.split("#")[0])!;
  const hash = to.includes("#") ? `#${to.split("#")[1]}` : "";
  return <Link href={`${href(p.slug)}${hash}`}>{children ?? p.title}</Link>;
}
