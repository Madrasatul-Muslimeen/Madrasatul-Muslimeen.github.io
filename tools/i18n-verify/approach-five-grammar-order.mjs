// Approach 5 is Grammar (the Owner's choice, PCF J145, 5 Dec 2026).
// The ids are permanent: approach_05 stays Arabic Writing and approach_06 stays Grammar.
// Only the built-in ORDER swaps, which reaches new tenants and unedited copies; a live
// tenant keeps its own stored order and changes it with the app's own Approach move.
// Run: node tools/i18n-verify/approach-five-grammar-order.mjs [--mutate=<name>]
import fs from "node:fs";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const CAT = "app/js/catalogue-data.js", BN = "app/js/i18n/bn.js";
const MUT = {
  oldorder: [CAT, '{ id: "approach_06", order: 5, section: 1,', '{ id: "approach_06", order: 6, section: 1,'],
  writingstill5: [CAT, '{ id: "approach_05", order: 6, section: 1,', '{ id: "approach_05", order: 5, section: 1,'],
  idswap: [CAT, '{ id: "approach_06", order: 5, section: 1, name: nameLang("Language Learning (Basic Grammar)"', '{ id: "approach_06", order: 5, section: 1, name: nameLang("Arabic Writing"'],
  glossold: [CAT, "it lives in QuranRevival as Approach #5.", "it lives in QuranRevival as Approach #6."],
  bnnew: [BN, '"Detailed Arabic language study. Basic Grammar is NOT here -- it lives in QuranRevival as Approach #5.":', '"Detailed Arabic language study. Basic Grammar is NOT here -- it lives in QuranRevival as Approach #9.":'],
  bnolddropped: [BN, '"Detailed Arabic language study. Basic Grammar is NOT here -- it lives in QuranRevival as Approach #6.":', '"Detailed Arabic language study (gone).":'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const src = { [CAT]: fs.readFileSync(CAT, "utf8"), [BN]: fs.readFileSync(BN, "utf8") };
if (MUTATE) {
  const [f, a, b] = MUT[MUTATE];
  if (src[f].split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
  src[f] = src[f].replace(a, b);
}
let pass = 0, fail = 0;
const check = (n, ok) => { if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n}`); } };

// Load the real templates from the (possibly mutated) source.
const tmp = `/tmp/approach-five-${process.pid}.mjs`;
fs.writeFileSync(tmp, src[CAT].replace(/^import .*$/gm, (l) => l.replace(/from\s+"\.\/(.*?)"/, (m, p) => `from "${new URL(`../../app/js/${p}`, import.meta.url).href}"`)));
let C;
try { C = await import(`${tmp}?${Date.now()}`); } finally { fs.unlinkSync(tmp); }
const T = C.APPROACH_TEMPLATES || [];
const by = Object.fromEntries(T.map((t) => [t.id, t]));
const nm = (t) => (t && t.name && (t.name.en || t.name)) || "";
check("approach_06 (Grammar) is order 5", by.approach_06 && by.approach_06.order === 5);
check("approach_05 (Arabic Writing) is order 6", by.approach_05 && by.approach_05.order === 6);
check("ids keep their names: approach_05 is Arabic Writing, approach_06 is Basic Grammar",
  /^Arabic Writing$/.test(nm(by.approach_05)) && /Basic Grammar/.test(nm(by.approach_06)));
const sec1 = T.filter((t) => t.section === 1).sort((a, b) => a.order - b.order).map((t) => t.id);
check("section 1 in order reads 01 02 03 04 06 05", sec1.join(" ") === "approach_01 approach_02 approach_03 approach_04 approach_06 approach_05");
const orders = T.map((t) => t.order);
check("no two Approaches share an order", new Set(orders).size === orders.length);
check("the Advanced Arabic gloss points to Approach #5", src[CAT].includes("it lives in QuranRevival as Approach #5.\"") && !src[CAT].includes("Approach #6.\""));
check("Bangla has the new #5 gloss line", src[BN].includes('it lives in QuranRevival as Approach #5.":\n    "বিস্তারিত আরবি ভাষা অধ্যয়ন। মৌলিক ব্যাকরণ এখানে নেই — সেটি কুরআনরিভাইভালে ৫ নং পদ্ধতি হিসেবে আছে।"'));
check("Bangla keeps the old #6 gloss line (a stored copy still translates)", src[BN].includes('it lives in QuranRevival as Approach #6.":'));

console.log(`\n==== Approach 5 is Grammar: ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
