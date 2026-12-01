// Continue strip, option A (the Owner, 1 Dec 2026): ONE chip per OTHER module, newest place, with the place's name.
// Pure + source reads. Run from the repository root:  node tools/i18n-verify/continue-strip-one-per-module.mjs [--mutate=NAME]
//   --mutate=nodedupe   every entry gets a chip             -> "one chip per module" FAILS
//   --mutate=keepown    the current module is not left out   -> "the module the reader is on gets no chip" FAILS
//   --mutate=oldest     the OLDEST entry per module wins     -> "the newest place in each module" FAILS
//   --mutate=nolabel    the stored place name is not stored  -> "touchResume stores the place name" FAILS
//   --mutate=nopass     topic-study does not hand its label  -> "topic-study stores the place name when a topic opens" FAILS
//   --mutate=nopassr    routine-study does not hand its label-> "routine-study stores the place name when a routine opens" FAILS
//   --mutate=nolabelread another module's label is ignored   -> "another module's chip shows the name stored with its entry" FAILS
//   --mutate=cap5       the page reads only 5 entries first  -> "the page reads past 5 entries so one busy module cannot hide the rest" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const CS = "app/js/continue-strip.js", BM = "app/js/bookmarks.js", TS = "app/js/topic-study.js", RS = "app/js/routine-study.js";
const MUT = {
  nodedupe: [CS, "if (!e || !e.moduleId || e.moduleId === currentModuleId || seen.has(e.moduleId)) continue;", "if (!e || !e.moduleId || e.moduleId === currentModuleId) continue;"],
  keepown: [CS, "e.moduleId === currentModuleId || seen.has", "false || seen.has"],
  oldest: [CS, "for (const e of entries ?? []) {", "for (const e of [...(entries ?? [])].reverse()) {"],
  nolabel: [BM, 'if (typeof label === "string" && label.trim()) entry.label = label.trim().slice(0, 80);', ""],
  nopass: [TS, "label: langText(node.name, getAppLang(), node.id),\n        });", "});"],
  nopassr: [RS, "label: langText(node.name, getAppLang(), node.id),\n      });", "});"],
  nolabelread: [TS, ": (e.label || null) };", ": null };"],
  cap5: [TS, "recentResumeEntries(bookmarksDoc, 50)", "recentResumeEntries(bookmarksDoc, 5)"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const read = (f) => {
  let src = fs.readFileSync(f, "utf8");
  if (MUTATE && MUT[MUTATE][0] === f) {
    const [, a, b] = MUT[MUTATE];
    if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
    src = src.split(a).join(b);
  }
  return src;
};
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const tmp = "app/js/_mut-continue-strip.js";
fs.writeFileSync(tmp, read(CS));
let M;
try { M = await import(`../../${tmp}`); } finally { fs.unlinkSync(tmp); }
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const E = [
  { moduleId: "hadith", subjectId: "h1", subjectLabel: "Fiqh", updatedAt: "5" },
  { moduleId: "hadith", subjectId: "h2", subjectLabel: "Salah", updatedAt: "4" },
  { moduleId: "arabic", subjectId: "a1", subjectLabel: "Nahw", updatedAt: "3" },
  { moduleId: "hadith", subjectId: "h3", subjectLabel: "Old", updatedAt: "2" },
  { moduleId: "ldog", subjectId: "l1", updatedAt: "1" },
];
const ids = (x) => x.map((e) => e.subjectId).join(",");
check("one chip per module", ids(M.onePerModule(E)) === "h1,a1,l1", ids(M.onePerModule(E)));
check("the newest place in each module", M.onePerModule(E)[0].subjectId === "h1");
check("the module the reader is on gets no chip", ids(M.onePerModule(E, "hadith")) === "a1,l1", ids(M.onePerModule(E, "hadith")));
const html = M.renderContinueStrip(E, { currentModuleId: "hadith" });
check("one <a> per other module", (html.match(/<a /g) || []).length === 2, html);
check("a chip names its place (Arabic — Nahw)", /Arabic — Nahw/.test(html), html);
check("an older entry with no stored name still shows the module name", /Continue: Learn Deen On-the-Go/.test(html) && !/On-the-Go —/.test(html), html);
check("no entries, no strip", M.renderContinueStrip([], {}) === "" && M.renderContinueStrip(undefined) === "");
check("a name with markup is escaped", !/<script/.test(M.renderContinueStrip([{ moduleId: "arabic", subjectId: "x", subjectLabel: "<script>x</script>" }])));
check("touchResume stores the place name", /entry\.label = label\.trim\(\)/.test(read(BM)));
check("topic-study stores the place name when a topic opens", /touchResume\(db, \{[\s\S]{0,400}label: langText\(node\.name/.test(read(TS)));
check("routine-study stores the place name when a routine opens", /touchResume\(db, \{[\s\S]{0,400}label: langText\(node\.name/.test(read(RS)));
check("another module's chip shows the name stored with its entry", /: \(e\.label \|\| null\) \}/.test(read(TS)) && /: \(e\.label \|\| null\) \}/.test(read(RS)));
check("the page reads past 5 entries so one busy module cannot hide the rest", /recentResumeEntries\(bookmarksDoc, 50\)/.test(read(TS)) && /recentResumeEntries\(bookmarksDoc, 50\)/.test(read(RS)));
console.log(`\n==== Continue strip, one chip per other module${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
