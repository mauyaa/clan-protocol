import type { Viewport } from "next";
import { BrandLink } from "./Brand";
import SiteFooter from "./SiteFooter";
import Landing from "./Landing";

// Phone browser bars take the page's colour, and the background runs under the notch.
export const viewport: Viewport = { themeColor: "#05050d", viewportFit: "cover" };

export default function Home() {
  return (
    <>
      <div className="void" aria-hidden><div className="void-grain" /></div>
      <header className="site-header">
        <div className="page site-header-row">
          <BrandLink priority />
        </div>
      </header>
      <main className="site-main hero">
        <Landing />
      </main>
      <SiteFooter />
    </>
  );
}
