// The Mastery Wheel's two marked blocks (the Owner, 29 Dec 2026, demo "Mastery Wheel bands"): "Qur'an calls for Critical
// Reasoning" and "Understanding of the scholars in different eras". Four ways of marking them, switched by the reader.
// Pure: no DOM, no Firebase. No Approach id is written anywhere: the blocks are found by the Approaches' own names, so they
// follow the Owner's catalogue when Approaches are added. A catalogue with no Ṣaḥābah Approach has no blocks at all.

import { eraOfName, ERA_SAHABAH } from "./era-approaches.js";

export const BLOCK_STYLES = Object.freeze(["tint", "band", "bracket", "ring"]);

const namesOf = (row) => [row?.name, row?.shortName].flatMap((n) => (n && typeof n === "object" ? Object.values(n) : [n])).filter((x) => typeof x === "string");
const has = (row, re) => namesOf(row).some((n) => re.test(n));

/**
 * `rows`: the Approaches in the wheel's own order. Returns null when there is no Ṣaḥābah Approach, else
 * { reasoning: { from, to, light: [from, to] }, scholars: { from, to } } as 0-based positions, both ends inclusive.
 * Reasoning runs from "Observation" to "Authority"; "Deriving …" through "Blending" (after Common Sense, before Tafakkur) are
 * its lighter part; the scholars run from the Ṣaḥābah Approach to just before "Discussion" (the Owner, 29 Dec 2026: 31 to 46
 * in the live catalogue, so without a "Discussion" the block is sixteen long).
 */
export function wheelBlockRanges(rows) {
  const n = rows?.length ?? 0;
  const first = (re, from = 0, to = n) => { for (let i = from; i < to; i++) if (has(rows[i], re)) return i; return -1; };
  let s = -1;
  for (let i = 0; i < n && s < 0; i++) if (namesOf(rows[i]).some((x) => eraOfName(x) === ERA_SAHABAH)) s = i;
  if (s < 1) return null;
  const obs = first(/observation|পর্যবেক্ষণ/i, 0, s);
  const from = obs >= 0 ? obs : Math.max(0, s - 14);
  let to = s - 1;
  for (let i = s - 1; i > from; i--) if (has(rows[i], /authority|কর্তৃত্ব/i)) { to = i; break; }
  const sense = first(/common sense|সাধারণ বিবেচনা/i, from, s), think = first(/tafakkur|তাফাক্কুর/i, from, s);
  const light = sense >= 0 && think > sense + 1 ? [sense + 1, think - 1] : [from + 2, Math.min(to, from + 6)];
  const after = first(/discussion|আলোচনা/i, s + 1);
  return { reasoning: { from, to, light }, scholars: { from: s, to: after > s ? after - 1 : Math.min(n - 1, s + 15) } };
}

/** The two blocks in the shape mastery-wheel.js draws. `labels`: { reasoning: [inner, outer], scholars: [inner, outer] }. */
export function wheelBlocks(rows, style, labels) {
  const r = wheelBlockRanges(rows);
  if (!r) return null;
  return {
    style: BLOCK_STYLES.includes(style) ? style : "tint",
    groups: [
      { key: "reasoning", ...r.reasoning, color: "#4fc3b0", tint: "#1f5557", lightTint: "#33737a", lightColor: "#a5e3d8", inner: labels.reasoning[0], outer: labels.reasoning[1] },
      { key: "scholars", ...r.scholars, color: "#d9a93f", tint: "#5c4a22", lightTint: "#5c4a22", lightColor: "#d9a93f", inner: labels.scholars[0], outer: labels.scholars[1] },
    ],
  };
}

/** The group a slice sits in (and whether it is in its lighter part), or null. */
export function blockOfSlice(blocks, i) {
  const g = blocks?.groups.find((x) => i >= x.from && i <= x.to);
  return g ? { group: g, light: !!g.light && i >= g.light[0] && i <= g.light[1] } : null;
}

/** The radii a style needs, out of the wheel's own outer radius: the hub (rInner) never moves. */
export function blockRadii(blocks, rInner, rOuter) {
  const style = blocks?.style;
  const outer = style === "band" ? rOuter - 30 : style === "bracket" ? rOuter - 26 : rOuter;
  const slice0 = style === "tint" || style === "ring" ? rInner + 17 : rInner;
  return { rOuter: outer, slice0 };
}
