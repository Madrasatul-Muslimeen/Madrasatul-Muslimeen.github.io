// Stumble to Unlock -- the PILLAR LISTS (the Owner, 5 Dec 2026): each of the nine grammar pillars as a list a learner can study on its own, one page with an on/off
// switch per category. Pure, like stumble-model.js: no page, no network, no storage, no imports. The page draws it; data/stumble/pillar-lists.json holds grammar tables only.
// A list entry names the lesson TERMS it stands for (`termIds`), so "where did I meet this?" and "study this list" prompts are derived from the lesson data,
// never from Qur'an text stored here. Drafts (status "draft") stay hidden from ordinary readers, exactly as in the lesson (the Owner-review switch).

export const LIST_ID_PATTERN = /^pl_p[1-9]$/;
export const ENTRY_ID_PATTERN = /^pe_p[1-9]_[a-z0-9]+(_[a-z0-9]+)*$/;
export const VERB_FORM_NUMERALS = Object.freeze(["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"]);
/** The ONE place the verb-form section reads from: the Word Card's own table (one home per part). The lists never hold a copy of it. */
export const VERB_FORMS_SOURCE = Object.freeze({ module: "word-grammar-tables.js", export: "FORM_NAMES" });

/**
 * The ten derived verb forms as rows, READ from the Word Card's table (`formNames` is its FORM_NAMES, handed in by the page): [{ no, roman, past, present, masdar, meaning, termId }].
 * `termIdsByForm` (from the list's section) ties a form to its lesson term, so the row can open "where I met this" like any entry.
 */
export function verbFormRows(formNames, { lang = "en", termIdsByForm = {} } = {}) {
  const rows = [];
  for (let n = 1; n <= 10; n++) {
    const f = formNames?.[n];
    if (!f) continue;
    rows.push({ no: n, roman: f.roman, past: f.past, present: f.present, masdar: f.masdar ?? null, meaning: (lang === "bn" ? f.bn : f.en) || f.en || "", termId: termIdsByForm[String(n)] ?? null });
  }
  return rows;
}

/** What the reader may see: drafts only with includeDraft. A list with no visible entry is dropped (a live list never shows a draft entry). */
export function visibleLists(data, { includeDraft = false } = {}) {
  const out = [];
  for (const list of data?.lists ?? []) {
    if (!includeDraft && list.status !== "live") continue;
    const entries = (list.entries ?? []).filter((e) => includeDraft || e.status === "live");
    if (entries.length) out.push({ ...list, entries });
  }
  return out.sort((a, b) => a.pillar - b.pillar);
}

export const listForPillar = (lists, pillar) => lists.find((l) => l.pillar === pillar) ?? null;

/** The list a learner should be prompted to when a term is unlocked: the list (in this reader's view) whose entries name that term, preferring the term's own pillar. */
export function listForTerm(lists, termId, pillar = null) {
  const hits = lists.filter((l) => l.entries.some((e) => e.termIds.includes(termId)));
  return hits.find((l) => l.pillar === pillar) ?? hits[0] ?? null;
}
export const entryForTerm = (list, termId) => list?.entries.find((e) => e.termIds.includes(termId)) ?? null;

/** The prompts (āyah, word position, prompt id) in the visible lesson that brought up any of the entry's terms: "tap an entry to see the āyāt". */
export function entryAyat(entry, lesson) {
  const want = new Set(entry.termIds ?? []);
  const out = [];
  for (const a of lesson?.ayat ?? []) for (const w of a.words) for (const p of w.prompts) if (p.terms.some((id) => want.has(id))) out.push({ ayah: a.ayah, position: w.position, promptId: p.id });
  return out;
}

// ---------------------------------------------------------------------------
// The on/off switch per category (pillar). All on by default; saved by the page in this browser only.
// ---------------------------------------------------------------------------
export function createPrefs() { return { off: {} }; }
export function restorePrefs(raw) {
  const p = createPrefs();
  if (raw && typeof raw === "object" && raw.off && typeof raw.off === "object") for (const [k, v] of Object.entries(raw.off)) if (/^[1-9]$/.test(k) && v === true) p.off[k] = true;
  return p;
}
export const isListOn = (prefs, pillar) => prefs.off[String(pillar)] !== true;
export function setListOn(prefs, pillar, on) {
  const off = { ...prefs.off };
  if (on) delete off[String(pillar)]; else off[String(pillar)] = true;
  return { off };
}
/** The lists to draw, in pillar order, with the switched-off categories left out. */
export const shownLists = (lists, prefs) => lists.filter((l) => isListOn(prefs, l.pillar));

// ---------------------------------------------------------------------------
// The quick quiz: "which entry is this?" from an entry's hint, choosing among the list's own entries. Deterministic from the seed.
// ---------------------------------------------------------------------------
export function quizFor(list, seed = 0) {
  const entries = list?.entries ?? [];
  if (entries.length < 2) return null;
  const i = Math.abs(seed) % entries.length;
  const right = entries[i];
  const others = entries.filter((e) => e.id !== right.id);
  const picks = [others[Math.abs(seed * 7 + 1) % others.length], others[Math.abs(seed * 13 + 3) % others.length]].filter((e, k, a) => a.findIndex((x) => x.id === e.id) === k);
  const ids = [right.id, ...picks.map((e) => e.id)];
  const rot = Math.abs(seed) % ids.length;
  return { question: right.hint.en, answer: right.id, options: ids.map((_, k) => ids[(k + rot) % ids.length]) };
}

