"use client";

import dynamic from "next/dynamic";

/** The encryption stack runs only in the browser (WASM, IndexedDB, the wallet), so the page is client-only. */
const ConfidentialApp = dynamic(() => import("./ConfidentialApp"), {
  ssr: false,
  loading: () => <p className="c-quiet" style={{ padding: "64px 0", textAlign: "center", color: "rgba(245,243,250,.5)" }}>Loading private payouts…</p>,
});

export default function ConfidentialLoader() {
  return <ConfidentialApp />;
}
