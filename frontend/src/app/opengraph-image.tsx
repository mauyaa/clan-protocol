import { ImageResponse } from "next/og";
import { NET } from "./network";

/** The card a shared link shows (Open Graph and X): clan's line on its dark canvas. */
export const alt = "clan: gratitude, onchain. Say who gets what. clan pays them all.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", background: "radial-gradient(ellipse at 50% 120%, #1a1a1d 0%, #0c0c0e 55%, #09090b 100%)", color: "#fafafa", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 40, fontWeight: 600, letterSpacing: -2 }}>
          clan
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 96, fontWeight: 600, letterSpacing: -3, lineHeight: 1.05 }}>Gratitude, onchain.</div>
          <div style={{ fontSize: 38, color: "rgba(243,240,255,0.72)", lineHeight: 1.3, maxWidth: 940 }}>Say who gets what. clan pays them all.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "rgba(243,240,255,0.5)" }}>
          <span>weep-protocol.vercel.app</span>
          <span>{`@WeepProtocol · ${NET.label}`}</span>
        </div>
      </div>
    ),
    size,
  );
}
