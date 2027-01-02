// Stumble to Unlock -- the PURE model (the Owner, 4-5 Dec 2026; placed by the Architect as its own MMSA module).
// Quran text is shown from the Qur'an data files and is never held here; this module knows only grammar: clues, spans, terms, rules,
// the learner's unlock state, the Active Radar and the 9-Pillar counts. No page, no network, no storage, no imports, so every rule below can be
// checked on its own (tools/i18n-verify/stumble-model.mjs, stumble-data.mjs). Phase 1 keeps state in the browser only; nothing here writes anywhere.

export const PILLARS = Object.freeze([
  { id: 1, en: "Parts of Speech", ar: "Aqsām al-Kalimah", lens: "Nahw" },
  { id: 2, en: "Person", ar: "Al-Ḍamā'ir", lens: "Sarf / Nahw" },
  { id: 3, en: "Number", ar: "Al-'Adad", lens: "Sarf" },
  { id: 4, en: "Gender", ar: "Al-Jins", lens: "Sarf" },
  { id: 5, en: "Tense", ar: "Az-Zaman", lens: "Sarf" },
  { id: 6, en: "Definiteness", ar: "Al-Ma'rifa wa Al-Nakira", lens: "Nahw" },
  { id: 7, en: "Case & Mood", ar: "Al-I'rāb", lens: "Nahw" },
  { id: 8, en: "Voice", ar: "Al-Mabnī lil-Ma'lūm wa lil-Majhūl", lens: "Sarf" },
  { id: 9, en: "Roots & Patterns", ar: "Al-Jadhr wa Al-Wazn", lens: "Sarf" },
]);
export const PILLAR_IDS = Object.freeze(PILLARS.map((p) => p.id));

/** The four steps of the āyah loop and the pillars each one targets (the Owner's JSON). Step 4 (zoom out) has no pillar: it opens when every word is done. */
export const LOOP_STEPS = Object.freeze([
  Object.freeze({ step: 1, key: "spot", lens: "Nahw", pillars: Object.freeze([1, 6]) }),
  Object.freeze({ step: 2, key: "decode", lens: "Sarf", pillars: Object.freeze([2, 3, 4, 5, 8, 9]) }),
  Object.freeze({ step: 3, key: "ending", lens: "Nahw", pillars: Object.freeze([7]) }),
  Object.freeze({ step: 4, key: "zoom", lens: "Nahw", pillars: Object.freeze([]) }),
]);

export const TERM_STATES = Object.freeze(["taught", "fading", "recognised"]);
export const SPAN_KINDS = Object.freeze(["letters", "endmarks", "mark", "all"]);
export const TERM_ID_PATTERN = /^t_[a-z0-9]+(_[a-z0-9]+)*$/;
export const PROMPT_ID_PATTERN = /^s\d+-a\d+-w\d+-p\d+$/;

// ---------------------------------------------------------------------------
// Letters and spans. A span counts BASE LETTERS (a letter carries its own marks), so it holds whatever way the Qur'an file spells a word.
// ---------------------------------------------------------------------------

const isMark = (ch) => /\p{M}/u.test(ch);
const isTatweel = (ch) => ch === "\u0640";

/** A word as base letters: [{ letter, marks }]. The tatweel (a stretch used to carry a mark) is not a letter. */
export function splitLetters(word) {
  const out = [];
  for (const ch of Array.from(String(word ?? "").normalize("NFC"))) {
    if (isTatweel(ch)) continue;
    if (isMark(ch)) { if (out.length) out[out.length - 1].marks += ch; continue; }
    out.push({ letter: ch, marks: "" });
  }
  return out;
}
export const letterCount = (word) => splitLetters(word).length;

/**
 * Cuts a word into display segments [{ text, marked }] for a list of spans. Span kinds:
 *   { kind:"letters", from, n }   n base letters from index `from`, with their marks
 *   { kind:"endmarks" }           only the marks of the final letter (the ending vowel)
 *   { kind:"mark", letter }       only the marks of one letter (a shadda, a vowel)
 *   { kind:"all" }                the whole word
 */