// ---------------------------------------------------------------------------
// Validation (pure): problems as plain strings; empty = valid.
// ---------------------------------------------------------------------------
const QURAN_KEYS = ["uthmaniText", "transliteration", "translation", "translations"];
export function validateLists(data, registry, { formNames = null } = {}) {
  const problems = [];
  const add = (m) => problems.push(m);
  const termIds = new Set((registry?.terms ?? []).map((t) => t.id));
  const listIds = new Set(), entryIds = new Set(), pillars = new Set();
  for (const l of data?.lists ?? []) {
    if (!LIST_ID_PATTERN.test(l.id ?? "")) add(`list id "${l.id}" is not pl_p<1-9>`);
    if (listIds.has(l.id)) add(`duplicate list id ${l.id}`);
    listIds.add(l.id);
    if (l.id !== `pl_p${l.pillar}`) add(`list ${l.id} does not match its pillar ${l.pillar}`);
    if (pillars.has(l.pillar)) add(`two lists for pillar ${l.pillar}`);
    pillars.add(l.pillar);
    if (!["live", "draft"].includes(l.status)) add(`list ${l.id} has status ${l.status}`);
    if (!l.title?.en || !l.summary?.en) add(`list ${l.id} lacks a title or a summary`);
    const colKeys = (l.columns ?? []).map((c) => c.key);
    if (!colKeys.length || new Set(colKeys).size !== colKeys.length) add(`list ${l.id} has missing or duplicate columns`);
    if (!(l.entries?.length >= 3)) add(`list ${l.id} has fewer than 3 entries`);
    for (const e of l.entries ?? []) {
      if (!ENTRY_ID_PATTERN.test(e.id ?? "")) add(`entry id "${e.id}" is malformed`);
      else if (!e.id.startsWith(`pe_p${l.pillar}_`)) add(`entry ${e.id} is not in pillar ${l.pillar}'s family`);
      if (entryIds.has(e.id)) add(`duplicate entry id ${e.id}`);
      entryIds.add(e.id);
      if (!["live", "draft"].includes(e.status)) add(`entry ${e.id} has status ${e.status}`);
      if (l.status === "live" && e.status !== "live") add(`live list ${l.id} holds draft entry ${e.id}`);
      if (!e.title || !e.hint?.en) add(`entry ${e.id} lacks a title or a hint`);
      for (const k of colKeys) if (typeof e.cells?.[k] !== "string" || !e.cells[k]) add(`entry ${e.id} has no cell for column ${k}`);
      for (const k of Object.keys(e.cells ?? {})) if (!colKeys.includes(k)) add(`entry ${e.id} has a cell for unknown column ${k}`);
      for (const id of e.termIds ?? []) if (!termIds.has(id)) add(`entry ${e.id} names unknown term ${id}`);
    }
  }
  for (let p = 1; p <= 9; p++) if (!pillars.has(p)) add(`no list for pillar ${p}`);
  // The Owner's wish: the ten derived verb forms are SHOWN in the Roots & Patterns list. One home per part: they are READ from the Word Card's own table at render time,
  // so the lists must hold NO copy of them (no entry, no cell), and the section must name that source.
  const nine = (data?.lists ?? []).find((l) => l.pillar === 9);
  const sec = (nine?.sections ?? []).find((x) => x.kind === "verbForms");
  if (!sec) add("the Roots & Patterns list has no verb-forms section");
  else {
    if (sec.source?.module !== VERB_FORMS_SOURCE.module || sec.source?.export !== VERB_FORMS_SOURCE.export) add(`the verb-forms section must read from ${VERB_FORMS_SOURCE.module}#${VERB_FORMS_SOURCE.export}`);
    for (const [n, id] of Object.entries(sec.termIdsByForm ?? {})) if (!termIds.has(id)) add(`verb-forms section names unknown term ${id} for form ${n}`);
  }
  if ((data?.lists ?? []).some((l) => l.entries.some((e) => /^pe_p9_form_/.test(e.id)))) add("a verb-form entry is stored in the lists (it must be read from the Word Card's table)");
  if (formNames) {
    const have = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => formNames[n]?.past).length;
    if (have !== 10) add(`the Word Card's table holds only ${have} of forms I to X`);
    const patterns = Object.values(formNames).flatMap((f) => [f.past, f.present, f.masdar].filter(Boolean));
    for (const l of data?.lists ?? []) for (const e of l.entries) for (const [k, v] of Object.entries(e.cells ?? {})) if (patterns.includes(v)) add(`entry ${e.id} copies a verb-form pattern from the Word Card (${k})`);
  }
  const walk = (o) => { let n = 0; if (Array.isArray(o)) o.forEach((x) => { n += walk(x); }); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (QURAN_KEYS.includes(k)) n++; n += walk(v); } return n; };
  if (walk(data) > 0) add("Qur'an text keys are stored in the lists");
  return problems;
}
