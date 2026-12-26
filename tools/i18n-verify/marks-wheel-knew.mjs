// The Owner, 26 Dec 2026: "'How You already Knew this Word' should show in wheel under the 'Know Your Status'". The Marks wheel's WORD views draw a
// gold ring just inside the three bands for a word known through a group (the Word card's How You Already Knew this Word), its name says which
// groups, and the legend counts them. The āyāt view (eight levels) has no such ring. Pure: run from the repository root.
//   node tools/i18n-verify/marks-wheel-knew.mjs
import * as M from "../../app/js/marks-ui.js";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const pieces = [1, 2, 3].map((w) => ({ key: `qword:1:1:${w}`, label: `w${w}`, group: 1, go: { kind: "word", ayah: 1, position: w } }));
const known = { "qword:1:1:1": ["Allah's Names & Attributes"], "qword:1:1:3": ["Prophet's Names", "Well-Known Names"] };
const words = M.marksWheelHtml(pieces, {}, { levels: false, known });
check("POSITIVE CONTROL: a word view draws one piece per word", (words.match(/class="mk-piece"/g) || []).length === 3);
check("every word has the ring, lit only for the two words in a group", (words.match(/class="mk-knew/g) || []).length === 3 && (words.match(/class="mk-knew on"/g) || []).length === 2);
check("a lit word's name says How You Already Knew this Word and its groups", words.includes("How You Already Knew this Word: Prophet&#39;s Names, Well-Known Names") || words.includes("How You Already Knew this Word: Prophet's Names, Well-Known Names"));
check("a word in no group says nothing of it", !/w2 · How You/.test(words));
// ABR, 26 Dec 2026 (marks-k2 counts .mk-band per word): the ring is its own class, so a word still has exactly three bands.
check("the ring is not a band: each word still has three .mk-band paths", (words.match(/class="mk-band /g) || []).length === 3 * 3 && !/class="mk-band[^"]*mk-knew/.test(words), String((words.match(/class="mk-band /g) || []).length));
check("the āyāt view (eight levels) draws no ring", !M.marksWheelHtml(pieces, {}, { levels: true, known }).includes("mk-knew"));
check("no map (the groups not loaded yet): no ring", !M.marksWheelHtml(pieces, {}, { levels: false }).includes("mk-knew"));
check("countKnew counts the words in a group", M.countKnew(pieces, known) === 2 && M.countKnew(pieces, null) === 0);
check("the word view's legend names it with its count", M.marksLegendHtml("en", null, false, 2).includes("How You Already Knew this Word 2"));
check("in Bangla too", M.marksLegendHtml("bn", null, false, 2).includes("এই শব্দটি আপনি কীভাবে আগে থেকেই জানতেন"));
check("the āyāt legend has no such item", !M.marksLegendHtml("en", null, true, 2).includes("data-mk-legend-knew"));
console.log(`\n==== Marks wheel: How You Already Knew this Word (pure): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
