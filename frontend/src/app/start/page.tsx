import type { Metadata, Viewport } from "next";
import { BrandLink } from "../Brand";
import SiteFooter from "../SiteFooter";
import Chooser from "../Hero";

export const viewport: Viewport = { themeColor: "#09090b", viewportFit: "cover" };
export const metadata: Metadata = { title: "Get started · clan" };

/** "/start": every way in, on one card (Hero.tsx). The landing's Get started opens it. */
export default function Start() {
  return (
    <>
      <div className="void" aria-hidden><div className="void-grain" /></div>
      <header className="site-header">
        <div className="page site-header-row">
          <BrandLink priority />
        </div>
      </header>
      <main className="site-main hero">
        <Chooser />
      </main>
      <SiteFooter />
    </>
  );
}
