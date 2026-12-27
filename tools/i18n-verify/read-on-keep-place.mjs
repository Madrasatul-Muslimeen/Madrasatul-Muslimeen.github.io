// Read on off keeps the reader's place (the Owner, 27 Dec 2026: "When 'Read on' is unselected, the screen moves to the beginning
// of the page, it should stay and show on the same Ayah/ screen. Fix."). Runs the page's own setReadOn() and meaningTopKey(),
// cut out of app/quranrevival.html, against a small stand-in for the page. No browser.
// Run: node tools/i18n-verify/read-on-keep-place.mjs [--mutate=<name>] (each mutation must fail a check by name)
import fs from "node:fs";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PAGE = "app/quranrevival.html";
const MUT = {
  ayahonly: ["if (ks >= 1 && ks <= 114 && ka >= 1) {", "if (ks === currentSurahNum && ka >= 1 && currentUnitType === \"ayah\") {"],
  boxtop: ["const top = Math.max(root ? root.getBoundingClientRect().top : 0, 0);", "const top = root ? root.getBoundingClientRect().top : 0;"],
  nosurah: ["if (ks !== currentSurahNum) { currentSurahNum = ks; surahSelect.value = String(ks); await loadSurah(); }", ""],
  guess: ["keepKey = meaningTopKey({ strict: true }) ?? (currentSurahNum && currentAyahNum ? `${currentSurahNum}:${currentAyahNum}` : null);", "keepKey = meaningTopKey();"],
  onlost: ["if (currentSurahNum) keepKey = `${currentSurahNum}:${currentAyahNum}`;", "keepKey = null;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let src = fs.readFileSync(PAGE, "utf8");
if (MUTATE) {
  const [a, b] = MUT[MUTATE];
  if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
  src = src.replace(a, b);
}
let pass = 0, fail = 0;
const check = (n, ok) => { if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n}`); } };

/** The whole text of `head` … its matching close brace. */
function cut(head) {
  const i = src.indexOf(head);
  if (i < 0) throw new Error(`not found: ${head}`);
  let depth = 0;
  for (let j = src.indexOf(") {", i) + 2; j < src.length; j++) {
    if (src[j] === "{") depth++;
    else if (src[j] === "}" && --depth === 0) return src.slice(i, j + 1);
  }
  throw new Error(`unclosed: ${head}`);
}
const code = `${cut("function meaningTopKey(")}\n${cut("async function setReadOn(goingOn) {")}\nreturn { meaningTopKey, setReadOn, get: () => ({ currentSurahNum, currentAyahNum, currentUnitType, readMeaningOn, meaningFocusKey, loads }) };`;

function page({ surah = 17, ayah = 1, unit = "page", rootTop = 120, rows, on = true }) {
  const items = rows.map(([key, bottom, top = bottom - 100]) => ({ dataset: { meaningKey: key }, getBoundingClientRect: () => ({ bottom, top }) }));
  const env = {
    currentSurahNum: surah, currentAyahNum: ayah, currentUnitType: unit, readMeaningOn: on, meaningFocusKey: null, loads: [],
    currentSurahData: { ayahs: Array.from({ length: 286 }, (_, k) => ({ ayah: k + 1 })) },
  };
  const make = new Function("env", `
    let { currentSurahNum, currentAyahNum, currentUnitType, readMeaningOn, meaningFocusKey, loads, currentSurahData } = env;
    const mushafToggle = { checked: false };
    const surahSelect = { value: "" }, unitTypeSelect = { value: "" };
    const pageViewContainer = { querySelectorAll: () => env.items };
    const meaningScroller = () => ({ getBoundingClientRect: () => ({ top: env.rootTop }) });
    const loadSurah = async () => { loads.push(currentSurahNum); currentAyahNum = 1; };
    const setAyahNum = (n) => { currentAyahNum = n; };
    const syncAyahSelect = () => {}, updateUnitControlsVisibility = () => {}, paintReadOnSwitch = () => {}, paintReadMeaningBtn = () => {}, renderStudyScreen = () => {};
    const READ_MEANING_KEY = "k"; const innerHeight = 800;
    const localStorage = { setItem() {} };
    ${code}`);
  env.items = items;
  env.rootTop = rootTop;
  return make(env);
}

// Read on off on a page / range / juz unit: back on the āyah at the top of the screen, not the unit's first āyah.
let p = page({ unit: "page", rows: [["17:67", 100], ["17:68", 150], ["17:69", 175], ["17:70", 320], ["17:71", 600]] });
await p.setReadOn(false);
check("Read on off on a Page unit stays on the āyah in view (17:70), not the page's first", p.get().currentAyahNum === 70 && p.get().currentUnitType === "ayah" && p.get().readMeaningOn === false);
for (const unit of ["range", "surah", "juz", "hizb", "ruku"]) {
  p = page({ unit, rows: [["17:69", 150], ["17:70", 320]] });
  await p.setReadOn(false);
  check(`… and on a ${unit} unit`, p.get().currentAyahNum === 70);
}
p = page({ unit: "ayah", ayah: 60, rows: [["17:70", 320]] });
await p.setReadOn(false);
check("a Single Ayah unit too (as before)", p.get().currentAyahNum === 70);

// Read on ran on past the sūrah's end: the āyah in view is in the next sūrah.
p = page({ surah: 17, rows: [["18:2", 140], ["18:3", 400]] });
await p.setReadOn(false);
check("Read on run on into the next sūrah: off stays there (18:3)", p.get().currentSurahNum === 18 && p.get().currentAyahNum === 3 && p.get().loads.join() === "18");

// ABR on #2219: Read on run on into Al-Kahf, and the flow's āyāt are not where the measure looks (none on the screen):
// never the flow's first āyah (17:1) as a guess; the place the app follows (here 18:4) stands, as on main.
p = page({ surah: 18, ayah: 4, unit: "surah", rows: [["17:1", -9000], ["17:2", -8800], ["18:3", 30]] });
await p.setReadOn(false);
check("run on into the next sūrah, nothing measured on screen: stays on the app's own place (18:4), never 17:1", p.get().currentSurahNum === 18 && p.get().currentAyahNum === 4 && p.get().loads.length === 0);
p = page({ surah: 17, ayah: 1, unit: "surah", rows: [["17:110", 50], ["18:3", 300, 120], ["18:4", 900, 700]] });
await p.setReadOn(false);
check("run on into the next sūrah with 18:3 on screen: off stays on 18:3", p.get().currentSurahNum === 18 && p.get().currentAyahNum === 3);
p = page({ rootTop: 0, rows: [["17:1", 4000, 3900], ["17:2", 4300, 4100]] });
check("an āyah below the screen is not taken as the one in view", p.meaningTopKey({ strict: true }) === null);

// The page itself scrolled (a phone), so the flow's box starts far above the screen: measure from the screen's top.
p = page({ rootTop: -4200, rows: [["17:61", -3900], ["17:69", 40], ["17:70", 300], ["17:71", 700]] });
check("when the page scrolls, the āyah at the top of the screen is the one in view", p.meaningTopKey() === "17:70");
await p.setReadOn(false);
check("… and Read on off stays on it", p.get().currentAyahNum === 70);

// Read on on: the flow opens at the āyah being read.
p = page({ unit: "ayah", ayah: 70, on: false, rows: [] });
await p.setReadOn(true);
check("Read on on opens the flow at the āyah being read (17:70)", p.get().meaningFocusKey === "17:70" && p.get().readMeaningOn === true);

console.log(`\n${pass} passed, ${fail} failed${MUTATE ? ` (mutation ${MUTATE})` : ""}`);
process.exit(fail ? 1 : 0);
