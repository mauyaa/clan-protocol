import type { Row } from "../allocate";

/**
 * Reads a payout written in plain words, on the device, with fixed rules. No model and no server ever sees it:
 * on the private page the amounts are the secret, so nothing typed here leaves the browser until it is encrypted.
 *
 * Understands, in any mix:
 *   "Split 120 between 0xA…, 0xB… and 0xC…"           equal shares of a total
 *   "Pay 0xA… 40, 0xB… 35 and 0xC… 25"                exact amounts
 *   "Split $200: Ama 0xA… 50%, Kai 0xB… 30%, 0xC… 20%" percentages of a total
 *   one person per line, a name before the address, "$" or "USDC" optional
 * Anything it can't place becomes a question, never a guess.
 */
export type Parsed = { total: number | null; rows: Row[]; questions: string[] };

const ADDRESS = /0x[0-9a-fA-F]{40}/g;
const NUMBER = /\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(%|percent\b|usdc\b|cusdc\b|dollars?\b|\$)?/i;
const TOTAL =
  /\b(?:split|share|divide|distribute|total(?:\s+of)?|budget(?:\s+of)?|pool(?:\s+of)?)\s*(?:of\s*)?\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(?:usdc|cusdc|dollars?)?\b/i;
const FILLER = new Set(["pay", "send", "give", "to", "and", "split", "share", "between", "among", "amongst", "each", "the", "rest", "equally", "evenly", "gets", "get", "for", "with", "usdc", "cusdc", "dollars", "dollar", "of", "a", "an"]);

const num = (s: string) => Number(s.replace(/,/g, ""));

function nameFrom(text: string) {
  const words = text
    .replace(/[^\p{L}\p{N}' .-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !FILLER.has(w.toLowerCase()) && !/^\d/.test(w));
  return words.slice(0, 3).join(" ").trim();
}

export function parsePayout(input: string): Parsed {
  const questions: string[] = [];
  let text = input.trim();
  if (!text) return { total: null, rows: [], questions: ["Write who you're paying first."] };

  let total: number | null = null;
  const t = text.match(TOTAL);
  if (t) {
    total = num(t[1]);
    text = text.replace(t[0], " ");
  }

  // One person per piece: new lines, commas, semicolons and "and" separate people.
  const pieces = text.split(/\n|;|,(?!\d{3}\b)|\band\b|\bbetween\b|\bamong(?:st)?\b|:/i).map((p) => p.trim()).filter(Boolean);
  const rows: Row[] = [];
  const seen = new Set<string>();

  for (const piece of pieces) {
    const addresses = piece.match(ADDRESS) ?? [];
    if (addresses.length > 1) {
      questions.push(`"${piece.slice(0, 60)}" has more than one address. Put each person on their own line.`);
      continue;
    }
    const rest = piece.replace(ADDRESS, " ");
    if (!addresses.length) {
      const name = nameFrom(rest);
      if (name && /\p{L}/u.test(name)) questions.push(`What is ${name}'s wallet address?`);
      continue;
    }
    const address = addresses[0]!;
    const key = address.toLowerCase();
    if (seen.has(key)) {
      questions.push(`${address.slice(0, 6)}…${address.slice(-4)} is listed twice. Each person can appear once.`);
      continue;
    }
    seen.add(key);
    const m = rest.match(NUMBER);
    const name = nameFrom(m ? rest.replace(m[0], " ") : rest);
    if (m && /%|percent/i.test(m[2] ?? "")) rows.push({ name, contact: address, mode: "percent", value: num(m[1]) });
    else if (m) rows.push({ name, contact: address, mode: "fixed", value: num(m[1]) });
    else rows.push({ name, contact: address, mode: "equal", value: 0 });
  }

  if (!rows.length && !questions.length) questions.push("Add at least one wallet address (0x…) to pay.");
  if (rows.some((r) => r.mode !== "fixed") && total === null && rows.some((r) => r.mode === "equal" || r.mode === "percent")) {
    questions.push("How much is the whole payout?");
  }
  return { total, rows, questions };
}