export function markSpans(word, spans) {
  const ls = splitLetters(word);
  const letterOn = ls.map(() => false), markOn = ls.map(() => false);
  for (const s of spans ?? []) {
    if (s.kind === "all") { letterOn.fill(true); markOn.fill(true); }
    else if (s.kind === "letters") for (let i = s.from; i < s.from + s.n && i < ls.length; i++) { letterOn[i] = true; markOn[i] = true; }
    else if (s.kind === "endmarks") { if (ls.length) markOn[ls.length - 1] = true; }
    else if (s.kind === "mark") { if (s.letter >= 0 && s.letter < ls.length) markOn[s.letter] = true; }
  }
  const segs = [];
  const push = (text, marked) => { if (!text) return; const last = segs[segs.length - 1]; if (last && last.marked === marked) last.text += text; else segs.push({ text, marked }); };
  ls.forEach((l, i) => { push(l.letter, letterOn[i]); push(l.marks, markOn[i]); });
  return segs;
}

// ---------------------------------------------------------------------------
// Draft gating (the Owner's rule: no lesson content goes live without their review).
// ---------------------------------------------------------------------------

/** A prompt is live when its own status (else its āyah's) is "live". Anything else is a draft. */
export const promptStatus = (ayah, prompt) => (prompt.status ?? ayah.status) === "live" ? "live" : "draft";

/** The lesson the reader may see: drafts only with includeDraft (the Owner-review switch). Terms that are drafts are dropped from live prompts' view too. */
export function visibleLesson(surah, registry, { includeDraft = false } = {}) {
  const byId = new Map((registry?.terms ?? []).map((t) => [t.id, t]));
  const termOk = (t) => includeDraft || t?.status === "live";
  const ayat = [];
  for (const a of surah?.ayat ?? []) {
    if (!includeDraft && a.status !== "live") continue;
    const words = (a.words ?? []).map((w) => ({
      ...w,
      prompts: (w.prompts ?? []).filter((p) => includeDraft || promptStatus(a, p) === "live").map((p) => ({ ...p, termObjs: p.terms.map((id) => byId.get(id)).filter((t) => t && termOk(t)) })).filter((p) => p.termObjs.length > 0),
    }));
    ayat.push({ ...a, words });
  }
  return { ayat, byId };
}

/** Pillar totals of what is visible: distinct term ids per pillar across visible prompts. */
export function pillarTotals(lesson) {
  const sets = Object.fromEntries(PILLAR_IDS.map((id) => [id, new Set()]));
  for (const a of lesson.ayat) for (const w of a.words) for (const p of w.prompts) for (const t of p.termObjs) sets[t.pillar]?.add(t.id);
  return Object.fromEntries(PILLAR_IDS.map((id) => [id, sets[id].size]));
}

// ---------------------------------------------------------------------------
// The Owner-review gate: who may switch the draft lesson on. Same client-side rule as the app's own admin gate (owner or prime, after any "View as"
// preview has narrowed the roles); like that gate it decides what the page SHOWS, it is not a security boundary (the lesson files are public static files).
// ---------------------------------------------------------------------------
const REVIEW_ROLES = Object.freeze(["owner", "prime"]);
export function canReviewDrafts(context) {
  if (!context || typeof context !== "object") return false;
  const real = Array.isArray(context.roles) ? context.roles.filter((r) => typeof r === "string") : [];
  const eff = typeof context.viewAsRole === "string" && context.viewAsRole ? [context.viewAsRole] : real;
  return eff.some((r) => REVIEW_ROLES.includes(r));
}

// ---------------------------------------------------------------------------
// State: unlocked terms, resolved prompts, a clock. Plain data, every function returns a NEW state.
// ---------------------------------------------------------------------------

export function createState() { return { clock: 0, unlocked: {}, prompts: {} }; }

/** Restores saved state, tolerating anything: unknown term states and malformed rows are dropped, never trusted. */
export function restoreState(raw) {
  const st = createState();
  if (!raw || typeof raw !== "object") return st;
  st.clock = Number.isFinite(raw.clock) ? raw.clock : 0;
  for (const [id, u] of Object.entries(raw.unlocked ?? {})) {
    if (!TERM_ID_PATTERN.test(id) || !u || !TERM_STATES.includes(u.state)) continue;
    st.unlocked[id] = { state: u.state, since: Number.isFinite(u.since) ? u.since : 0 };
  }
  for (const [id, r] of Object.entries(raw.prompts ?? {})) {
    if (!PROMPT_ID_PATTERN.test(id) || !r) continue;
    st.prompts[id] = { guess: typeof r.guess === "string" ? r.guess : null, right: r.right === true ? true : r.right === false ? false : null, ...(r.at ? { at: r.at } : {}) };
  }
  return st;
}

