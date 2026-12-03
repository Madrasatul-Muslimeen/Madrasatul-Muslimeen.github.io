// The Owner, 4 Dec 2026 (Aʿūdhu Word card, "Choice A"): AUDHU_WORD_PLACES says, for each word of Aʿūdhu billāh, the FIRST place the same word (same letters; vowel marks and case endings
// aside) is found in the Qur'an. This check reads every sūrah file and re-derives that, so a wrong table fails by name. Run from the repository root:  node tools/i18n-verify/opening-word-places.mjs [--mutate=lastplace]
//   --mutate=lastplace  the table points at a LATER place for the last word  -> "is the FIRST place" FAILS
import fs from "node:fs";
import { AUDHU_AYAH, AUDHU_WORD_PLACES } from "../../app/js/opening-blocks.js";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const norm = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ٱ/g, "ا").replace(/ـ/g, "");
const places = JSON.parse(JSON.stringify(AUDHU_WORD_PLACES));
if (MUTATE === "lastplace") places[5] = { surah: 3, ayah: 36, position: 24 + 999 }; // a position that is not even there
const words = AUDHU_AYAH.words;
const surah = {};
const get = (n) => (surah[n] ??= JSON.parse(fs.readFileSync(`tools/quran-data-pull/output/surahs/surah_${String(n).padStart(3, "0")}.json`, "utf8")));
check("POSITIVE CONTROL: Aʿūdhu has five words and the table has five places", words.length === 5 && Object.keys(places).length === 5);
for (const w of words) {
  const pl = places[w.position];
  const want = norm(w.arabic);
  const at = pl && get(pl.surah).ayahs.find((a) => a.ayah === pl.ayah)?.words?.find((x) => x.position === pl.position);
  check(`word ${w.position} (${w.arabic}): the place ${pl ? `${pl.surah}:${pl.ayah}:${pl.position}` : "(none)"} holds the same letters`, !!at && norm(at.arabic) === want, at ? at.arabic : "no such word");
  let first = null;
  outer: for (let n = 1; n <= 114; n++) for (const a of get(n).ayahs) for (const x of a.words ?? []) if (norm(x.arabic) === want) { first = { surah: n, ayah: a.ayah, position: x.position }; break outer; }
  check(`word ${w.position} (${w.arabic}): it is the FIRST place in the Qur'an (${first ? `${first.surah}:${first.ayah}:${first.position}` : "none"})`, !!pl && !!first && pl.surah === first.surah && pl.ayah === first.ayah && pl.position === first.position, JSON.stringify({ pl, first }));
}
console.log(`==== Aʿūdhu word places (4 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
