// The Owner, 26 Dec 2026 (Āyah card): "connect the words of the Ayah Card to the Word Card", and on a PC "move all those menu buttons/
// icons just above the Ayah". Pure checks, run from the repository root:  node tools/i18n-verify/ayah-card-words-menu.mjs
//   1. With the āyah's words (each with its occurrence id), the Full text is drawn word by word, each a role="button" span with
//      data-word-occurrence (the attribute the card's handler hands to the Word Card); without the ids it stays the plain text.
//   2. The ⋮ keeps main's nine tiles (the reader's other items were a first try, taken out on the Owner's word).
//   3. The window module moves the card's controls into the Full text row only while the card is two columns with its text showing,
//      and moves them back otherwise (read from the source: no browser here).
import fs from "node:fs";
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (typeof ok === "function") throw new Error(`check "${name}" was handed a function; pass its value`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
}
const M = await import(process.cwd() + "/app/js/ayah-action-sheet.js");
const words = [{ arabic: "يا", en: "O", occurrenceId: "quran-word-occurrence:v1:5:1:1" }, { arabic: "أيها", en: "you", occurrenceId: "quran-word-occurrence:v1:5:1:2" }];
const h = M.renderAyahActionSheetHtml({ unitKey: "ayah:5:1", ref: "5:1", fullText: { arabic: "يا أيها", en: "O you", bn: "", words } });
const ftWords = [...h.matchAll(/<span class="ayah-ft-word" role="button" tabindex="0" data-word-occurrence="([^"]+)"/g)].map((m) => m[1]);
check("1 the Full text is drawn word by word, each word a tap with its own occurrence id", ftWords.join() === words.map((w) => w.occurrenceId).join(), ftWords.join());
const ft = h.slice(h.indexOf("data-ayah-sheet-ft"), h.indexOf("data-ayah-sheet-splitter"));
check("1 the words sit inside the Full text pane, in the Arabic line", /<p class="ayah-ft-ar"[^>]*>\s*<span class="ayah-ft-word"/.test(ft));
const plain = M.renderAyahActionSheetHtml({ unitKey: "ayah:5:1", ref: "5:1", fullText: { arabic: "يا أيها", words: words.map(({ occurrenceId, ...w }) => w) } });
check("1 without occurrence ids the Full text stays the plain Arabic (no dead taps)", !plain.includes("ayah-ft-word") && plain.includes(">يا أيها</p>"));
const tiles = (h.match(/<button type="button" class="ayah-sheet-act/g) || []).length;
check("2 the ⋮ keeps main's nine tiles, nothing added", tiles === 9 && !h.includes("data-ayah-sheet-tool"), String(tiles));
const W = fs.readFileSync("app/js/ayah-card-window.js", "utf8");
const body = W.slice(W.indexOf("function placeTools("), W.indexOf("function placeTools(") + 2400);
check("3 the controls go up only while windowed, two columns, the text showing and not squeezed", /const up = active\(\) && sheet\.hasAttribute\("data-wide"\) && !text\.hidden && panes\.mode !== "info";/.test(body));
check("3 the four controls move: ← Back, the Location / Ayah / ‹ ▶ › / ⋮ row, 🏠 Home and ×", /const TOOLS = \[".ayah-sheet-homeback", ".ayah-sheet-head-tools", ".ayah-sheet-homebtn", ".ayah-sheet-close"\]/.test(W));
check("3 the Location buttons and the ⋮ tiles follow them under the Full text row", /for \(const p of \[loc, menu\]\)/.test(body) && /after\.after\(p\)/.test(body));
check("3 otherwise they go back to the card's top rows", /else if \(slot\)[\s\S]*header\.appendChild\(el\)[\s\S]*slot\.remove\(\)/.test(body));
check("3 apply() and a pane change both place them", /placeTools\(sheet\);\n\s*shownRect/.test(W) && /applyPanes\(sheetEl\(\)\);\n\s*placeTools\(sheetEl\(\)\);/.test(W));
console.log(`\n==== Āyah card: Full text words and its controls above the āyah (pure): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
