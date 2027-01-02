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
// ABR, 26 Dec 2026: what shows must be the STORED āyah text (2:1 had lost the Bismillah stored in front, and the word list spells
// ~3,500 āyāt differently). Checked on every āyah of the real data: the words' taps never change a letter of what is shown.
const strip = (x) => x.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const sdir = "tools/quran-data-pull/output/surahs";
const s2 = JSON.parse(fs.readFileSync(`${sdir}/surah_002.json`, "utf8")).ayahs[0];
const w21 = s2.words.map((w) => ({ arabic: w.arabic, en: "x", occurrenceId: `o${w.position}` }));
const h21 = M.tapWordsHtml(s2.uthmaniText, w21);
check("4 2:1 shows its stored Bismillah, plain, before its one tappable word", !!h21 && strip(h21) === s2.uthmaniText.replace(/\uFEFF/g, "").trim().replace(/\s+/g, " ") && /^[^<]+<span class="ayah-ft-word"/.test(h21) && (h21.match(/ayah-ft-word/g) || []).length === w21.length, h21 && h21.slice(0, 120));
let tot = 0, tapped = 0, changed = 0;
for (const f of fs.readdirSync(sdir)) for (const a of JSON.parse(fs.readFileSync(`${sdir}/${f}`, "utf8")).ayahs) {
  const ws = (a.words ?? []).filter((w) => w.arabic).map((w) => ({ arabic: w.arabic, en: "x", occurrenceId: `o${w.position}` }));
  if (!ws.length) continue; tot++;
  const out = M.tapWordsHtml(a.uthmaniText, ws);
  if (out) { tapped++; if (strip(out) !== a.uthmaniText.replace(/\uFEFF/g, "").trim().replace(/\s+/g, " ")) changed++; }
}
check("4 across the whole Qur'an the Full text is exactly the stored text, and nearly every āyah's words are taps", tot > 6000 && changed === 0 && tapped >= tot - 10, JSON.stringify({ tot, tapped, changed }));
check("4 where the pieces do not line up, the stored text is drawn plain (no tap on the wrong word)", M.tapWordsHtml("أ ب ج", [{ arabic: "أ", occurrenceId: "a" }]) === null);
check("5 ⤢ keeps its glyph inside its 36px box at larger text (a capped glyph, centred, no padding)", /\.ayah-sheet-pane-max \{ box-sizing: border-box; width: 36px; height: 36px; padding: 0; display: inline-flex; align-items: center; justify-content: center; line-height: 1; font-size: min\(1\.15rem, 20px\); \}/.test(fs.readFileSync("app/js/ayah-card-window.js", "utf8")));
const tiles = (h.match(/<button type="button" class="ayah-sheet-act/g) || []).length;
check("2 the ⋮ keeps main's ten tiles (⚡ Quick Task joined them in J200), nothing added", tiles === 10 && !h.includes("data-ayah-sheet-tool"), String(tiles));
const W = fs.readFileSync("app/js/ayah-card-window.js", "utf8");
const body = W.slice(W.indexOf("function placeTools("), W.indexOf("function placeTools(") + 2400);
check("3 the controls go up only while windowed, two columns, the text showing and not squeezed", /const up = active\(\) && sheet\.hasAttribute\("data-wide"\) && !text\.hidden && panes\.mode !== "info";/.test(body));
check("3 the four controls move: ← Back, the Location / Ayah / ‹ ▶ › / ⋮ row, 🏠 Home and ×", /const TOOLS = \[".ayah-sheet-homeback", ".ayah-sheet-head-tools", ".ayah-sheet-homebtn", ".ayah-sheet-close"\]/.test(W));
check("3 the Location buttons and the ⋮ tiles follow them under the Full text row", /for \(const p of \[loc, menu\]\)/.test(body) && /after\.after\(p\)/.test(body));
check("3 otherwise they go back to the card's top rows", /else if \(slot\)[\s\S]*header\.appendChild\(el\)[\s\S]*slot\.remove\(\)/.test(body));
check("3 apply() and a pane change both place them", /placeTools\(sheet\);\n\s*shownRect/.test(W) && /applyPanes\(sheetEl\(\)\);\n\s*placeTools\(sheetEl\(\)\);/.test(W));
console.log(`\n==== Āyah card: Full text words and its controls above the āyah (pure): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
