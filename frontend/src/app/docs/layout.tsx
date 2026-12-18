import type { Viewport } from "next";
import { BrandLink } from "../Brand";
import { Search, Sidebar } from "./client";
import "./docs.css";

export const viewport: Viewport = { themeColor: "#05050d" };

/** The docs: the site header, then the page list on the left, the page, and "On this page" on the right. */
export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="void" aria-hidden><div className="void-grain" /></div>
      <header className="site-header">
        <div className="page site-header-row">
          <BrandLink priority />
        </div>
      </header>
      <main className="site-main dx">
        <div className="dx-grid">
          <Sidebar />
          {children}
        </div>
      </main>
      <Search />
    </>
  );
}
