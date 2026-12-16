import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { NET } from "./network";

/** The card a shared link shows (Open Graph and X): clan's line on its dark canvas. */
export const alt = "clan: gratitude, onchain. Say who gets what. clan pays them all.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Instrument Sans (SIL Open Font License), the site's own typeface, so the card reads like the page
const font = (name: string) => readFile(join(process.cwd(), "src/app/fonts", `InstrumentSans-${name}.ttf`));

export default async function OpengraphImage() {
  const [semibold, bold] = await Promise.all([font("SemiBold"), font("Bold")]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", background: "radial-gradient(ellipse at 50% 120%, #1a1a1d 0%, #0c0c0e 55%, #09090b 100%)", color: "#fafafa", fontFamily: "Instrument Sans" }}>
        {/* The wordmark with its smile, as in the header */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", alignSelf: "flex-start" }}>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 700, letterSpacing: -2, lineHeight: 1 }}>clan</div>
          <svg width="38" height="13" viewBox="0 0 100 34" style={{ marginTop: 6, marginLeft: 3 }}>
            <path d="M9 9 Q50 40 91 9" fill="none" stroke="#fafafa" strokeWidth="12" strokeLinecap="round" />
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 96, fontWeight: 600, letterSpacing: -3, lineHeight: 1.05 }}>Gratitude, onchain.</div>
          <div style={{ fontSize: 38, fontWeight: 600, color: "rgba(250,250,250,0.72)", lineHeight: 1.3, maxWidth: 940 }}>Say who gets what. clan pays them all.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, fontWeight: 600, color: "rgba(250,250,250,0.5)" }}>
          <span>weep-protocol.vercel.app</span>
          <span>{`@WeepProtocol · ${NET.label}`}</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Instrument Sans", data: semibold, weight: 600, style: "normal" },
        { name: "Instrument Sans", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
