"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SiteNav } from "./Brand";

/**
 * The header's right-hand slot, mounted once in the root layout so the account survives page changes.
 *
 * Speed: the wallet stack (Privy, WalletConnect…) is ~1 MB — most of the app — and no page needs it to
 * paint. So it is only fetched when it can matter:
 *   - someone who was signed in returns → load when the browser is idle, so their account restores;
 *   - anyone points at, focuses or presses Connect (or a page asks to sign in) → load right then.
 * A first-time visitor never downloads it just to look. Until it arrives, a Connect button that is
 * pixel-identical to the real signed-out one holds the slot; a press opens the sign-in window on arrival.
 */
// A failed download (a dropped connection) is tried once more instead of leaving the slot waiting.
// While it downloads, the same placeholder stands in; a press on it is passed up (weep:connect) so it isn't lost.
const AccountArea = dynamic(() => import("./AccountArea").catch(() => import("./AccountArea")), { ssr: false, loading: () => <Placeholder /> });

let pressedEarly = false; // shows the spinner on whichever placeholder is up

/** A saved session this browser could restore (and the visitor didn't sign out on purpose). */
function wasSignedIn() {
  try {
    if (localStorage.getItem("weep.signedOut") === "1") return false;
    return Object.keys(localStorage).some((k) => k === "weep.lastWallet" || k.startsWith("privy:"));
  } catch {
    return false;
  }
}

function Placeholder({ onWant }: { onWant?: (open: boolean) => void }) {
  return (
    <button
      type="button"
      className="btn-connect"
      onPointerEnter={() => onWant?.(false)}
      onFocus={() => onWant?.(false)}
      onClick={() => { pressedEarly = true; if (onWant) onWant(true); else window.dispatchEvent(new Event("weep:connect")); }}
      aria-busy={pressedEarly || undefined}
    >
      <span className="btn-label">Connect</span>
      {pressedEarly && <span className="btn-spinner" aria-hidden />}
    </button>
  );
}

/** Pages whose header carries Product, Privacy and Docs, top right beside Connect (the app screens stay bare). */
const WITH_NAV = new Set(["/", "/start", "/product", "/privacy", "/terms"]);

export default function AccountDock() {
  const [load, setLoad] = useState(false);
  // Someone pressed Connect before the sign-in code arrived: open its window the moment it does. Cleared once it
  // has opened, so the window never reopens by itself later (moving between pages remounts the account).
  const [asked, setAsked] = useState(false);
  const path = usePathname();
  // Private payouts run on BNB Smart Chain with their own connect button; the header's account (and its
  // "switch network" notice for this deployment's chain) would only pull the wallet the other way. So there it
  // is quiet: only the sign-in window, for browsers with no wallet extension (Safari), opened by the page.
  const own = path?.startsWith("/confidential");

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = wasSignedIn() ? idle(() => setLoad(true), { timeout: 2500 }) : undefined;
    // "Get started" and other in-page calls to sign in also wake the stack.
    const wake = () => { pressedEarly = true; setAsked(true); setLoad(true); };
    const opened = () => { pressedEarly = false; setAsked(false); };
    window.addEventListener("weep:connect", wake);
    window.addEventListener("weep:connect-opened", opened);
    return () => {
      if (id !== undefined) cancel(id);
      window.removeEventListener("weep:connect", wake);
      window.removeEventListener("weep:connect-opened", opened);
    };
  }, []);

  if (own) return load ? <AccountArea openOnMount={asked} quiet /> : null;
  return (
    <div className="account-dock">
      <div className="page site-header-row account-dock-row">
        {path && (WITH_NAV.has(path) || path.startsWith("/docs")) && <SiteNav />}
        {load ? <AccountArea openOnMount={asked} /> : <Placeholder onWant={(open) => { if (open) setAsked(true); setLoad(true); }} />}
      </div>
    </div>
  );
}
