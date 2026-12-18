"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/**
 * The footer's centre credit: what clan is built on, one name at a time. Each is the platform's own mark and one word,
 * and it changes every couple of seconds. Pointing at it or focusing it holds the current one; it links to that
 * platform. Starts on the network the page settles on, so the first thing people read is still true for that page.
 */
export type Platform = "ethereum" | "monad" | "bnb" | "zama" | "uniswap" | "ens";

type Item = { id: Platform; word: string; href: string; label: string; mark: React.ReactNode };

const ITEMS: Item[] = [
  {
    id: "ethereum", word: "Ethereum", href: "https://ethereum.org", label: "Ethereum: payments settle on Ethereum Sepolia",
    // The Ethereum mark, faceted in white for dark backgrounds
    mark: (
      <svg viewBox="0 0 256 417" width="10" height="16" aria-hidden focusable="false">
        <path fill="#fff" fillOpacity=".62" d="M127.961 0l-2.795 9.5v275.668l2.795 2.79 127.962-75.638z" />
        <path fill="#fff" fillOpacity=".95" d="M127.962 0L0 212.32l127.962 75.639V154.158z" />
        <path fill="#fff" fillOpacity=".62" d="M127.961 312.187l-1.575 1.92v98.199l1.575 4.6L256 236.587z" />
        <path fill="#fff" fillOpacity=".95" d="M127.962 416.905v-104.72L0 236.585z" />
        <path fill="#fff" fillOpacity=".35" d="M127.961 287.958l127.96-75.637-127.96-58.162z" />
        <path fill="#fff" fillOpacity=".75" d="M0 212.32l127.96 75.638v-133.8z" />
      </svg>
    ),
  },
  {
    id: "monad", word: "", href: "https://monad.xyz", label: "Monad: payments settle on Monad testnet",
    // Monad's own lockup (mark and wordmark), reversed to white for dark backgrounds
    mark: <Image src="/monad-lockup-reverse.png" alt="" width={85} height={16} className="powered-by-logo" />,
  },
  {
    id: "bnb", word: "BNB", href: "https://www.bnbchain.org", label: "BNB Chain: private payments settle on BNB Smart Chain",
    mark: (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden focusable="false">
        <path fill="#F0B90B" d="M5.631 3.676 12.001 0l6.367 3.676-2.34 1.358L12 2.716 7.972 5.034l-2.34-1.358Zm12.737 4.636-2.34-1.358L12 9.272 7.972 6.954l-2.34 1.358v2.716l4.026 2.318v4.636L12 19.341l2.341-1.359v-4.636l4.027-2.318V8.312Zm0 7.352v-2.716l-2.34 1.358v2.716l2.34-1.358Zm1.663.96-4.027 2.318v2.717l6.368-3.677V10.63l-2.34 1.358v4.636Zm-2.34-10.63 2.34 1.358v2.716l2.341-1.358V5.994l-2.34-1.358-2.342 1.358ZM9.657 19.926v2.716L12 24l2.341-1.358v-2.716l-2.34 1.358-2.343-1.358Zm-4.027-4.262 2.341 1.358v-2.716l-2.34-1.358v2.716Zm4.027-9.67L12 7.352l2.341-1.358-2.34-1.358-2.343 1.358Zm-5.69 1.358L6.31 5.994 3.968 4.636l-2.34 1.358V8.71l2.34 1.358V7.352Zm0 4.636-2.34-1.358v7.352l6.368 3.677v-2.717l-4.028-2.318v-4.636Z" />
      </svg>
    ),
  },
  {
    id: "zama", word: "", href: "https://www.zama.org", label: "Zama: private amounts are encrypted with the Zama Protocol",
    // Zama's own wordmark, shown in white for dark backgrounds
    mark: <Image src="/zama-wordmark.png" alt="" width={70} height={12} className="powered-by-logo integrations-invert" />,
  },
  {
    id: "uniswap", word: "Uniswap", href: "https://uniswap.org", label: "Uniswap: swap what you hold into what you send",
    // Uniswap's own unicorn, in Uniswap pink
    mark: <Image src="/uniswap-icon.svg" alt="" width={15} height={16} className="integrations-mark" />,
  },
  {
    id: "ens", word: "ENS", href: "https://ens.domains", label: "ENS: pay people by name",
    mark: (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden focusable="false">
        <path fill="#0080BC" d="M11.725.223 5.107 11.13a.146.146 0 0 1-.237.018c-.583-.692-2.753-3.64-.067-6.327 2.45-2.452 5.572-4.2 6.73-4.804.13-.068.269.08.192.206m-.366 23.747c.132.093.295-.064.206-.2-1.478-2.251-6.392-9.744-7.07-10.869-.67-1.11-1.987-2.953-2.097-4.53-.011-.158-.228-.19-.283-.042a10 10 0 0 0-.27.85c-1.105 4.11.5 8.472 3.985 10.916zm.909-.193 6.618-10.907a.146.146 0 0 1 .237-.018c.582.692 2.753 3.64.067 6.327-2.45 2.452-5.572 4.2-6.73 4.804-.13.068-.269-.08-.192-.206M12.641.028c-.132-.093-.295.065-.206.2 1.478 2.252 6.392 9.745 7.07 10.87.67 1.109 1.987 2.952 2.097 4.53.011.157.228.19.283.041.088-.239.182-.524.27-.85 1.105-4.11-.5-8.472-3.985-10.915z" />
      </svg>
    ),
  },
];

const EVERY_MS = 2200;

/** `only` limits the credit to what a page actually uses: the private payouts page names only BNB Chain and Zama. */
export default function Integrations({ first, only }: { first: Platform; only?: Platform[] }) {
  const reduce = useReducedMotion();
  const pool = only ? ITEMS.filter((i) => only.includes(i.id)) : ITEMS;
  const order = [...pool.filter((i) => i.id === first), ...pool.filter((i) => i.id !== first)];
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") setAt((n) => (n + 1) % order.length);
    }, reduce ? EVERY_MS * 1.6 : EVERY_MS);
    return () => window.clearInterval(t);
  }, [held, reduce, order.length]);
  const item = order[at];

  return (
    <a
      href={item.href} target="_blank" rel="noreferrer" className="powered-by integrations"
      aria-label={`Built with ${item.label} (opens ${new URL(item.href).hostname} in a new tab)`}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
    >
      <span className="powered-by-text">Built with</span>
      <span className="integrations-slot">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={item.id} className="integrations-item"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: [0, 0, 0.38, 0.9] } }}
            exit={reduce ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, y: -6, transition: { duration: 0.14, ease: [0.2, 0, 1, 0.9] } }}
          >
            {item.mark}
            {item.word && <span className="powered-by-word">{item.word}</span>}
          </motion.span>
        </AnimatePresence>
      </span>
    </a>
  );
}
