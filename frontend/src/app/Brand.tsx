"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * The one clan logo: the word itself, lowercase, set in Geist. Every place that shows the brand uses this, so it can't
 * drift. Images of the same wordmark (the sign-in window) and the "c" app icon are drawn from the same face and weight.
 */
export function Wordmark({ className }: { className?: string }) {
  return <span className={className ?? "brand-name"} translate="no">clan</span>;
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
