// Word groups in Learn next (the Owner, 14 Dec 2026: "Build a lists of words with meaning, uses, Ayah references, study
// pathways for prepositions, with same study progress connected to word card", then "Build with all pathway and attach
// this in Vocab list", then "Also build another list of كَنَ variety", then, for six more groups, "Do all. Ma Shaa Allah", then "Add قَلَ group too. In كَنَ group, add all those different forms of it", then, PCF MSA J168, a Connector words list: "Joining + linking"; built by tools/quran-data-pull/build-word-group-connectors.mjs). An item may carry `forms`: every written form with its count. One file per group under tools/quran-data-pull/output/word-groups/, fetched on FIRST USE only
// (I9), then cached. Read-only: no Firestore here. The page writes the marks through the Word card's own lemma mark.
//
// A group file ("word-group:v1"): items (each with a mark `key`: the dictionary word, or "prefix:" + the letter for a
// joined letter that has no dictionary word), paths (each a list of steps naming item ids), āyāt for the examples.
const BASE = "/tools/quran-data-pull/output/word-groups/";
export const WORD_GROUPS = Object.freeze([
  { id: "prepositions", en: "Prepositions", bn: "অব্যয় (হরফে জার)" },
  { id: "kana", en: "Kāna and its sisters", bn: "কানা ও তার বোনেরা" },
  { id: "qala", en: "Qāla and its forms", bn: "কালা ও তার রূপগুলো" },
  { id: "inna", en: "Inna and its sisters", bn: "ইন্না ও তার বোনেরা" },
  { id: "zanna", en: "Ẓanna and its sisters", bn: "যান্না ও তার বোনেরা" },
  { id: "kada", en: "Kāda and its sisters", bn: "কাদা ও তার বোনেরা" },
  { id: "questions", en: "Question words", bn: "প্রশ্নবোধক শব্দ" },
  { id: "negation", en: "Negation words", bn: "না-বোধক শব্দ" },
  { id: "conditions", en: "Condition words", bn: "শর্তবোধক শব্দ" },
  { id: "connectors", en: "Connector words", bn: "সংযোজক শব্দ" }, // PCF MSA J168 (the Owner, 24 Dec 2026: "Joining + linking"); the Bangla name awaits the Owner's check
]);
export const WG_STATES = Object.freeze(["not_started", "learning", "practising", "achieved", "mastered"]);
const cache = new Map();

export function loadWordGroup(id, fetchImpl = fetch) {
  if (!WORD_GROUPS.some((g) => g.id === id)) return Promise.reject(new Error(`Unknown word group: ${id}`));
  if (!cache.has(id)) cache.set(id, fetchImpl(`${BASE}${id}.json`).then((res) => {
    if (!res.ok) throw new Error(`Couldn't load the ${id} list (HTTP ${res.status}).`);
    return res.json();
  }).then((data) => {
    if (data?.format !== "word-group:v1" || !Array.isArray(data.items) || !Array.isArray(data.paths)) throw new Error(`The ${id} list is not in the expected format.`);
    return data;
  }).catch((error) => { cache.delete(id); throw error; }));
  return cache.get(id);
}

export const isKnownState = (s) => s === "achieved" || s === "mastered";

/** The steps of one path, each with its items, how many are known and the running share of the group's places. */
export function pathSteps(group, pathId, stateOf) {
  const byId = new Map(group.items.map((it) => [it.id, it]));
  const path = group.paths.find((p) => p.id === pathId) ?? group.paths[0];
  let running = 0;
  const steps = path.steps.map((s) => {
    const items = s.ids.map((id) => byId.get(id)).filter(Boolean);
    const known = items.filter((it) => isKnownState(stateOf(it))).length;
    const own = items.filter((it) => it.kind !== "near").reduce((n, it) => n + (it.n || 0), 0);
    running += own;
    const j30 = items.reduce((n, it) => n + (it.j30 || 0), 0);
    return { step: s, items, known, share: own && group.total ? Math.round((100 * running) / group.total) : 0, j30 };
  });
  return { path, steps };
}

/** The āyah's words with word `position` (1-based) marked. */
export function ayahWithMark(group, key, position, esc) {
  const a = group.ayahs?.[key];
  if (!a) return "";
  return a.w.map((w, i) => (i === position - 1 ? `<mark>${esc(w)}</mark>` : esc(w))).join(" ");
}
