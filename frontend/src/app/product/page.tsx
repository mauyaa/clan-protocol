import type { Metadata, Viewport } from "next";
import { BrandLink } from "../Brand";
import SiteFooter from "../SiteFooter";
import Tour from "./Tour";
import "./product.css";

export const viewport: Viewport = { themeColor: "#05050d", viewportFit: "cover" };
export const metadata: Metadata = {
  title: "Product · clan",
  description: "Everything clan does on one screen: pay a group, get paid, tip, split with a team, and pay privately.",
};

/** "/product": what clan does, shown as the screens themselves, for individuals and for a business. */
export default function Product() {
  return (
    <>
      <div className="void" aria-hidden><div className="void-grain" /></div>
      <header className="site-header">
        <div className="page site-header-row">
          <BrandLink priority />
        </div>
      </header>
      <main className="site-main">
        <Tour />
      </main>
      <SiteFooter />
    </>
  );
}
