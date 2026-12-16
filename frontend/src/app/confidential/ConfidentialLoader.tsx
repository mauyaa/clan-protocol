"use client";

import dynamic from "next/dynamic";

/** The encryption stack runs only in the browser (WASM, IndexedDB, the wallet), so the page is client-only. */
const ConfidentialApp = dynamic(() => import("./ConfidentialApp"), {
  ssr: false,
  loading: () => null,
});

export default function ConfidentialLoader() {
  return <ConfidentialApp />;
}