export const isUnlocked = (state, termId) => Object.prototype.hasOwnProperty.call(state.unlocked, termId);

/** "teach" when the prompt brings something new; "recognition" when EVERY term behind it is already unlocked (the learner has met it before). */
export function promptMode(state, prompt) {
  const ids = prompt.terms ?? [];
  return ids.length > 0 && ids.every((id) => isUnlocked(state, id)) ? "recognition" : "teach";
}

/**
 * The learner answers a prompt: `guess` is a term id (try-first) or null ("show me").
 * A wrong guess STILL unlocks (stumbling is the lesson). In recognition mode a right guess makes the terms "recognised"; a wrong one leaves them fading.
 * Returns { state, right, mode }.
 */
export function resolvePrompt(state, prompt, guess = null) {
  const mode = promptMode(state, prompt);
  const right = guess == null ? null : prompt.terms.includes(guess);
  const unlocked = { ...state.unlocked };
  for (const id of prompt.terms) {
    const had = unlocked[id];
    if (!had) unlocked[id] = { state: "taught", since: state.clock };
    else if (mode === "recognition") unlocked[id] = { state: right === true ? "recognised" : "fading", since: state.clock };
  }
  return { state: { ...state, unlocked, prompts: { ...state.prompts, [prompt.id]: { guess: guess ?? null, right, ...(state.clock ? { at: state.clock } : {}) } } }, right, mode };
}

/** Time passes: every term that is not already fading starts to fade, and comes back as a recall check. */
export function passTime(state, ticks = 1) {
  const unlocked = {};
  for (const [id, u] of Object.entries(state.unlocked)) unlocked[id] = u.state === "fading" ? u : { state: "fading", since: state.clock + ticks };
  return { ...state, clock: state.clock + ticks, unlocked };
}
export const fadingTerms = (state) => Object.keys(state.unlocked).filter((id) => state.unlocked[id].state === "fading");

/** A recall check on one fading term: a right answer makes it "recognised"; a wrong one leaves it fading. Returns { state, right }. */
export function recall(state, termId, answerTermId) {
  if (!isUnlocked(state, termId)) return { state, right: null };
  const right = answerTermId === termId;
  if (!right) return { state, right };
  return { state: { ...state, unlocked: { ...state.unlocked, [termId]: { state: "recognised", since: state.clock } } }, right };
}

// ---------------------------------------------------------------------------
// The dashboard
// ---------------------------------------------------------------------------

/** { [pillarId]: { unlocked, total } } over the visible lesson. Only terms that are visible count, so a draft never moves a reader's numbers. */
export function pillarProgress(state, lesson) {
  const totals = pillarTotals(lesson);
  const seen = Object.fromEntries(PILLAR_IDS.map((id) => [id, 0]));
  const visible = new Set();
  for (const a of lesson.ayat) for (const w of a.words) for (const p of w.prompts) for (const t of p.termObjs) visible.add(t.id);
  for (const id of visible) if (isUnlocked(state, id)) { const t = lesson.byId.get(id); if (t) seen[t.pillar] += 1; }
  return Object.fromEntries(PILLAR_IDS.map((id) => [id, { unlocked: seen[id], total: totals[id] }]));
}
export const allPillarsUnlocked = (progress) => PILLAR_IDS.every((id) => progress[id].unlocked > 0);
/** The radar's spoke length per pillar: the share unlocked, 0..1. */
export const radarValues = (progress) => PILLAR_IDS.map((id) => (progress[id].total ? progress[id].unlocked / progress[id].total : 0));

/** The loop's meters for one āyah: steps 1-3 by the pillars unlocked, step 4 when every visible prompt of every word is answered. */
export function loopProgress(state, ayah, lesson) {
  const progress = pillarProgress(state, lesson);
  const steps = LOOP_STEPS.slice(0, 3).map((s) => ({ step: s.step, have: s.pillars.filter((id) => progress[id].unlocked > 0).length, of: s.pillars.length }));
  const prompts = ayah.words.flatMap((w) => w.prompts);
  const done = prompts.length > 0 && prompts.every((p) => state.prompts[p.id]);
  return [...steps, { step: 4, have: done ? 1 : 0, of: 1 }];
}

