// The Owner, 3 Dec 2026 (Image 3): some Bangla āyāt printed "নিꦣ2503;দশাবলী" (a character reference with its "&" lost). repairBanglaText() decodes it.
// Pure; run from the repository root:  node tools/i18n-verify/bn-text-repair.mjs [--mutate=NAME]
//   --mutate=nodecode     the repair does nothing                         -> the decode checks FAIL
//   --mutate=anychar      any code point is produced, not just Bengali    -> "only Bengali" FAILS
//   --mutate=noload       the sūrah data is not repaired when loaded      -> "wired into getSurah" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MOD = "app/js/bn-text-repair.js", LOAD = "app/js/quran-data.js";
const MUT = {
  nodecode: [MOD, "  return text\n    .replace(REF,", "  return text;\n  return text\n    .replace(REF,"],
  anychar: [MOD, "return ALLOWED.test(ch) ? ch : null;", "return ch;"],
  noload: [LOAD, ".then(repairSurahBangla).then(applyEnglish)", ".then(applyEnglish)"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const read = (f) => { let s = fs.readFileSync(f, "utf8"); if (MUTATE && MUT[MUTATE][0] === f) { const [, a, b] = MUT[MUTATE]; if (s.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); s = s.replace(a, b); } return s; };
const { repairBanglaText, repairSurahBangla } = await import(`data:text/javascript;base64,${Buffer.from(read(MOD)).toString("base64")}`);
const ENT = /\d{3,4};|\?\d{3};|&#|[\u0360-\u0362]|[^\u0000-\u007F\u0964\u0965\u0980-\u09FF\s\u2000-\u206F]/;
check("16:44's broken reference is decoded (no number, no stray character left; the vowel sign ে is in)", (() => { const t = repairBanglaText("প্রেরণ করেছিলাম তাদেরকে নিꦣ2503;দশাবলী ও"); return !ENT.test(t) && t.includes("ে") && t.includes("দশাবলী ও"); })());
check("the three spellings seen in the data all decode: 'ꦣ2453;' → ক, 'ߦ#2468;' → ত, '&#2478;' → ম", repairBanglaText("কতৃꦣ2453;") === "কতৃক" && repairBanglaText("চিহিߦ#2468;") === "চিহিত" && repairBanglaText("পরিশ্র&#2478;") === "পরিশ্রম");
check("the \"?482;\" spelling decodes with its lost 2 ('প্রজ্জ?482;িত' → প্রজ্জলিত) and the stray combining mark of 3:33 goes", repairBanglaText("প্রজ্জ?482;িত") === "প্রজ্জ\u09B2িত" && repairBanglaText("(আঃ)\u0360ও") === "(আঃ)ও");
check("30:18's \"ߦ#2404;\" becomes the full stop it was, and 20:59's lone foreign character becomes a space", repairBanglaText("মধ্যাহেߦ#2404; নভো") === "মধ্যাহে\u0964 নভো" && repairBanglaText("পূর্বাহেߠলোকজন") === "পূর্বাহে লোকজন");
check("plain text, ordinary numbers and verse numbers are left exactly as they are", ["আল্লাহ তোমাদের", "২৫০৩ সাল", "see 2503 and (2:255);", ""].every((x) => repairBanglaText(x) === x));
check("only Bengali characters are ever produced: a reference to a Latin letter (&#65;) is left as written", repairBanglaText("a &#2065; b") === "a &#2065; b" && repairBanglaText("x&#0065;y") === "x&#0065;y");
check("repairSurahBangla fixes translations.bn on every āyah and leaves English untouched", (() => { const s = { ayahs: [{ ayah: 1, translations: { en: "x 2503;", bn: "নিꦣ2503;দ" } }, { ayah: 2, translations: { en: "y" } }] }; repairSurahBangla(s); return !ENT.test(s.ayahs[0].translations.bn) && s.ayahs[0].translations.en === "x 2503;" && s.ayahs[1].translations.en === "y"; })());
// the real data: every sūrah file, after repair, has no stray reference left, and the repair changed exactly the āyāt that were broken
const dir = "tools/quran-data-pull/output/surahs";
let broken = 0, left = [];
for (const f of fs.readdirSync(dir).filter((x) => /^surah_\d+\.json$/.test(x))) {
  const d = JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"));
  for (const a of d.ayahs) { const bn = a.translations?.bn; if (typeof bn !== "string") continue; if (ENT.test(bn)) broken++; const fixed = repairBanglaText(bn); if (ENT.test(fixed)) left.push(`${f}:${a.ayah}`); }
}
check("POSITIVE CONTROL: the packaged data really does contain broken references (so the next check can fail)", broken >= 40, String(broken));
check("after repair no packaged Bangla āyah has a stray reference or foreign character left", left.length === 0, left.slice(0, 5).join(", "));
check("wired into getSurah: the sūrah data is repaired when it is loaded", /\.then\(repairSurahBangla\)\.then\(applyEnglish\)/.test(read(LOAD)) && /import \{ repairSurahBangla \} from "\.\/bn-text-repair\.js"/.test(read(LOAD)));
console.log(`\n==== Bangla text repair (3 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
