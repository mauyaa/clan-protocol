import type { Metadata, Viewport } from "next";
import { BrandLink, SiteNav } from "../Brand";
import SiteFooter from "../SiteFooter";
import ConfidentialLoader from "./ConfidentialLoader";

const SHARE_IMAGE = { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "clan" };
const DESCRIPTION = "Pay your team in one transaction without putting anyone's amount on-chain. Encrypted with the Zama Protocol on BNB Smart Chain.";
export const metadata: Metadata = {
  title: "Private payouts · clan",
  description: DESCRIPTION,
  // Setting a title here replaces the inherited card, so name the site's share image again
  openGraph: { title: "clan private payouts", description: DESCRIPTION, images: [SHARE_IMAGE] },
  twitter: { title: "clan private payouts", description: DESCRIPTION, images: [SHARE_IMAGE] },
};
export const viewport: Viewport = { themeColor: "#05050d", viewportFit: "cover" };

/** Private payouts: group payouts whose amounts stay encrypted end to end (Zama FHE on BNB Smart Chain testnet). */
export default function Page() {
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
          <SiteNav />
        </div>
      </header>
      <main className="site-main hero">
        <div className="page m-page i-page">
          <ConfidentialLoader />
        </div>
      </main>
      <SiteFooter chain="bsc" />
    </>
  );
}
