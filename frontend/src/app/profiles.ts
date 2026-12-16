/**
 * People on Weep appear as one of 100 portraits: a back-lit figure, out of focus, against a field of colour. You can
 * tell someone is there, never who; that is the point of private pay. A wallet always gets the same portrait, and
 * people shown together never share one.
 */
export const PROFILE_COUNT = 100;

export const portraitSrc = (n: number) => `/people/p${String(((n % PROFILE_COUNT) + PROFILE_COUNT) % PROFILE_COUNT).padStart(2, "0")}.webp`;

/** Each portrait's light, as a hue in degrees, so people shown side by side never sit in the same colour. */
const HUE = [85,14,214,270,315,270,214,317,86,13,12,315,86,272,215,217,269,314,13,86,271,85,13,215,315,185,48,264,1,163,1,163,184,49,260,163,1,184,48,262,261,48,1,185,163,163,260,184,1,48,219,29,67,341,359,341,219,28,67,359,359,67,219,341,28,219,341,28,67,359,67,29,341,219,359,192,40,268,20,133,18,193,41,267,131,194,129,266,41,17,41,266,194,132,18,128,17,39,266,194];
const apart = (a: number, b: number) => { const d = Math.abs(HUE[a] - HUE[b]) % 360; return Math.min(d, 360 - d) >= 40; };

/** A wallet's own portrait number (FNV-1a over the address). */
export function profileOf(address: string) {
  let h = 0x811c9dc5;
  for (const c of address.toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h % PROFILE_COUNT;
}

/**
 * Portraits for people shown together: each keeps their own unless it is taken, or its colour is too close to the
 * person beside them; then the next free one with a different colour.
 */
export function assignProfiles(addresses: readonly string[]) {
  const used = new Set<number>();
  const out = new Map<string, number>();
  for (const a of addresses) {
    const key = a.toLowerCase();
    if (out.has(key)) continue;
    const prev = out.size ? [...out.values()][out.size - 1] : null;
    let p = profileOf(key);
    let free = -1;
    for (let tries = 0; tries < PROFILE_COUNT; tries++, p = (p + 37) % PROFILE_COUNT) { // 37 is coprime with 100: every portrait is reachable
      if (used.has(p)) continue;
      if (free < 0) free = p;
      if (prev === null || apart(p, prev)) break;
    }
    if (used.has(p) || (prev !== null && !apart(p, prev))) p = free;
    used.add(p);
    out.set(key, p);
  }
  return out;
}
