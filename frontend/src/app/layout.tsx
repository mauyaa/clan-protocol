import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AccountDock from "./AccountDock";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const DESCRIPTION = "One payment reaches everyone, to the exact cent. Private when it matters.";

export const metadata: Metadata = {
  metadataBase: new URL("https://weep-protocol.vercel.app"),
  title: "clan",
  description: DESCRIPTION,
  openGraph: { type: "website", url: "/", siteName: "clan", title: "clan: your people, paid", description: DESCRIPTION },
  twitter: { card: "summary_large_image", site: "@WeepProtocol", creator: "@WeepProtocol", title: "clan: your people, paid", description: DESCRIPTION },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <AccountDock />
      </body>
    </html>
  );
}