/** Choices for a try-first prompt: the right term(s)' first one plus up to two terms from OTHER pillars, in a fixed order that depends only on the seed. */
export function choicesFor(prompt, lesson, seed = 0) {
  const right = prompt.termObjs?.[0] ?? lesson.byId.get(prompt.terms[0]);
  const own = new Set(prompt.terms);
  const ownPillars = new Set((prompt.termObjs ?? prompt.terms.map((id) => lesson.byId.get(id))).filter(Boolean).map((t) => t.pillar));
  const pool = [];
  for (const a of lesson.ayat) for (const w of a.words) for (const p of w.prompts) for (const t of p.termObjs) if (!own.has(t.id) && !ownPillars.has(t.pillar) && !pool.includes(t.id)) pool.push(t.id);
  const start = pool.length ? Math.abs(seed) % pool.length : 0;
  const picks = pool.length ? [pool[start], pool[(start + Math.max(1, Math.floor(pool.length / 2))) % pool.length]].filter((x, i, arr) => arr.indexOf(x) === i) : [];
  const ids = [right.id, ...picks];
  const rot = Math.abs(seed) % ids.length;
  return ids.map((_, i) => ids[(i + rot) % ids.length]);
}

// ---------------------------------------------------------------------------
// Data validation (pure): the checks the data files must pass. Returns a list of plain problems; empty = valid.
// ---------------------------------------------------------------------------

