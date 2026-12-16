import Link from "next/link";
import { NET } from "./network";
import Integrations from "./Integrations";
import { SiteNav } from "./Brand";

/**
 * Bottom of every screen: a quiet credit for what clan is built on (the network the page settles on first, then the rest
 * in turn; see Integrations.tsx), with the terms and clan's X account in small print either side of it
 * (the product, privacy and the docs sit in the header), so the credit stays centred (and the landing flower still grows out of it).
 * Phones: the credit, then one centred row of links beneath it.
 * The lane directly above it is reserved for the floating island (see --island-zone in globals.css),
 * so adding the island later never moves this or overlaps page content.
 */
export const X_URL = "https://x.com/WeepProtocol";

/** `chain="bsc"`: pages that settle on BNB Smart Chain whatever this build's network (private payouts) lead with BNB. */
export default function SiteFooter({ chain }: { chain?: "bsc" } = {}) {
  return (
    <footer className="site-footer has-legal">
      <nav className="footer-legal footer-legal-start" aria-label="Legal">
        <Link href="/terms">Terms</Link>
      </nav>
      {/* Only on the smallest phones, where the header has no room for them */}
      <SiteNav className="footer-site" />
      <Integrations first={chain === "bsc" ? "bnb" : NET.id === "sepolia" ? "ethereum" : "monad"} />
      <nav className="footer-legal footer-legal-end" aria-label="More from clan">
        <a href={X_URL} target="_blank" rel="noreferrer" aria-label="clan on X" className="footer-x">
          {/* The X mark, drawn in the footer's own colour */}
          <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden focusable="false">
            <path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
      </nav>
    </footer>
  );
}
