// The Owner, 31 Dec 2026 (10. Dua Memorising: "a list of Dua that are clear to identify and user can select to memorise and track");
// 2 Jan 2027: "All 64". app/js/quran-duas.js and its place on the Approach Card, read from source (no browser).
//   node tools/i18n-verify/quran-duas.mjs [--mutate=NAME]
//   --mutate=drop      one du'ā is missing                       -> "all 64" FAILS
//   --mutate=order     two du'ās swap places                     -> "muṣḥaf order" FAILS
//   --mutate=badref    a reference past its sūrah's end           -> "every reference is a real āyah" FAILS
//   --mutate=anycard   the list shows on every Approach           -> "only on Dua Memorising" FAILS
//   --mutate=nounit    choosing one no longer moves the unit      -> "choosing one makes it the Study Unit" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  drop: ["data", '  [2, 201, 201, "Rabbanā ātinā fi d-dunyā ḥasanah"],\n', ""],
  order: ["data", '  [2, 201, 201, "Rabbanā ātinā fi d-dunyā ḥasanah"],\n  [2, 250, 250,', '  [2, 250, 250, "X"],\n  [2, 201, 201, "Rabbanā ātinā fi d-dunyā ḥasanah"],\n  [2, 999, 250,'],
  badref: ["data", '  [2, 201, 201,', '  [2, 201, 287,'],
  anycard: ["card", 'const duaRow = a.templateId !== "approach_09" || s.unit ? ""', 'const duaRow = s.unit ? ""'],
  nounit: ["page", 'unitTypeSelect.value = value.type; unitTypeSelect.dispatchEvent(ev);', "void ev;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const files = { data: "app/js/quran-duas.js", card: "app/js/approach-card.js", page: "app/quranrevival.html" };
const src = Object.fromEntries(Object.entries(files).map(([k, f]) => [k, fs.readFileSync(f, "utf8")]));
if (MUTATE) { const [w, a, b] = MUT[MUTATE]; if (src[w].split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); src[w] = src[w].replace(a, b); }
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const { QURAN_DUAS, duaUnit, duaForUnitKey } = await import(`data:text/javascript;base64,${Buffer.from(src.data).toString("base64")}`);

// The list the Owner checked (31 Dec 2026), as sūrah:āyah, in its order.
const CHECKED = "1:5-7 2:126 2:127-128 2:129 2:201 2:250 2:285 2:286 3:8 3:9 3:16 3:26-27 3:38 3:53 3:147 3:191-194 4:75 5:83 5:114 7:23 7:47 7:89 7:126 7:151 7:155-156 9:129 10:85-86 11:47 12:101 14:35 14:38 14:40-41 17:24 17:80 18:10 20:25-28 20:114 21:83 21:87 21:89 23:29 23:93-94 23:97-98 23:109 23:118 25:65-66 25:74 26:83-87 26:169 27:19 28:16 28:21 28:24 29:30 37:100 40:7-9 46:15 59:10 60:4-5 66:8 66:11 71:28 113:1-5 114:1-6".split(" ");
const refOf = (d) => `${d.surah}:${d.from}${d.to !== d.from ? `-${d.to}` : ""}`;
check("all 64 du'ās of the list the Owner checked, numbered 1 to 64, with 9:129, Sūrah 113 and Sūrah 114", QURAN_DUAS.length === 64 && QURAN_DUAS.every((d, i) => d.n === i + 1) && ["9:129", "113:1-5", "114:1-6"].every((r) => QURAN_DUAS.some((d) => refOf(d) === r)), `${QURAN_DUAS.length}`);
check("muṣḥaf order, and the same references as the checked list", JSON.stringify(QURAN_DUAS.map(refOf)) === JSON.stringify(CHECKED) && QURAN_DUAS.every((d, i) => i === 0 || d.surah > QURAN_DUAS[i - 1].surah || (d.surah === QURAN_DUAS[i - 1].surah && d.from > QURAN_DUAS[i - 1].to)));
const index = JSON.parse(fs.readFileSync("tools/quran-data-pull/output/surah-index.json", "utf8"));
const rows = Array.isArray(index) ? index : index.surahs ?? Object.values(index);
const count = new Map(rows.map((r) => [Number(r.surahNumber ?? r.number), Number(r.ayahCount ?? r.numberOfAyahs)]));
check("every reference is a real āyah of the app's own Qur'an text", count.size === 114 && QURAN_DUAS.every((d) => d.from >= 1 && d.from <= d.to && d.to <= count.get(d.surah)), JSON.stringify(QURAN_DUAS.filter((d) => !(d.to <= count.get(d.surah))).map(refOf)));
check("each has its opening words to find it by", QURAN_DUAS.every((d) => typeof d.opening === "string" && d.opening.trim().length > 3));
check("the Study Unit: one āyah as an Ayah unit, several as a Range, with the app's own keys, and found again from the key",
  duaUnit(QURAN_DUAS.find((d) => refOf(d) === "17:24")).unitKey === "ayah:17:24" && duaUnit(QURAN_DUAS.find((d) => refOf(d) === "3:191-194")).unitKey === "range:3:191-194"
  && duaForUnitKey("range:3:191-194")?.n === 16 && duaForUnitKey("ayah:17:24")?.n === 33 && duaForUnitKey("ayah:17:25") === null);
check("only on Dua Memorising (approach_09), only where the card can change its unit, after Choose a Unit",
  src.card.includes('const duaRow = a.templateId !== "approach_09" || s.unit ? ""') && src.card.includes("${unitRow}${duaRow}<div"));
check("choosing one makes it the Study Unit: the card asks the page (pickdua), which loads the sūrah and sets the unit as a reader's own pick",
  /if \(e\.target\.matches\("\[data-ac-dua\]"\)\)[\s\S]{0,300}host\.act\("pickdua", \{ info: info\(\), approachId: s\.id, value: duaUnit\(d\) \}\)/.test(src.card)
  && /if \(name === "pickdua" && value[\s\S]{0,400}await loadSurah\(\);[\s\S]{0,200}ev\.byReader = true;\s*unitTypeSelect\.value = value\.type; unitTypeSelect\.dispatchEvent\(ev\);/.test(src.page));
const bn = fs.readFileSync("app/js/i18n/bn.js", "utf8");
check("Bangla for the list's label", bn.includes(`"Choose a du'ā of the Qur'an": "`) && bn.includes('"Choose…": "'));
check("the list works offline (offline-files.json carries quran-duas.js)", /"quran-duas\.js",\d+/.test(fs.readFileSync("app/offline-files.json", "utf8")));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
