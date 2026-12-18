import StartArt from "./StartArt";
import type { WayArt } from "./roles";

/**
 * The drawing from this page's tile on /start, on the same grid paper, across the top of its card: the page you open
 * looks like the tile you pressed. `children` sit over it (a small status chip).
 */
export default function PageArt({ art, children }: { art: WayArt; children?: React.ReactNode }) {
  return (
    <div className="pay-art" aria-hidden>
      <StartArt art={art} id={`pa-${art}`} />
      {children}
    </div>
  );
}
