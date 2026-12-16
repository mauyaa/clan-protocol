import { Fingerprint, Mail, Wallet } from "lucide-react";

/**
 * How someone signs in, drawn as one small tile: the wallet's own logo, or clan's marks for email and passkey.
 * Used in the sign-in menu and on the connected account, so both read the same.
 */
export type Mark =
  | { kind: "wallet"; icon?: string }
  | { kind: "email" }
  | { kind: "passkey" }
  | { kind: "more"; icons: string[] };

export default function MethodMark({ mark, size = 20 }: { mark: Mark; size?: number }) {
  const glyph = Math.round(size * 0.62);
  if (mark.kind === "wallet" && mark.icon) {
    // eslint-disable-next-line @next/next/no-img-element -- data: URI announced by the wallet
    return <img className="mark mark-img" src={mark.icon} alt="" width={size} height={size} style={{ width: size, height: size }} />;
  }
  if (mark.kind === "more" && mark.icons.length) {
    const icons = mark.icons.slice(0, 2);
    return (
      <span className="mark-stack" style={{ height: size }} aria-hidden>
        {icons.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- data: URI announced by the wallet
          <img key={i} className="mark mark-img" src={src} alt="" width={size} height={size} style={{ width: size, height: size, zIndex: icons.length - i }} />
        ))}
      </span>
    );
  }
  const cls = mark.kind === "email" ? "mark-email" : mark.kind === "passkey" ? "mark-passkey" : "mark-wallet";
  const Icon = mark.kind === "email" ? Mail : mark.kind === "passkey" ? Fingerprint : Wallet;
  return (
    <span className={`mark ${cls}`} style={{ width: size, height: size }} aria-hidden>
      <Icon size={glyph} strokeWidth={2.25} />
    </span>
  );
}
