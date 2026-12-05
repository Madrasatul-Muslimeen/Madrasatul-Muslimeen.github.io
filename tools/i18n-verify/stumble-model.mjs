// Stumble to Unlock -- the pure model (app/js/stumble-model.js). Run from the repository root:  node tools/i18n-verify/stumble-model.mjs [--mutate=NAME]
// Each mutation breaks one rule in a temporary copy of the module and must make a named check FAIL:
//   nowrongunlock  a wrong try-first guess no longer unlocks            -> "a wrong guess still unlocks"
//   norecog        a re-met term is taught again, not a recognition check -> "a re-met term is a recognition check"
//   nofade         time passing no longer fades terms                    -> "time passing fades every term"
//   recallwrong    a wrong recall answer still counts as recognised      -> "a wrong recall answer leaves the term fading"
//   draftleak      draft āyāt show without the Owner-review switch       -> "draft āyāt are hidden"
//   draftterm      draft terms show in live prompts                      -> "draft terms are hidden"
//   tatweel        the tatweel counts as a letter                        -> "the tatweel is not a letter"
//   reviewopen     anyone may switch the drafts on                       -> "only an owner or prime may review drafts"
//   counts         pillar totals count prompts, not distinct terms       -> "pillar totals count distinct terms"
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SRC = "app/js/stumble-model.js";
const MUT = {
  nowrongunlock: ['if (!had) unlocked[id] = { state: "taught", since: state.clock };', 'if (!had && right !== false) unlocked[id] = { state: "taught", since: state.clock };'],
  norecog: ['ids.every((id) => isUnlocked(state, id)) ? "recognition" : "teach"', 'false ? "recognition" : "teach"'],
  nofade: [': { state: "fading", since: state.clock + ticks }', ': u'],
  recallwrong: ["if (!right) return { state, right };", ""],
  draftleak: ['if (!includeDraft && a.status !== "live") continue;', ""],
  draftterm: ["const termOk = (t) => includeDraft || t?.status === \"live\";", "const termOk = () => true;"],
  reviewopen: ["return eff.some((r) => REVIEW_ROLES.includes(r));", "return true;"],
  tatweel: ['const isTatweel = (ch) => ch === "\\u0640";', "const isTatweel = () => false;"],
  counts: ["sets[t.pillar]?.add(t.id);", "sets[t.pillar]?.add(t.id + p.id);"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let file = SRC;
if (MUTATE) {
  const text = fs.readFileSync(SRC, "utf8"); const [a, b] = MUT[MUTATE];
  if (text.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
  file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "stumble-")), "stumble-model.js");
  fs.writeFileSync(file, text.split(a).join(b));
}
const M = await import(pathToFileURL(path.resolve(file)).href);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };

const surah = JSON.parse(fs.readFileSync("data/stumble/surah-001.json", "utf8"));
const registry = JSON.parse(fs.readFileSync("data/stumble/term-registry.json", "utf8"));
const quran = JSON.parse(fs.readFileSync("tools/quran-data-pull/output/surahs/surah_001.json", "utf8"));
const live = M.visibleLesson(surah, registry);
const all = M.visibleLesson(surah, registry, { includeDraft: true });
// 5 Dec 2026: the Owner approved 1:1, 1:3, 1:4, 1:6, 1:7 live, so the real lesson shows seven āyāt. The draft gate is still proved here on a copy with only 1:2 and 1:5 live (the state before the approval).
const surahPartial = { ...surah, ayat: surah.ayat.map((a) => ({ ...a, status: [2, 5].includes(a.ayah) ? "live" : "draft" })) };
const livePartial = M.visibleLesson(surahPartial, registry);
const promptOf = (lesson, ayah, wpos, i = 0) => lesson.ayat.find((a) => a.ayah === ayah).words.find((w) => w.position === wpos).prompts[i];

// --- the nine pillars and the loop
check("nine pillars, ids 1 to 9", M.PILLARS.length === 9 && M.PILLAR_IDS.join() === "1,2,3,4,5,6,7,8,9");
check("the loop's first three steps cover every pillar exactly once", [...M.LOOP_STEPS.slice(0, 3).flatMap((s) => s.pillars)].sort().join() === "1,2,3,4,5,6,7,8,9" && M.LOOP_STEPS.length === 4);

// --- letters and spans
const alAalamin = quran.ayahs[1].words[3].arabic;
check("the tatweel is not a letter", M.letterCount(quran.ayahs[0].words[2].arabic) === 6, String(M.letterCount(quran.ayahs[0].words[2].arabic)));
check("a letter carries its own marks (marks never become letters)", M.splitLetters(alAalamin).length === 7 && M.splitLetters(alAalamin).every((l) => !/\p{M}/u.test(l.letter)));
const seg = (w, spans) => M.markSpans(w, spans).filter((s) => s.marked).map((s) => s.text).join("|");
check("endmarks marks only the final letter's vowel", seg("ٱلْحَمْدُ", [{ kind: "endmarks" }]) === "ُ", seg("ٱلْحَمْدُ", [{ kind: "endmarks" }]));
check("letters marks the letters with their marks", seg("ٱلْحَمْدُ", [{ kind: "letters", from: 0, n: 2 }]) === "ٱلْ");
check("a mark span marks one letter's marks only", seg(alAalamin, [{ kind: "mark", letter: 4 }]) === "ِ");
check("all marks the whole word and the segments rejoin to the word", seg("رَبِّ", [{ kind: "all" }]) === "رَبِّ" && M.markSpans("رَبِّ", []).map((s) => s.text).join("") === "رَبِّ");
check("segments always rejoin to the word (spelling preserved)", all.ayat.every((a) => a.words.every((w) => { const q = quran.ayahs.find((x) => x.ayah === a.ayah).words.find((x) => x.position === w.position).arabic.normalize("NFC").replaceAll("ـ", ""); return w.prompts.every((p) => M.markSpans(q, p.spans).map((s) => s.text).join("") === q); })));

