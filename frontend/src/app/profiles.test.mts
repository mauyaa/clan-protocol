// Run with `npm test`. Portraits are how people appear on Weep: every one must exist, a wallet must always look the
// same, and people shown together must never share a portrait or sit in the same colour.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { PROFILE_COUNT, assignProfiles, portraitSrc, profileOf } from "./profiles.ts";

const wallet = (i: number) => "0x" + (i * 2654435761 >>> 0).toString(16).padStart(8, "0").repeat(5);

test("all 100 portraits are on disk", () => {
  for (let i = 0; i < PROFILE_COUNT; i++) assert.ok(existsSync(new URL(`../../public${portraitSrc(i)}`, import.meta.url)), portraitSrc(i));
});

test("a wallet always gets the same portrait, whatever its letter case", () => {
  const a = "0x3Eeb3Cf83ba9088C828FB82940ac5E0003363962";
  assert.equal(profileOf(a), profileOf(a.toLowerCase()));
});

test("people shown together never share a portrait", () => {
  for (let g = 0; g < 500; g++) {
    const group = Array.from({ length: 10 }, (_, i) => wallet(g * 10 + i + 1));
    const got = [...assignProfiles(group).values()];
    assert.equal(new Set(got).size, group.length);
  }
});

test("the same wallet twice keeps one portrait", () => {
  const a = wallet(7);
  assert.equal(assignProfiles([a, a.toUpperCase().replace("0X", "0x")]).size, 1);
});
