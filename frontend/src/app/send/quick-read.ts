import type { Row } from "../allocate.ts";

/**
 * Reads the common ways people write a group payment, in the browser, with no service behind it:
 *   "$60 to Sam, Ama and Kai. Sam gets half."
 *   "$300 to my team: Ama 50%, Kai 30%, Sam 20%."
 *   "$25 each to Sam, Ama, Kai and Lee."
 *   "$90 between Ama ($40) and Kai."         plus contacts anywhere: "sam.eth, ama@mail.com, 0x…"
 * It never calculates amounts (plan() does): it only says who, how to reach them, and which rule applies.
 * Anything it can't place becomes a question on the review screen; nothing is guessed.
 * Returns null when it finds nobody to pay, so the caller can say so.
 */
export type QuickDraft = { total: number; rows: Row[]; questions: string[] };

const MONEY = /\$\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?/;
const money = (m: RegExpMatchArray) => Number(m[1].replace(/,/g, "")) + (m[2] ? Number(m[2].padEnd(2, "0")) / 100 : 0);
const CONTACT = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.eth\b|0x[a-fA-F0-9]{40})/g;
const SHARE: Record<string, number> = { half: 50, "a half": 50, "a third": 100 / 3, "one third": 100 / 3, "a quarter": 25, "one quarter": 25, "a fifth": 20, "two thirds": 200 / 3 };
const STOP = new Set(["my", "the", "team", "friends", "everyone", "people", "each", "and", "me"]);

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function quickRead(text: string): QuickDraft | null {
  const src = text.replace(/\s+/g, " ").trim();
  if (!src) return null;

  // Contacts, in the order written, taken out so they aren't read as names
  const contacts = [...src.matchAll(CONTACT)].map((m) => m[0]);
  const s = src.replace(CONTACT, " ").replace(/\s+/g, " ");

  // "$25 each": everyone named gets that exact amount
  const each = s.match(new RegExp(MONEY.source + "\\s*(?:each|apiece|per person)", "i"));

  // The total: the first amount that isn't one person's
  const totalMatch = each ? null : s.match(MONEY);
  const total = totalMatch ? money(totalMatch) : 0;

  // Who: the list after "to / between / among / with", or after a colon
  const listPart = (s.match(/:\s*([^.]+)/) ?? s.match(/\b(?:to|between|among|amongst)\s+([^.:]+)/i) ?? s.match(/\b(?:with|for)\s+([^.:]+)/i) ?? s.match(/\b(?:pay|send|split)\s+([^.:$]+)/i))?.[1] ?? "";
  const items = listPart.split(/\s*(?:,|\band\b|&)\s*/i).map((x) => x.trim()).filter(Boolean);

  type Found = { name: string; mode: Row["mode"]; value: number };
  const found: Found[] = [];
  const add = (raw: string, mode: Row["mode"] = "equal", value = 0) => {
    const name = raw.replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
    if (!name || !/^[A-Za-z][A-Za-z' -]*$/.test(name) || STOP.has(name.toLowerCase())) return;
    const tidy = name.split(" ").filter((w) => !STOP.has(w.toLowerCase())).map(cap).join(" ");
    if (!tidy) return;
    const at = found.findIndex((f) => f.name.toLowerCase() === tidy.toLowerCase());
    if (at >= 0) { if (mode !== "equal") found[at] = { ...found[at], mode, value }; return; }
    found.push({ name: tidy, mode, value });
  };

  for (const it of items) {
    // "Ama 50%", "Ama (50%)", "Kai $40", "Kai ($40)"
    const pct = it.match(/^(.+?)\s*\(?\s*(\d+(?:\.\d+)?)\s*%\s*\)?$/);
    const fix = it.match(new RegExp("^(.+?)\\s*\\(?\\s*" + MONEY.source + "\\s*\\)?$"));
    if (pct) add(pct[1], "percent", Number(pct[2]));
    else if (fix) add(fix[1], "fixed", money(fix.slice(1) as unknown as RegExpMatchArray));
    else add(it.replace(new RegExp(MONEY.source, "g"), ""));
  }

  // Rules said in their own sentence: "Sam gets half", "Kai gets $10", "Ama gets 30%"
  for (const m of s.matchAll(/\b([A-Z][a-z'-]+)\s+(?:gets|takes|receives|should get)\s+([^.,;]+)/g)) {
    const [, who, what] = m;
    const pct = what.match(/(\d+(?:\.\d+)?)\s*%/);
    const fix = what.match(MONEY);
    const share = Object.keys(SHARE).find((k) => what.trim().toLowerCase().startsWith(k));
    if (pct) add(who, "percent", Number(pct[1]));
    else if (fix) add(who, "fixed", money(fix));
    else if (share) add(who, "percent", Math.round(SHARE[share] * 100) / 100);
  }

  // Only contacts, no names: each contact is a person
  if (!found.length && contacts.length) contacts.forEach((c) => found.push({ name: c.includes("@") ? cap(c.split("@")[0]) : c, mode: "equal", value: 0 }));
  if (!found.length) return null;

  const rows: Row[] = found.map((f, i) => ({
    name: f.name,
    contact: contacts[i] ?? "",
    mode: each ? "fixed" : f.mode,
    value: each ? money(each) : f.value,
  }));

  const questions: string[] = [];
  const fixedSum = rows.filter((r) => r.mode === "fixed").reduce((a, r) => a + r.value, 0);
  const needsTotal = rows.some((r) => r.mode !== "fixed");
  if (needsTotal && !total) questions.push("How much is it in total?");
  if (rows.some((r) => !r.contact)) questions.push(rows.every((r) => !r.contact) ? "Add each person's email, .eth name or wallet." : "Add an email, .eth name or wallet for everyone left.");
  const pctSum = rows.filter((r) => r.mode === "percent").reduce((a, r) => a + r.value, 0);
  if (pctSum > 100.01) questions.push("The percentages add up to more than 100%.");
  if (total && fixedSum > total) questions.push("The fixed amounts add up to more than the total.");

  return { total: each ? Math.round(money(each) * rows.length * 100) / 100 : total, rows, questions };
}