// --- draft gating (the Owner's rule)
check("draft āyāt are hidden without the Owner-review switch (a copy with only 1:2 and 1:5 live shows just those)", livePartial.ayat.map((a) => a.ayah).join() === "2,5" && live.ayat.map((a) => a.ayah).join() === "1,2,3,4,5,6,7", livePartial.ayat.map((a) => a.ayah).join());
check("with the switch every draft āyah shows (seven in all)", all.ayat.map((a) => a.ayah).join() === "1,2,3,4,5,6,7");
check("a draft prompt inside a live āyah (the Gender clue) is hidden", live.ayat.find((a) => a.ayah === 5).words.find((w) => w.position === 1).prompts.length === 1 && all.ayat.find((a) => a.ayah === 5).words.find((w) => w.position === 1).prompts.length === 2);
const sneaky = JSON.parse(JSON.stringify(surah)); sneaky.ayat.find((a) => a.ayah === 2).words[0].prompts[0].terms.push("t_mudhakkar");
const sneakyLive = M.visibleLesson(sneaky, registry);
check("draft terms are hidden: a draft term named inside a live prompt is dropped from the reader's view", sneakyLive.ayat.find((a) => a.ayah === 2).words[0].prompts[0].termObjs.every((t) => t.id !== "t_mudhakkar") && sneakyLive.ayat.find((a) => a.ayah === 2).words[0].prompts[0].termObjs.length === 2);
check("draft terms are hidden: no live prompt names a draft term", live.ayat.every((a) => a.words.every((w) => w.prompts.every((p) => p.termObjs.every((t) => t.status === "live")))));

// --- unlock, try-first
const p1 = promptOf(live, 2, 1, 0);
const s0 = M.createState();
const frozen = JSON.stringify(s0);
const r1 = M.resolvePrompt(s0, p1, null);
check("show-me unlocks every term behind the clue, as 'taught'", p1.terms.every((id) => r1.state.unlocked[id]?.state === "taught") && r1.right === null && r1.mode === "teach");
check("resolving never changes the input state (pure)", JSON.stringify(s0) === frozen);
const wrong = M.resolvePrompt(s0, p1, "t_khabar");
check("a wrong guess still unlocks (stumbling is the lesson)", wrong.right === false && p1.terms.every((id) => wrong.state.unlocked[id]));
const right = M.resolvePrompt(s0, p1, p1.terms[0]);
check("a right guess is marked right and unlocks", right.right === true && p1.terms.every((id) => right.state.unlocked[id]));
check("the answer is remembered per prompt", right.state.prompts[p1.id].right === true && wrong.state.prompts[p1.id].guess === "t_khabar");

// --- recognition (a term met again)
const reMet = promptOf(all, 1, 1, 0);   // 1:1 بِسْمِ, the preposition, already unlocked from 1:2 w2
const after = M.resolvePrompt(M.resolvePrompt(M.createState(), promptOf(live, 2, 2, 0), null).state, reMet, null);
check("a re-met term is a recognition check, not teaching", M.promptMode(M.resolvePrompt(M.createState(), promptOf(live, 2, 2, 0), null).state, reMet) === "recognition" && after.mode === "recognition");
const recRight = M.resolvePrompt(M.resolvePrompt(M.createState(), promptOf(live, 2, 2, 0), null).state, reMet, reMet.terms[0]);
check("a right recognition answer makes the term recognised", recRight.state.unlocked[reMet.terms[0]].state === "recognised");
const recWrong = M.resolvePrompt(M.resolvePrompt(M.createState(), promptOf(live, 2, 2, 0), null).state, reMet, "t_khabar");
check("a wrong recognition answer leaves it fading", recWrong.state.unlocked[reMet.terms[0]].state === "fading");
check("a prompt with even one new term is still teaching", M.promptMode(M.resolvePrompt(M.createState(), promptOf(live, 2, 2, 0), null).state, promptOf(live, 2, 3, 0)) === "teach");

