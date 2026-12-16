import type { Metadata } from "next";
import { Geist_Mono, Instrument_Sans } from "next/font/google";
import "./globals.css";
import AccountDock from "./AccountDock";

/**
 * Type: Instrument Sans for every word (calm, warm, exact; set at 400–600 with tight tracking on headlines) and
 * Geist Mono for money, so every amount lines up figure for figure.
 */
const text = Instrument_Sans({
  variable: "--font-text",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const DESCRIPTION = "Say who gets what. clan pays them all. Every amount can stay private, seen only by the person it's for.";

export const metadata: Metadata = {
  metadataBase: new URL("https://weep-protocol.vercel.app"),
  title: "clan",
  description: DESCRIPTION,
  openGraph: { type: "website", url: "/", siteName: "clan", title: "clan: gratitude, onchain", description: DESCRIPTION },
  twitter: { card: "summary_large_image", site: "@WeepProtocol", creator: "@WeepProtocol", title: "clan: gratitude, onchain", description: DESCRIPTION },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${text.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <AccountDock />
      </body>
    </html>
  );
}
