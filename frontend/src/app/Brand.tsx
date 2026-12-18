"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * The one clan logo: the word, lowercase, with a smile beneath it. Every place that shows the brand uses this, so it
 * can't drift. The smile is drawn from the type size (em units), so it keeps its proportions at any size; the image
 * of the wordmark used by the sign-in service is drawn from the same face, weight and curve.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className ?? "brand-name"} translate="no">
      clan
      <svg className="brand-smile" viewBox="0 0 100 34" aria-hidden focusable="false">
        <path d="M9 9 Q50 40 91 9" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/**
 * The logo as a link home (manual §6.1–6.2: clickable, hit area ≥ 44px).
 * On the landing page it returns you to the top instead of doing nothing.
 */
export function BrandLink({ onNavigate }: { withName?: boolean; onNavigate?: () => void; priority?: boolean }) {
  const path = usePathname();
  return (
    <Link
      href="/"
      className="brand"
      aria-label="clan home"
      onClick={(e) => {
        onNavigate?.();
        if (path === "/") {
          e.preventDefault();
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        }
      }}
    >
      <Wordmark />
    </Link>
  );
}

/** The three ways to read about clan, beside the logo in the header: the product, how privacy works, the docs. */
const NAV = [
  { href: "/product", label: "Product" },
  { href: "/privacy", label: "Privacy" },
  { href: "/docs", label: "Docs" },
] as const;

export function SiteNav({ className = "site-nav" }: { className?: string }) {
  const path = usePathname();
  // The footer copy is for phones, where the header has no room: it appears on the landing page only, as a
  // plain row at the bottom of the screen.
  if (className === "footer-site" && path !== "/") return null;
  return (
    <nav className={className} aria-label="clan">
      {NAV.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path === l.href || path?.startsWith(`${l.href}/`) ? "page" : undefined}>{l.label}</Link>
      ))}
    </nav>
  );
}
