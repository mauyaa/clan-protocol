// The Send box reads these sentences in the browser when the sentence service isn't available.
import { test } from "node:test";
import assert from "node:assert/strict";
import { quickRead } from "./quick-read.ts";
import { plan } from "../allocate.ts";

const cents = (t: string) => { const d = quickRead(t)!; return plan(d.total, d.rows).cents; };

test("a total, names and one share: Sam gets half, the others split the rest", () => {
  const d = quickRead("$60 to Sam, Ama and Kai. Sam gets half.")!;
  assert.deepEqual(d.rows.map((r) => r.name), ["Sam", "Ama", "Kai"]);
  assert.equal(d.total, 60);
  assert.deepEqual(cents("$60 to Sam, Ama and Kai. Sam gets half."), [3000, 1500, 1500]);
  assert.ok(d.questions.some((q) => q.includes("email")));
});

test("percentages after a colon", () => {
  const d = quickRead("$300 to my team: Ama 50%, Kai 30%, Sam 20%.")!;
  assert.deepEqual(d.rows.map((r) => [r.name, r.mode, r.value]), [["Ama", "percent", 50], ["Kai", "percent", 30], ["Sam", "percent", 20]]);
  assert.deepEqual(cents("$300 to my team: Ama 50%, Kai 30%, Sam 20%."), [15000, 9000, 6000]);
});

test("the same amount each", () => {
  const d = quickRead("$25 each to Sam, Ama, Kai and Lee.")!;
  assert.equal(d.total, 100);
  assert.ok(d.rows.every((r) => r.mode === "fixed" && r.value === 25));
  assert.equal(d.rows.length, 4);
});

test("contacts written after the names are matched in order", () => {
  const d = quickRead("$60 to Sam, Ama and Kai. Sam gets half.\nsam.eth, ama@mail.com, 0x1111111111111111111111111111111111111111")!;
  assert.deepEqual(d.rows.map((r) => r.contact), ["sam.eth", "ama@mail.com", "0x1111111111111111111111111111111111111111"]);
  assert.ok(!d.questions.some((q) => q.includes("email")));
});

test("a fixed amount for one person, the rest equal", () => {
  assert.deepEqual(cents("$90 between Ama ($40) and Kai."), [4000, 5000]);
  assert.deepEqual(cents("$90 to Ama and Kai. Ama gets $40."), [4000, 5000]);
});

test("a missing total is asked for, not guessed; nobody named returns null", () => {
  assert.deepEqual(quickRead("Pay Sam and Ama")!.questions[0], "How much is it in total?");
  assert.equal(quickRead("hello there"), null);
  assert.ok(quickRead("$300 to Ama 70%, Kai 50%")!.questions.some((q) => q.includes("100%")));
});
