// J195 (the plan's rule 1): every mention of an editable title takes it from its id, never a hand-typed copy.
// Scans Quran Study's page and scripts for t("<title>") and for static markup carrying the title's words.
// Run from the repo root. --mutate=handtyped adds one hand-typed copy and must FAIL.
import fs from "node:fs";
import { TITLES, NAV_TITLE_IDS, PAGE_HEADINGS } from "../../app/js/titles.js";

const FILES = ["app/quranrevival.html", "app/js/unit-card.js", "app/js/ayah-action-sheet.js", "app/js/read-note-pane.js", "app/js/marks-ui.js", "app/js/quran-word-card.js", "app/js/bangla-words-ui.js"];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// A name that is also an ordinary word (alsoWord: "Approach", "Root"…) is not scanned; its menu or tab must carry it.
const names = Object.values(TITLES).filter((d) => !d.alsoWord).flatMap((d) => [d.en, ...(d.alsoEn ?? [])]);
let bad = [], seen = 0;
for (const f of FILES) {
  let src = fs.readFileSync(f, "utf8");
  if (process.argv.includes("--mutate=handtyped") && f.endsWith("quranrevival.html")) src += '\nconst x = t("Know Your Status");\n';
  src.split("\n").forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*|<!--)/.test(line)) return;
    for (const n of names) {
      for (const m of line.matchAll(new RegExp(`t\\("${esc(n)}"\\)`, "g"))) {
        seen++;
        if (!/(titleT|titleText)\("[a-z.]+", (getAppLang\(\) === "bn" \? "[^"]*" : )?$/.test(line.slice(0, m.index))) bad.push(`${f}:${i + 1} ${n}`);
      }
      for (const m of line.matchAll(new RegExp(`>\\s*${esc(n)}\\s*</`, "g"))) {
        seen++;
        if (!/data-title-id="[a-z.]+"[^<]*$/.test(line.slice(0, m.index))) bad.push(`${f}:${i + 1} static ${n}`);
      }
    }
  });
}
const all = FILES.map((f) => fs.readFileSync(f, "utf8")).join("\n");
for (const [id, d] of Object.entries(TITLES)) {
  if (id.startsWith("bar.")) continue; // top bar: nav.js and applyTitles carry them (titles-shell-browser.mjs)
  if (Object.values(NAV_TITLE_IDS).includes(id) || Object.values(PAGE_HEADINGS).includes(id)) continue;
  if (d.alsoWord && !all.includes(`data-title-id="${id}"`) && !all.includes(`titleT("${id}"`)) bad.push(`${id} is on no tab or menu`);
}
// The positive control: the scan must really be finding titles.
if (seen < 8) bad.push(`only ${seen} mentions found: the scan is broken`);
console.log(`titles-bound: ${seen} mentions, ${bad.length} hand-typed`);
for (const b of bad) console.log("  FAIL  " + b);
process.exit(bad.length ? 1 : 0);