export function validateData(surah, registry, { quranAyahs = null } = {}) {
  const problems = [];
  const add = (m) => problems.push(m);
  const terms = Array.isArray(registry?.terms) ? registry.terms : [];
  const ids = new Set();
  for (const t of terms) {
    if (!TERM_ID_PATTERN.test(t.id ?? "")) add(`term id "${t.id}" is not a t_<slug> id`);
    if (ids.has(t.id)) add(`duplicate term id ${t.id}`);
    ids.add(t.id);
    if (!PILLAR_IDS.includes(t.pillar)) add(`term ${t.id} has pillar ${t.pillar}`);
    if (!["Nahw", "Sarf"].includes(t.lens)) add(`term ${t.id} has lens ${t.lens}`);
    if (!t.term || !t.rule) add(`term ${t.id} lacks a name or a rule`);
    if (!["live", "draft"].includes(t.status)) add(`term ${t.id} has status ${t.status}`);
    if (t.suggested === true && t.status !== "draft" && !t.approvedBy) add(`suggested term ${t.id} must be a draft until the Owner has approved it (approvedBy)`);
  }
  const byId = new Map(terms.map((t) => [t.id, t]));
  const promptIds = new Set();
  const seenAyah = new Set();
  for (const a of surah?.ayat ?? []) {
    if (seenAyah.has(a.ayah)) add(`duplicate ayah ${a.ayah}`);
    seenAyah.add(a.ayah);
    if (!["live", "draft"].includes(a.status)) add(`ayah ${a.ayah} has status ${a.status}`);
    const qa = quranAyahs ? quranAyahs.find((x) => x.ayah === a.ayah) : null;
    if (quranAyahs && !qa) add(`ayah ${a.ayah} is not in the Qur'an data`);
    if (qa && qa.words.length !== a.words.length) add(`ayah ${a.ayah} has ${a.words.length} words, the Qur'an data has ${qa.words.length}`);
    for (const w of a.words ?? []) {
      const qw = qa?.words.find((x) => x.position === w.position);
      if (qa && !qw) add(`ayah ${a.ayah} word ${w.position} is not in the Qur'an data`);
      if (qw && letterCount(qw.arabic) !== w.letters) add(`ayah ${a.ayah} word ${w.position}: ${w.letters} letters recorded, the Qur'an data has ${letterCount(qw.arabic)}`);
      for (const p of w.prompts ?? []) {
        if (!PROMPT_ID_PATTERN.test(p.id ?? "")) add(`prompt id "${p.id}" is malformed`);
        if (promptIds.has(p.id)) add(`duplicate prompt id ${p.id}`);
        promptIds.add(p.id);
        if (!p.clue || !p.question) add(`prompt ${p.id} lacks a clue or a question`);
        if (!p.terms?.length) add(`prompt ${p.id} has no terms`);
        for (const tid of p.terms ?? []) {
          const t = byId.get(tid);
          if (!t) add(`prompt ${p.id} names unknown term ${tid}`);
          else if (promptStatus(a, p) === "live" && t.status !== "live") add(`live prompt ${p.id} uses draft term ${tid}`);
        }
        for (const s of p.spans ?? []) {
          if (!SPAN_KINDS.includes(s.kind)) add(`prompt ${p.id} has span kind ${s.kind}`);
          if (s.kind === "letters" && !(s.from >= 0 && s.n >= 1 && s.from + s.n <= w.letters)) add(`prompt ${p.id}: span ${s.from}+${s.n} runs outside ${w.letters} letters`);
          if (s.kind === "mark" && !(s.letter >= 0 && s.letter < w.letters)) add(`prompt ${p.id}: mark span names letter ${s.letter} of ${w.letters}`);
        }
        if (!(p.spans?.length > 0)) add(`prompt ${p.id} marks nothing`);
      }
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------
// The saved form, and merging two copies of it (this device's and the account's).
// docs/governance/2026-12-05-stumble-unlocks-in-the-account.md section 7 step 3: merge by `since`, the later wins.
// "Start again" deletes nothing (I4): what was forgotten stays in the saved form as `state: "forgotten"` (a prompt as `forgotten: true`),
// stamped with the moment it was forgotten, so the other device's older copy does not bring it back.
// ---------------------------------------------------------------------------

const FORGOTTEN = "forgotten";
const RANK = Object.freeze({ [FORGOTTEN]: 0, taught: 1, fading: 2, recognised: 3 }); // only for two entries stamped the same moment
const num0 = (x) => (Number.isFinite(x) ? x : 0);

/** A saved copy (anything: this device's, or the account's documents) made safe: unknown ids, states and shapes are dropped. */
export function restoreSaved(raw) {
  const out = { clock: 0, unlocked: {}, prompts: {} };
  if (!raw || typeof raw !== "object") return out;
  out.clock = Math.max(0, num0(raw.clock));
  for (const [id, u] of Object.entries(raw.unlocked ?? {})) {
    if (TERM_ID_PATTERN.test(id) && u && RANK[u.state] !== undefined) out.unlocked[id] = { state: u.state, since: num0(u.since) };
  }
  for (const [id, r] of Object.entries(raw.prompts ?? {})) {
    if (!PROMPT_ID_PATTERN.test(id) || !r) continue;
    out.prompts[id] = r.forgotten === true ? { forgotten: true, at: num0(r.at) }
      : { guess: typeof r.guess === "string" ? r.guess : null, right: r.right === true ? true : r.right === false ? false : null, at: num0(r.at) };
  }
  return out;
}

/** Two saved copies as one: nothing either knows is lost; for the same term or prompt the later stamp wins (`a` on a dead tie of two answers). */
export function mergeSaved(a, b) {
  const x = restoreSaved(a), y = restoreSaved(b);
  const unlocked = { ...x.unlocked }, prompts = { ...x.prompts };
  for (const [id, u] of Object.entries(y.unlocked)) {
    const had = unlocked[id];
    if (!had || u.since > had.since || (u.since === had.since && RANK[u.state] > RANK[had.state])) unlocked[id] = u;
  }
  for (const [id, r] of Object.entries(y.prompts)) {
    const had = prompts[id];
    if (!had || r.at > had.at || (r.at === had.at && had.forgotten && !r.forgotten)) prompts[id] = r;
  }
  return { clock: Math.max(x.clock, y.clock), unlocked, prompts };
}

/** The page's state: the saved copy without what was forgotten. */
export function liveState(saved) {
  const s = restoreSaved(saved);
  return restoreState({
    clock: s.clock,
    unlocked: s.unlocked,
    prompts: Object.fromEntries(Object.entries(s.prompts).filter(([, r]) => !r.forgotten)),
  });
}

/** "Start again": every term and prompt kept, marked forgotten at this moment. */
export function forgetAll(saved, now) {
  const s = restoreSaved(saved);
  return {
    clock: Math.max(s.clock, now),
    unlocked: Object.fromEntries(Object.keys(s.unlocked).map((id) => [id, { state: FORGOTTEN, since: now }])),
    prompts: Object.fromEntries(Object.keys(s.prompts).map((id) => [id, { forgotten: true, at: now }])),
  };
}

/** The sūrah a prompt id belongs to (its account document). */
export const promptSurah = (promptId) => +/^s(\d+)-/.exec(promptId)?.[1] || 0;

/** The next stamp: the time now, and always later than the last one, so "the later wins" holds across devices. */
export const stamp = (state, now = Date.now()) => ({ ...state, clock: Math.max(state.clock + 1, now) });
