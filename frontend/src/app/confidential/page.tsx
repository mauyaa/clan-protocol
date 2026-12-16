import type { Metadata, Viewport } from "next";
import { BrandLink } from "../Brand";
import SiteFooter from "../SiteFooter";
import ConfidentialLoader from "./ConfidentialLoader";

const DESCRIPTION = "Pay your team in one transaction without putting anyone's amount on-chain. Encrypted with the Zama Protocol on BNB Smart Chain.";
export const metadata: Metadata = {
  title: "Private payouts · Weep",
  description: DESCRIPTION,
  openGraph: { title: "Weep private payouts", description: DESCRIPTION },
  twitter: { title: "Weep private payouts", description: DESCRIPTION },
};
export const viewport: Viewport = { themeColor: "#040208", viewportFit: "cover" };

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
