import Link from "next/link";
import { BrandLink } from "./Brand";
import SiteFooter from "./SiteFooter";
import PageArt from "./PageArt";

/** Unknown addresses keep the same header and logo, and offer one clear way home (manual §9.5). */
export default function NotFound() {
  return (
    <>
      <div className="void" aria-hidden>
        <div className="void-glow void-glow-a" />
        <div className="void-glow void-glow-b" />
        <div className="void-glow void-glow-c" />
        <div className="void-grain" />
      </div>

      <header className="site-header">
        <div className="page site-header-row">
          <BrandLink priority />
        </div>
      </header>

      {/* The same card as every other screen: drawing, title, one line, one way home */}
      <main className="site-main hero">
        <div className="page m-page i-page">
          <div className="pay">
            <div className="pay-card e-card">
              <PageArt art="scan" />
              <h1 className="e-title">This page doesn&apos;t exist</h1>
              <p className="e-line">The link may be old or mistyped.</p>
              <Link href="/" className="pay-send"><span className="pay-send-label"><span>Back to clan</span></span></Link>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
