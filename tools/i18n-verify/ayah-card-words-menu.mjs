// The Owner, 26 Dec 2026 (Āyah card): "connect the words of the Ayah Card to the Word Card" and "place the same all Ayah Menu stuff here".
// Pure checks, run from the repository root:  node tools/i18n-verify/ayah-card-words-menu.mjs
//   1. With the āyah's words (each with its occurrence id), the Full text is drawn word by word, each a role="button" span with
//      data-word-occurrence (the attribute the card's handler hands to the Word Card); without the ids it stays the plain text.
//   2. The card's ⋮ carries the reader's āyah ⋮ items it lacked (English, Bangla, Word by Word, Root, Derivatives, Mark complete,
//      Text size), each switch pressed only when it is on; Mark complete is dimmed with its reason when it cannot save.
//   3. The Before Al-Fātiḥah card (opening) gets none of them (two guards: the J26 Bookmark-and-Note filter and the readerTools one; mutation-proven with both removed).
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (typeof ok === "function") throw new Error(`check "${name}" was handed a function; pass its value`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
}
const M = await import(process.cwd() + "/app/js/ayah-action-sheet.js");
const words = [{ arabic: "يا", en: "O", occurrenceId: "quran-word-occurrence:v1:5:1:1" }, { arabic: "أيها", en: "you", occurrenceId: "quran-word-occurrence:v1:5:1:2" }];
const tools = { en: true, bn: false, wbw: false, roots: true, derivatives: false, completeOff: "", textSizeHtml: '<div class="text-size-wrap" data-text-size-wrap="ayahcardts">A±</div>' };
const h = M.renderAyahActionSheetHtml({ unitKey: "ayah:5:1", ref: "5:1", fullText: { arabic: "يا أيها", en: "O you", bn: "", words }, readerTools: tools });
const ftWords = [...h.matchAll(/<span class="ayah-ft-word" role="button" tabindex="0" data-word-occurrence="([^"]+)"/g)].map((m) => m[1]);
check("1 the Full text is drawn word by word, each word a tap with its own occurrence id", ftWords.join() === words.map((w) => w.occurrenceId).join(), ftWords.join());
const ft = h.slice(h.indexOf('data-ayah-sheet-ft'), h.indexOf('data-ayah-sheet-splitter'));
check("1 the words sit inside the Full text pane, in the Arabic line", /<p class="ayah-ft-ar"[^>]*>\s*<span class="ayah-ft-word"/.test(ft));
const plain = M.renderAyahActionSheetHtml({ unitKey: "ayah:5:1", ref: "5:1", fullText: { arabic: "يا أيها", words: words.map(({ occurrenceId, ...w }) => w) } });
check("1 without occurrence ids the Full text stays the plain Arabic (no dead taps)", !plain.includes("ayah-ft-word") && plain.includes(">يا أيها</p>"));
const keys = [...h.matchAll(/data-ayah-sheet-tool="([a-z]+)"/g)].map((m) => m[1]);
check("2 the card's ⋮ has English, Bangla, Word by Word, Root, Derivatives and Mark complete", keys.join() === "en,bn,wbw,roots,derivatives,complete", keys.join());
const pressed = [...h.matchAll(/<button[^>]*data-ayah-sheet-tool="([a-z]+)" aria-pressed="(true|false)"/g)].map((m) => `${m[1]}=${m[2]}`);
check("2 each switch is pressed only when it is on (English and Root here)", pressed.join() === "en=true,bn=false,wbw=false,roots=true,derivatives=false", pressed.join());
check("2 the pressed ones also carry is-on (the card's green)", (h.match(/ayah-sheet-act is-on"/g) || []).length === 2);
const menu = h.slice(h.indexOf('data-ayah-sheet-actions'), h.indexOf('data-ayah-sheet-panes'));
check("2 Text size (the app's A±) is in the same ⋮ row", menu.includes('data-text-size-wrap="ayahcardts"'));
const off = M.renderAyahActionSheetHtml({ unitKey: "ayah:5:1", ref: "5:1", readerTools: { ...tools, completeOff: "Open this āyah in Read, by āyah, to mark it complete." } });
check("2 Mark complete is dimmed, with its reason, when it cannot save", /class="ayah-sheet-act is-disabled" aria-disabled="true" data-ayah-sheet-tool="complete"[^>]*title="[^"]*Open this āyah in Read/.test(off), (off.match(/<button[^>]*data-ayah-sheet-tool="complete"[^>]*>/) || [""])[0]);
const opening = M.renderAyahActionSheetHtml({ unitKey: "ayah:1:0", ref: "x", intro: { arabic: "أعوذ", opening: true }, readerTools: tools });
check("3 the Before Al-Fātiḥah card gets none of them", !opening.includes("data-ayah-sheet-tool") && !opening.includes("ayahcardts"));
console.log(`\n==== Āyah card: Full text words and the reader's ⋮ items (pure): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