// --- the Active Radar
let st = M.resolvePrompt(M.createState(), p1, null).state;
st = M.passTime(st);
check("time passing fades every term", Object.values(st.unlocked).every((u) => u.state === "fading") && M.fadingTerms(st).length === p1.terms.length && st.clock === 1);
const rc = M.recall(st, p1.terms[0], p1.terms[0]);
check("a right recall answer makes the term recognised", rc.right === true && rc.state.unlocked[p1.terms[0]].state === "recognised");
const rcw = M.recall(st, p1.terms[0], "t_other");
check("a wrong recall answer leaves the term fading", rcw.right === false && rcw.state.unlocked[p1.terms[0]].state === "fading");
check("recalling a term that was never unlocked changes nothing", M.recall(M.createState(), "t_ism", "t_ism").right === null);

// --- the dashboard
const prog0 = M.pillarProgress(M.createState(), livePartial);
check("the dashboard starts at zero for every pillar", M.PILLAR_IDS.every((id) => prog0[id].unlocked === 0));
check("pillar totals count distinct terms (a term in many āyāt is one)", prog0[1].total === 5 && prog0[7].total === 5 && prog0[6].total === 2 && prog0[9].total === 1, JSON.stringify(Object.fromEntries(M.PILLAR_IDS.map((id) => [id, prog0[id].total]))));
const regCount = Object.fromEntries(M.PILLAR_IDS.map((id) => [id, registry.terms.filter((t) => t.pillar === id).length]));
const totAll = M.pillarTotals(all);
check("pillar totals count distinct terms (a term used by many prompts is one)", M.PILLAR_IDS.every((id) => totAll[id] === regCount[id]), JSON.stringify([totAll, regCount]));
const prog1 = M.pillarProgress(r1.state, live);
check("unlocking a prompt moves exactly its pillars", prog1[1].unlocked === 1 && prog1[6].unlocked === 1 && M.PILLAR_IDS.filter((id) => prog1[id].unlocked > 0).join() === "1,6", JSON.stringify(prog1));
check("with only the Owner's live lesson, Gender (4) has nothing to unlock yet (it is a reviewed-later draft)", prog0[4].total === 0 && M.pillarProgress(M.createState(), all)[4].total === 1);
let full = M.createState();
for (const a of all.ayat) for (const w of a.words) for (const pr of w.prompts) full = M.resolvePrompt(full, pr, null).state;
check("unlocking every prompt (drafts included) reaches all nine pillars", M.allPillarsUnlocked(M.pillarProgress(full, all)));
check("the live lesson alone cannot reach all nine (Gender waits for review)", !M.allPillarsUnlocked(M.pillarProgress(full, live)));
check("the radar's spokes are the share unlocked, 0..1", M.radarValues(M.pillarProgress(full, all)).every((v) => v === 1) && M.radarValues(prog0).every((v) => v === 0));

// --- the loop meters
const a2 = live.ayat.find((a) => a.ayah === 2);
let lp = M.loopProgress(M.createState(), a2, live);
check("the loop's step 4 (zoom out) stays shut until every prompt of the āyah is answered", lp[3].have === 0 && lp.length === 4);
let s2 = M.createState();
for (const w of a2.words) for (const pr of w.prompts) s2 = M.resolvePrompt(s2, pr, null).state;
check("...and opens when they all are", M.loopProgress(s2, a2, live)[3].have === 1);

// --- try-first choices
const ch = M.choicesFor(p1, live, 3);
check("choices hold the right term, at most three, none from the same pillar twice over", ch.includes(p1.terms[0]) && ch.length >= 2 && ch.length <= 3 && new Set(ch).size === ch.length);
check("the same seed gives the same choices, another seed may reorder", M.choicesFor(p1, live, 3).join() === ch.join());
check("distractors come from other pillars", ch.filter((id) => id !== p1.terms[0]).every((id) => !p1.termObjs.some((t) => t.pillar === live.byId.get(id).pillar)));

// --- who may review drafts
check("only an owner or prime may review drafts", M.canReviewDrafts({ roles: ["owner"] }) && M.canReviewDrafts({ roles: ["teacher", "prime"] }) && !M.canReviewDrafts({ roles: ["student"] }) && !M.canReviewDrafts({ roles: ["teacher"] }) && !M.canReviewDrafts({ roles: ["guardian"] }) && !M.canReviewDrafts(null) && !M.canReviewDrafts("owner") && !M.canReviewDrafts({}));
check("a View-as preview narrows the roles (an owner previewing as a student cannot review)", !M.canReviewDrafts({ roles: ["owner"], viewAsRole: "student" }) && M.canReviewDrafts({ roles: ["owner"], viewAsRole: "prime" }));

// --- saved state is never trusted
const bad = M.restoreState({ clock: "x", unlocked: { t_ism: { state: "taught", since: 2 }, bogus: { state: "taught" }, t_marifa: { state: "weird" } }, prompts: { "s1-a2-w1-p1": { guess: 5, right: "yes" }, nope: {} } });
check("restoring saved state keeps only well-formed rows", Object.keys(bad.unlocked).join() === "t_ism" && Object.keys(bad.prompts).join() === "s1-a2-w1-p1" && bad.prompts["s1-a2-w1-p1"].guess === null && bad.prompts["s1-a2-w1-p1"].right === null && bad.clock === 0);
check("restoring nothing gives a fresh state", JSON.stringify(M.restoreState(null)) === JSON.stringify(M.createState()));

console.log(`\n==== Stumble model: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
