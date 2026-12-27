// The Owner, 30 Nov 2026 (QR Lead 47L): Aʿūdhu billāh and the Basmalah as blocks at the start of every sūrah. This is the PURE half: which blocks open
// which sūrah, that the block data is bound back to the real data it copies, and how the Mushaf's lines get the opening. Run from the repository root.
//   node tools/i18n-verify/opening-blocks.mjs [--mutate=NAME]
//   --mutate=tawbah     At-Tawbah is given a Basmalah block                              -> "At-Tawbah has Aʿūdhu alone" FAILS
//   --mutate=fatiha     Al-Fātiḥah is given a Basmalah block                              -> "Al-Fātiḥah has Aʿūdhu alone" FAILS
//   --mutate=copy       the Basmalah block's first translation drifts from 1:1            -> "the Basmalah block is a faithful copy of 1:1" FAILS
//   --mutate=count      an Aʿūdhu root count drifts from the corpus                       -> "the Aʿūdhu root counts are the corpus' own" FAILS
//   --mutate=endmarker  the Basmalah block's Tajweed text gets 1:1's āyah-end marker back  -> "the Basmalah block ... no āyah-end marker" FAILS
//   --mutate=lines      the Mushaf transform leaves the lines as they were                -> "a banner + Basmalah line becomes ONE opening line" FAILS
//   --mutate=split      a page that starts with a Basmalah (banner on the page before) keeps a bare Basmalah -> "a page that starts with the Basmalah ..." FAILS
//   --mutate=sixteen    a banner that ends a page still gets an Aʿūdhu line under it   -> "a banner that ends a page gets no 16th line" FAILS
//   --mutate=solo       a sūrah with no Basmalah line gets no Aʿūdhu line                  -> "a sūrah with no Basmalah line gets an Aʿūdhu-only line" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const FILE = "app/js/opening-blocks.js";
const MUT = {
  tawbah: ["return n === 1 || n === 9 ?", "return n === 1 ?"],
  fatiha: ["return n === 1 || n === 9 ?", "return n === 9 ?"],
  copy: ["\"en\": \"In the name of Allah, the Entirely Merciful, the Especially Merciful.\"", "\"en\": \"In the name of Allah, the Entirely Merciful, the Especially Merciful!\""],
  count: ["\"rootCount\": 88", "\"rootCount\": 89"],
  endmarker: ["مِ\",\n \"translations\"", "مِ <span class=end>١</span>\",\n \"translations\""],
  split: ["    if (line?.type === \"basmallah\" && lines[i - 1]?.type !== \"surah_name\") {", "    if (false) {"],
  sixteen: ["    else if (!next && Number(line.surah) !== 1 && Number(line.surah) !== 9) continue;", "    else if (false) continue;"],
  lines: ["    if (next?.type === \"basmallah\") { out.push({ type: \"opening\", audhu: true, basmalah: true, surah: line.surah }); i++; }", "    if (false) { i++; }"],
  solo: ["    else out.push({ type: \"opening\", audhu: true, basmalah: false, surah: line.surah });", "    else {}"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let src = fs.readFileSync(FILE, "utf8");
if (MUTATE) { const [a, b] = MUT[MUTATE]; if (src.split(a).length !== 2) throw new Error(`anchor missing or not unique: ${MUTATE}`); src = src.split(a).join(b); }
const tmp = `/tmp/ob-${process.pid}.mjs`; fs.writeFileSync(tmp, src);
const M = await import(tmp);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

check("a sūrah in the middle has both blocks, Aʿūdhu first", same(M.openingBlockIds(2), ["taawwudh", "basmalah"]) && same(M.openingBlockIds(114), ["taawwudh", "basmalah"]), JSON.stringify([M.openingBlockIds(2), M.openingBlockIds(114)]));
check("At-Tawbah has Aʿūdhu alone (it has no Basmalah)", same(M.openingBlockIds(9), ["taawwudh"]), JSON.stringify(M.openingBlockIds(9)));
check("Al-Fātiḥah has Aʿūdhu alone (its own āyah 1 is the Basmalah)", same(M.openingBlockIds(1), ["taawwudh"]), JSON.stringify(M.openingBlockIds(1)));

// bind the copy back to its source of truth
const s1 = JSON.parse(fs.readFileSync("tools/quran-data-pull/output/surahs/surah_001.json", "utf8")).ayahs[0];
const B = M.BASMALAH_AYAH;
check("the Basmalah block is a faithful copy of 1:1 (text, Tajweed text, both translations, every word with its root and count)",
  B.uthmaniText === s1.uthmaniText.replace(/^﻿/, "") && B.tajweedText === s1.tajweedText.replace(/\s*<span class=end>[^<]*<\/span>$/, "") && B.translations.en === s1.translations.en && B.translations.bn === s1.translations.bn
  && B.words.length === s1.words.length && s1.words.every((w, i) => B.words[i].arabic === w.arabic && B.words[i].translation.en === w.translation.en && B.words[i].translation.bn === w.translation.bn
    && B.words[i].morphology.root === w.morphology.root && B.words[i].morphology.rootCount === w.morphology.rootCount),
  "differs from surah_001.json ayah 1");
check("the Basmalah block's Tajweed text has no āyah-end marker (the block is unnumbered, so Tajweed must not number it), and 1:1 itself does end with one (positive control)", !/class=end/.test(B.tajweedText) && /class=end/.test(s1.tajweedText), JSON.stringify(B.tajweedText.slice(-60)));
check("neither block carries a number (they are not āyāt of the sūrah)", M.AUDHU_AYAH.displayAyah === null && M.BASMALAH_AYAH.displayAyah === null && M.AUDHU_AYAH.ayah === 0 && M.BASMALAH_AYAH.ayah === 0);
check("the Arabic constants are the blocks' own text, and the Mushaf's Basmalah is the data's own spelling", M.AUDHU_AYAH.uthmaniText === M.AUDHU_AR && M.BASMALAH_AR === B.uthmaniText && M.BASMALAH_AR === s1.uthmaniText.replace(/^\ufeff/, ""));

// the Aʿūdhu root counts are the corpus' own: read each root's count off the first word in the data that has it
const want = { "عوذ": null, "شطن": null, "رجم": null, "اله": null };
for (let n = 1; n <= 114 && Object.values(want).some((v) => v === null); n++) {
  const d = JSON.parse(fs.readFileSync(`tools/quran-data-pull/output/surahs/surah_${String(n).padStart(3, "0")}.json`, "utf8"));
  for (const a of d.ayahs) for (const w of a.words ?? []) { const r = w.morphology?.root; if (r in want && want[r] === null) want[r] = w.morphology.rootCount; }
}
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
const mine = sorted(Object.fromEntries(M.AUDHU_AYAH.words.filter((w) => w.morphology.root).map((w) => [w.morphology.root, w.morphology.rootCount])));
check("the Aʿūdhu root counts are the corpus' own", same(mine, sorted(want)) && Object.values(want).every((v) => v > 0), JSON.stringify({ mine, want }));
check("the Aʿūdhu block has five words, each with an English and a Bangla meaning", M.AUDHU_AYAH.words.length === 5 && M.AUDHU_AYAH.words.every((w) => w.translation.en && w.translation.bn && w.arabic && w.transliteration) && !!M.AUDHU_AYAH.translations.en && !!M.AUDHU_AYAH.translations.bn);

// the Mushaf transform
const banner = (n) => ({ type: "surah_name", surah: n });
const L = [{ type: "text", words: [] }, banner(2), { type: "basmallah" }, { type: "text", words: [1] }, banner(9), { type: "text", words: [2] }];
const frozen = JSON.stringify(L);
const out = M.withOpeningMushafLines(L);
check("a banner + Basmalah line becomes ONE opening line holding both", same(out.map((l) => l.type), ["text", "surah_name", "opening", "text", "surah_name", "opening", "text"]) && out[2].audhu === true && out[2].basmalah === true && !out.some((l) => l.type === "basmallah"), JSON.stringify(out.map((l) => l.type)));
check("a sūrah with no Basmalah line gets an Aʿūdhu-only line after its banner", out[5].type === "opening" && out[5].audhu === true && out[5].basmalah === false && out[5].surah === 9, JSON.stringify(out[5]));
check("lines without a banner are untouched and the input is not changed", JSON.stringify(L) === frozen && same(M.withOpeningMushafLines([{ type: "text" }]), [{ type: "text" }]));
// The Owner, 27 Dec 2026 (page 453, Surah Sad): the banner ends one page and the Basmalah starts the next (18 sūrahs in this Mushaf).
const endPage = M.withOpeningMushafLines([{ type: "text", words: [{ loc: "37:182:1" }] }, banner(38)]);
check("a banner that ends a page gets no 16th line (its opening starts the next page)", same(endPage.map((l) => l.type), ["text", "surah_name"]), JSON.stringify(endPage.map((l) => l.type)));
const nextPage = M.withOpeningMushafLines([{ type: "basmallah" }, { type: "text", words: [{ loc: "38:1:1" }] }]);
check("a page that starts with the Basmalah (banner on the page before) gets ONE opening line holding both, for the sūrah that follows", same(nextPage.map((l) => l.type), ["opening", "text"]) && nextPage[0].audhu === true && nextPage[0].basmalah === true && nextPage[0].surah === "38", JSON.stringify(nextPage[0]));
const tawbahEnd = M.withOpeningMushafLines([{ type: "text" }, banner(9)]);
check("At-Tawbah and Al-Fātiḥah keep their Aʿūdhu-only line after the banner", tawbahEnd[2]?.type === "opening" && tawbahEnd[2].basmalah === false && M.withOpeningMushafLines([banner(1)])[1]?.basmalah === false);
// The whole Mushaf: every sūrah opens with ONE line holding Aʿūdhu and the Basmalah (Al-Fātiḥah and At-Tawbah: Aʿūdhu alone), as One Ayah view does.
const pages = JSON.parse(fs.readFileSync("mushaf/mushaf-madani-v2.json", "utf8"));
const opens = {}; let bareBasm = 0;
for (const p of Object.keys(pages)) for (const l of M.withOpeningMushafLines(pages[p])) { if (l.type === "basmallah") bareBasm++; if (l.type === "opening") (opens[l.surah] ||= []).push(l.basmalah ? "both" : "solo"); }
const wrongStart = []; for (let n = 1; n <= 114; n++) if ((opens[n] || []).join() !== (n === 1 || n === 9 ? "solo" : "both")) wrongStart.push(`${n}:${(opens[n] || []).join("/")}`);
check("the whole Mushaf: all 114 sūrahs open with Aʿūdhu and the Basmalah (Al-Fātiḥah, At-Tawbah: Aʿūdhu alone), no bare Basmalah line", !wrongStart.length && bareBasm === 0, JSON.stringify({ wrongStart, bareBasm }));
check("positive control: the transform returns a new array", out !== L && out.length === 7);
console.log(`\n==== Aʿūdhu and Basmalah blocks (pure)${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
fs.unlinkSync(tmp);
process.exit(fail ? 1 : 0);
