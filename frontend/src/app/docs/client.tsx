"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Boxes, Check, Copy, Menu, Search as SearchIcon, X } from "lucide-react";
import { GROUPS, PAGES, href } from "./nav";

/* ── Sidebar: every page by group. On phones it folds behind a Menu button. ── */

export function Sidebar() {
  const path = usePathname();
  // Open only on the page it was opened on, so following a link closes it
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenAt((v instanceof Function ? v(open) : v) ? path : null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  });
  const current = PAGES.find((p) => href(p.slug) === path);
  return (
    <aside className="dx-side" data-open={open || undefined}>
      <div className="dx-side-bar">
        <button type="button" className="dx-menu" aria-expanded={open} aria-controls="dx-nav" onClick={() => setOpen((o) => !o)}>
          {open ? <X size={16} aria-hidden /> : <Menu size={16} aria-hidden />}
          <span>{current ? current.title : "Menu"}</span>
        </button>
        <SearchButton compact />
      </div>
      <div className="dx-side-search"><SearchButton /></div>
      <nav id="dx-nav" className="dx-nav" aria-label="Docs">
        {GROUPS.map((g) => (
          <div key={g.label} className="dx-nav-group">
            <p className="dx-nav-label">{g.label}</p>
            <ul>
              {g.pages.map((p) => (
                <li key={p.slug}>
                  <Link href={href(p.slug)} aria-current={href(p.slug) === path ? "page" : undefined}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="dx-nav-group">
          <p className="dx-nav-label">Legal</p>
          <ul>
            <li><Link href="/terms">Terms of use</Link></li>
            <li><Link href="/privacy">Privacy notice</Link></li>
          </ul>
        </div>
        <BuildCard />
      </nav>
    </aside>
  );
}

/** The developer way in: at the foot of the sidebar on wide screens, at the end of each page on narrow ones. */
export function BuildCard({ className = "dx-build" }: { className?: string }) {
  return (
    <Link href="/docs/build" className={className}>
      <Boxes size={30} strokeWidth={1.4} aria-hidden className="dx-build-icon" />
      <span className="dx-build-title">Build with clan</span>
      <span className="dx-build-text">Pay a group from your own app or contract.</span>
      <ArrowRight size={18} aria-hidden className="dx-build-go" />
    </Link>
  );
}

/* ── Search: ⌘K or / from anywhere in the docs; type, arrow, Enter. ── */

const OPEN_EVENT = "dx:search";
const noop = () => () => {};

function SearchButton({ compact }: { compact?: boolean }) {
  const mac = useSyncExternalStore(noop, () => /Mac|iPhone|iPad/.test(navigator.platform), () => true);
  return (
    <button type="button" className={compact ? "dx-search-btn dx-search-compact" : "dx-search-btn"} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} aria-label="Search the docs">
      <SearchIcon size={15} aria-hidden />
      {!compact && <span className="dx-search-ph">Search</span>}
      {!compact && <kbd>{mac ? "⌘" : "Ctrl "}K</kbd>}
    </button>
  );
}

export function Search() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const show = () => { setQ(""); setAt(0); setOpen(true); };
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest("input, textarea, [contenteditable]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); show(); }
    };
    window.addEventListener(OPEN_EVENT, show);
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener(OPEN_EVENT, show); window.removeEventListener("keydown", key); };
  }, []);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return PAGES;
    return PAGES
      .map((p) => {
        const title = p.title.toLowerCase(), rest = `${p.description} ${p.keywords ?? ""} ${p.group}`.toLowerCase();
        let score = 0;
        for (const w of words) {
          if (title.includes(w)) score += title.startsWith(w) ? 4 : 3;
          else if (rest.includes(w)) score += 1;
          else return null;
        }
        return { p, score };
      })
      .filter((r): r is { p: (typeof PAGES)[number]; score: number } => !!r)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.p);
  }, [q]);

  if (!open) return null;
  const go = (slug: string) => { setOpen(false); router.push(href(slug)); };
  return (
    <div className="dx-search" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="dx-search-panel" role="dialog" aria-modal="true" aria-label="Search the docs">
        <div className="dx-search-field">
          <SearchIcon size={16} aria-hidden />
          <input
            ref={input}
            value={q}
            onChange={(e) => { setQ(e.target.value); setAt(0); }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
              else if (e.key === "ArrowDown") { e.preventDefault(); setAt((a) => Math.min(a + 1, results.length - 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setAt((a) => Math.max(a - 1, 0)); }
              else if (e.key === "Enter" && results[at]) go(results[at].slug);
            }}
            placeholder="Search the docs"
            aria-label="Search the docs"
            aria-controls="dx-results"
            aria-activedescendant={results[at] ? `dx-r-${at}` : undefined}
            role="combobox"
            aria-expanded="true"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>Esc</kbd>
        </div>
        <ul id="dx-results" className="dx-results" role="listbox">
          {results.map((p, i) => (
            <li key={p.slug} id={`dx-r-${i}`} role="option" aria-selected={i === at} onMouseEnter={() => setAt(i)} onClick={() => go(p.slug)}>
              <span className="dx-r-group">{p.group}</span>
              <span className="dx-r-title">{p.title}</span>
              <span className="dx-r-desc">{p.description}</span>
            </li>
          ))}
          {!results.length && <li className="dx-r-none">Nothing matches &ldquo;{q}&rdquo;. Try a word like fee, tip or ENS.</li>}
        </ul>
      </div>
    </div>
  );
}

/* ── On this page: marks the section being read. ── */

export function Spy() {
  const path = usePathname();
  useEffect(() => {
    const links = new Map([...document.querySelectorAll<HTMLAnchorElement>(".dx-toc a")].map((a) => [a.hash.slice(1), a] as const));
    const sections = [...document.querySelectorAll<HTMLElement>(".dx-section")];
    if (!sections.length) return;
    const mark = () => {
      const line = window.innerHeight / 3;
      let current = sections[0];
      for (const s of sections) if (s.getBoundingClientRect().top <= line) current = s;
      // At the very bottom, the last section is the one being read even if it's short
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = sections[sections.length - 1];
      links.forEach((a, id) => (id === current.id ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
    };
    mark();
    window.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    return () => { window.removeEventListener("scroll", mark); window.removeEventListener("resize", mark); };
  }, [path]);
  return null;
}

/* ── Copy, on every code block. ── */

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="dx-copy"
      aria-label={done ? "Copied" : "Copy"}
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1600); } catch {}
      }}
    >
      {done ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
    </button>
  );
}

/* ── Install: one command, in the package manager you use. ── */

const MANAGERS = [
  ["npm", "npm install"],
  ["pnpm", "pnpm add"],
  ["yarn", "yarn add"],
  ["bun", "bun add"],
] as const;

export function Install({ pkg }: { pkg: string }) {
  const [pick, setPick] = useState(0);
  const [name, verb] = MANAGERS[pick];
  const cmd = `${verb} ${pkg}`;
  return (
    <figure className="dx-code">
      <figcaption>
        <span className="dx-code-tabs" role="tablist" aria-label="Package manager">
          {MANAGERS.map(([m], i) => (
            <button key={m} type="button" role="tab" aria-selected={i === pick} className="dx-code-tab" onClick={() => setPick(i)}>{m}</button>
          ))}
        </span>
        <CopyButton text={cmd} />
      </figcaption>
      <pre tabIndex={0} role="tabpanel" aria-label={name}><code><span className="dx-ln"><span className="dx-t-w">{verb.split(" ")[0]}</span> {verb.split(" ")[1]} <span className="dx-t-s">{pkg}</span></span></code></pre>
    </figure>
  );
}
