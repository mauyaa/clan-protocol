// The private page reads payouts on the device with fixed rules. These check that it reads the common ways people
// write a payout, and that anything unclear comes back as a question instead of a guess.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePayout } from "./parse.ts";
import { plan } from "../allocate.ts";

const A = "0x3Eeb3Cf83ba9088C828FB82940ac5E0003363962";
const B = "0xEe049e92592C4dE41568776DaD6884b6042F4A94";
const C = "0x0FC2962648fDb5180712CFA5D9C8b814F8C11c46";

test("equal split of a total, to the cent", () => {
  const p = parsePayout(`Split 100 between ${A}, ${B} and ${C}`);
  assert.equal(p.total, 100);
  assert.deepEqual(p.rows.map((r) => r.mode), ["equal", "equal", "equal"]);
  assert.deepEqual(p.questions, []);
  assert.deepEqual(plan(p.total, p.rows).cents, [3334, 3333, 3333]);
});

test("exact amounts with names, one per line", () => {
  const p = parsePayout(`Ama ${A} $40\nKai ${B} 35 USDC\nJoe ${C} 25.50`);
  assert.equal(p.total, null);
  assert.deepEqual(p.rows.map((r) => [r.name, r.mode, r.value]), [["Ama", "fixed", 40], ["Kai", "fixed", 35], ["Joe", "fixed", 25.5]]);
  assert.equal(plan(p.total, p.rows).totalCents, 10050);
});

test("percentages of a total", () => {
  const p = parsePayout(`Split $1,200: Ama ${A} 50%, Kai ${B} 30%, ${C} 20%`);
  assert.equal(p.total, 1200);
  assert.deepEqual(p.rows.map((r) => [r.mode, r.value]), [["percent", 50], ["percent", 30], ["percent", 20]]);
  assert.deepEqual(plan(p.total, p.rows).cents, [60000, 36000, 24000]);
});

test("a name with no address is asked about, not guessed", () => {
  const p = parsePayout(`Pay ${A} 40 and Kai 20`);
  assert.equal(p.rows.length, 1);
  assert.deepEqual(p.questions, ["What is Kai's wallet address?"]);
});

test("the same wallet twice is refused", () => {
  const p = parsePayout(`Pay ${A} 10, ${A} 20`);
  assert.equal(p.rows.length, 1);
  assert.match(p.questions[0], /listed twice/);
});

test("equal shares without a total ask for the total", () => {
  const p = parsePayout(`Pay ${A} and ${B} equally`);
  assert.deepEqual(p.questions, ["How much is the whole payout?"]);
});

test("empty input asks for something to read", () => {
  assert.deepEqual(parsePayout("   ").questions, ["Write who you're paying first."]);
});
