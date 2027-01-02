// J195 stage 1 (the Owner, 27 Dec 2026: "Yes, follow the plan"): headings and section titles the Owner can edit
// himself, for all users. PURE: no DOM and no Firestore here (titles-store.js reads and writes, titles-editor.js draws).
//
// Each editable title has a PERMANENT id. Every mention of it takes its wording from that id (titleText / data-title-id),
// so a title can never be changed in one place and left old in another. The app's own wording stays where it is (t() and
// bn.js); an edit only LAYS OVER it, and remembers the wording it replaced, so a later release that changes the app's own
// words is shown in the list instead of being silently covered.
//
// The doc is appSettings/wording: { titles: { <id>: { en: { text, was, off }, bn: { text, was, off } } } }.
// I4 / keep1116: "Put the original back" sets off:true and keeps the text; nothing saved is removed.

export const TITLES_DOC_ID = "wording";
export const TITLES_CACHE_KEY = "mmsa.wording";
export const TITLE_MAX = 80;
export const TITLE_LANGS = Object.freeze(["en", "bn"]);

const CARD = "Word card (tap a word in the Qur'an)";
const AYAH = "Āyah card (tap an āyah number)";

/** id -> the app's own English words (the bn words are bn.js's, or `bn` when the page writes them itself) and where it shows. */
export const TITLES = Object.freeze({
  "word.progress": { en: "Word progress", where: [`${CARD}: heading of the marking box on a phone`] },
  "record": { en: "Record Your Progress", alsoEn: ["Record your Progress"], where: [`${CARD}: heading of the marking box on a computer`, "Āyah card: the section title", "Quran Study Read bar and ☰ menu: the Record button", "Beside the Read view: the Note pane's buttons"] },
  "status": { en: "Know Your Status", where: [`${CARD}: heading of the right-hand box on a computer`, "Quran Study: the Know Your Status window, the wheel bar, Read bar and ☰ menu", "Beside the Read view: the Note pane's buttons"] },
  "status.data": { en: "Know Your Progress of Words", bn: "শব্দে আপনার অগ্রগতি জানুন", where: [`${CARD}: the switch above the progress figures`] },
  "mark.word": { en: "Mark the Word", where: [`${CARD}: above the six mark buttons`] },
  "known.how": { en: "How You Already Knew this Word", bn: "এই শব্দটি আপনি কীভাবে আগে থেকেই জানতেন", where: [`${CARD}: the Already Known switch`, "Know Your Status: the Marks wheel's gold ring"] },
  "learn.next": { en: "Learn the Next Word", where: [`${CARD}: the purple bar`] },
  "effort.surah": { en: "How hard was it, in this sūrah", where: [`${CARD}: the table switch under the marks`] },
  // Stage 2: the other Study and card headings. `key` is the bn.js key when the page's words differ from it.
  "approach.take": { en: "Take an Approach", where: [`${AYAH}: section title and its list`, "Quran Study: the wheel's centre, the Read bar, the ☰ menu and Explore's list", "Beside the Read view: the Note pane's buttons"] },
  "approach.status": { en: "Status of Approach", key: "Status of Approach:", where: [`${AYAH}: section title`] },
  "understanding.mark": { en: "Mark Your Level of Understanding", where: [`${AYAH}: section title`] },
  "related.ayat": { en: "Related āyāt", where: [`${AYAH}: section title`] },
  "related.hadith": { en: "Related hadith", where: [`${AYAH}: section title`] },
  "connected.ayat": { en: "Connected āyāt", where: [`${AYAH}: section title`] },
  "related.connected": { en: "Related and Connected", where: [`Unit cards: section title`] },
  "full.text": { en: "Full text", where: [`${AYAH} and unit cards: heading of the text side`] },
  "word.dictionary": { en: "Dictionary", where: [`${CARD}: the Dictionary heading`] },
  "root.family": { en: "The root's words, by meaning", where: [`${CARD}: Root and Family headings`] },
  "root.render": { en: "How the translation renders each word", where: [`${CARD}: Family table heading`] },
  "learn.list": { en: "Learn next", where: ["Quran Study: the Learn next page, its heading and the way back to it"] },
  "reads.last": { en: "Your last reads", where: ["Quran Study: the Read contents list"] },
  "search.quran": { en: "Search the Qur'an", where: ["Quran Study: the search window, its button and the Options heading"] },
  "copy.ayat": { en: "Copy āyāt", where: ["Quran Study: the Copy window's heading"] },
  "play.options": { en: "Play options", where: ["Quran Study: the Play window's heading"] },
  // Stage 3: menus and tabs. `alsoWord` marks a name that is also an ordinary word in the app (a field label, a
  // short tile name), so only the menu or tab itself carries it; titles-bound checks those elements one by one.
  "tab.approach": { en: "Approach", alsoWord: true, where: ["Quran Study: the first tab at the bottom"] },
  "tab.study": { en: "Study", where: ["Quran Study: the Study tab at the bottom and its group in the quick menu"] },
  "tab.explore": { en: "Explore", where: ["Quran Study: the Explore tab at the bottom and its window"] },
  "tab.map": { en: "The Map", where: ["Quran Study: the last tab at the bottom (Mapping My Journey)"] },
  "menu.read": { en: "Read", where: ["Quran Study: Study menu, wheel bar, the Read list's heading and ways back to it"] },
  "menu.notes": { en: "Notes", where: ["Quran Study: Study menu, quick buttons and the Note pane beside the Read view"] },
  "menu.writing": { en: "Writing sheet", where: ["Quran Study: Study menu", AYAH] },
  "menu.vocabulary": { en: "Vocabulary", where: ["Quran Study: Study menu, the Vocabulary window and Learn next"] },
  "menu.stumble": { en: "Stumble to Unlock", where: ["Quran Study: Study menu"] },
  "menu.options": { en: "Options", where: ["Quran Study: the last item in the Study menu"] },
  "level.root": { en: "Root", bn: "মূল", alsoWord: true, where: [`${CARD}: the second level tab`, "Learn next: the level buttons"] },
  "level.family": { en: "Family", alsoWord: true, where: [`${CARD}: the third level tab`, "Learn next: the level buttons"] },
  "level.tasrif": { en: "Taṣrīf", alsoWord: true, where: [`${CARD}: the fourth level tab`, "Learn next: the level buttons"] },
  "level.depth": { en: "Depth", alsoWord: true, where: [`${CARD}: the fifth level tab`, "Learn next: the level buttons"] },
  // Stage 4: the top bar, its module menus and each module page's heading. alsoWord: only the button, menu item or
  // heading carries the name; sentences that mention a module keep the app's words.
  "bar.home": { en: "Home", alsoWord: true, where: ["Every page: the Home button in the top bar"] },
  "bar.modules": { en: "Modules", alsoWord: true, where: ["Every page: the Modules button in the top bar"] },
  "bar.operation": { en: "Operation", alsoWord: true, where: ["Every page: the Operation button in the top bar"] },
  "bar.bookmark": { en: "Bookmark", alsoWord: true, where: ["Every page: the Bookmark button in the top bar"] },
  "module.quran": { en: "Quran Study", alsoWord: true, where: ["Modules menu, top bar"] },
  "module.deen": { en: "Deen Study", alsoWord: true, where: ["Modules menu, top bar", "That page's heading"] },
  "module.arabic": { en: "Arabic", alsoWord: true, where: ["Modules menu, top bar"] },
  "module.hadith": { en: "Hadith", alsoWord: true, where: ["Modules menu, top bar"] },
  "module.dua": { en: "Dua Study", alsoWord: true, where: ["Modules menu, top bar", "That page's heading"] },
  "module.general": { en: "General Study", alsoWord: true, where: ["Modules menu, top bar", "That page's heading"] },
  "module.naturelife": { en: "Nature-Life", alsoWord: true, where: ["Modules menu, top bar", "That page's heading"] },
  "module.lifeskill": { en: "Life Skill", alsoWord: true, where: ["Modules menu, top bar", "That page's heading"] },
  "module.health": { en: "Health", alsoWord: true, where: ["Modules menu, top bar", "That page's heading"] },
  "module.ldog": { en: "Learn Deen On-the-Go", alsoWord: true, where: ["Modules menu, top bar", "That page's heading"] },
  "module.asma": { en: "Asma ul Husna", alsoWord: true, where: ["Modules menu, top bar", "That page's heading"] },
  "module.classes": { en: "Classes", alsoWord: true, where: ["Operation menu, top bar", "That page's heading"] },
  "module.curriculum": { en: "Curriculum", alsoWord: true, where: ["Operation menu, top bar", "That page's heading"] },
  "module.courses": { en: "Course Offers", alsoWord: true, where: ["Operation menu, top bar", "That page's heading"] },
  "module.homework": { en: "Homework", alsoWord: true, where: ["Operation menu, top bar", "That page's heading"] },
  "module.records": { en: "Records", alsoWord: true, where: ["Operation menu, top bar", "That page's heading"] },
  "module.monitor": { en: "Monitor", alsoWord: true, where: ["Operation menu, top bar", "That page's heading"] },
  "heading.arabic": { en: "Arabic Language", alsoWord: true, where: ["The Arabic page's heading"] },
  "heading.hadith": { en: "Hadith Study", alsoWord: true, where: ["The Hadith page's heading"] },
});

/** Top bar menu links (nav.js), by page. */
export const NAV_TITLE_IDS = Object.freeze({
  "quranrevival.html": "module.quran",
  "deen-study.html": "module.deen",
  "arabic-study.html": "module.arabic",
  "hadith-study.html": "module.hadith",
  "dua-study.html": "module.dua",
  "general-study.html": "module.general",
  "naturelife-study.html": "module.naturelife",
  "life-skill.html": "module.lifeskill",
  "health-study.html": "module.health",
  "ldog-study.html": "module.ldog",
  "asma-study.html": "module.asma",
  "classes.html": "module.classes",
  "curriculum.html": "module.curriculum",
  "course-offers.html": "module.courses",
  "homework.html": "module.homework",
  "records.html": "module.records",
  "monitor.html": "module.monitor",
});

/** Module page headings, by page: applyTitles marks them, so no module's own page needs editing. */
export const PAGE_HEADINGS = Object.freeze({
  "deen-study.html": "module.deen",
  "dua-study.html": "module.dua",
  "general-study.html": "module.general",
  "naturelife-study.html": "module.naturelife",
  "life-skill.html": "module.lifeskill",
  "health-study.html": "module.health",
  "ldog-study.html": "module.ldog",
  "asma-study.html": "module.asma",
  "classes.html": "module.classes",
  "curriculum.html": "module.curriculum",
  "course-offers.html": "module.courses",
  "homework.html": "module.homework",
  "records.html": "module.records",
  "monitor.html": "module.monitor",
  "arabic-study.html": "heading.arabic",
  "hadith-study.html": "heading.hadith",
});

export const TITLE_IDS = Object.freeze(Object.keys(TITLES));

const langOf = (lang) => (lang === "bn" ? "bn" : "en");

/** Titles are plain text. Markup characters are taken out and a straight quote becomes a curly one, because a title also
 *  lands inside attributes and the wheel's SVG centre, not only in escaped text. */
export function cleanTitle(text) {
  return typeof text === "string" ? text.replace(/[<>]/g, "").replace(/"/g, "\u201d").replace(/\s+/g, " ").trim().slice(0, TITLE_MAX) : "";
}

/** Anything read back (the doc or the cache) is checked: only known ids, known languages and real text survive. Never throws. */
export function cleanSettings(raw) {
  const titles = {};
  const src = raw && typeof raw === "object" && raw.titles && typeof raw.titles === "object" ? raw.titles : {};
  for (const id of TITLE_IDS) {
    const one = src[id];
    if (!one || typeof one !== "object") continue;
    const clean = {};
    for (const l of TITLE_LANGS) {
      const e = one[l];
      if (!e || typeof e !== "object") continue;
      const text = cleanTitle(e.text);
      if (text) clean[l] = { text, was: cleanTitle(e.was), off: e.off === true };
    }
    if (Object.keys(clean).length) titles[id] = clean;
  }
  return { titles };
}

let current = { titles: {} };

export function setTitleSettings(raw) { current = cleanSettings(raw); return current; }
export function titleSettings() { return current; }

/** The Owner's words for this id in this language, or null when there are none. */
export function titleOverride(id, lang, settings = current) {
  const e = settings?.titles?.[id]?.[langOf(lang)];
  return e && !e.off ? e.text : null;
}

/** The words to show: the Owner's when there are some, else exactly what the app would have shown (`original`). */
export function titleText(id, original, lang, settings = current) {
  return titleOverride(id, lang, settings) ?? original;
}

/** A NEW settings with the Owner's words for `id` in `lang`. An empty text puts the app's words back (kept, switched off). */
export function withTitle(settings, id, lang, text, was) {
  const s = cleanSettings(settings);
  if (!TITLES[id]) return s;
  const l = langOf(lang), v = cleanTitle(text), prev = s.titles[id]?.[l];
  const titles = { ...s.titles };
  if (v && v !== cleanTitle(was)) titles[id] = { ...(titles[id] ?? {}), [l]: { text: v, was: cleanTitle(was), off: false } };
  else if (prev) titles[id] = { ...titles[id], [l]: { ...prev, off: true } };
  return { titles };
}

/** True when the app's own words changed since the Owner wrote his, so he should look again. His words stay until he does. */
export function appWordingChanged(id, lang, appWording, settings = current) {
  const e = settings?.titles?.[id]?.[langOf(lang)];
  return !!(e && !e.off && e.was && cleanTitle(appWording) && e.was !== cleanTitle(appWording));
}

/** The Home button is each page's own static markup, and so are the headings: they are marked here, once. */
function markShared(root) {
  if (!root?.querySelector) return;
  const mark = (el, id) => { if (el && !el.hasAttribute("data-title-id")) el.setAttribute("data-title-id", id); };
  mark(root.querySelector(".nav-cat-home > summary"), "bar.home");
  const page = globalThis.location?.pathname.split("/").pop();
  if (PAGE_HEADINGS[page]) mark(root.querySelector("h1 > a.app-title-home") ?? root.querySelector("h1"), PAGE_HEADINGS[page]);
}

/** Puts every element's own words back, so a language switch translates from them and not from the Owner's. */
export function restoreTitles(root) {
  root?.querySelectorAll?.("[data-title-shown]").forEach((el) => {
    const node = el.firstChild;
    if (node?.nodeType === 3 && node.nodeValue === el.dataset.titleShown) node.nodeValue = el.dataset.titleOriginal;
    delete el.dataset.titleShown;
  });
}

/** For markup a pure renderer builds (nav.js): the words to show and the attributes applyTitles needs later. */
export function titleMarkup(id, original, lang, settings = current) {
  const shown = titleText(id, original, lang, settings);
  const a = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return { attrs: ` data-title-id="${id}" data-title-original="${a(original)}" data-title-shown="${a(shown)}"`, text: shown.replace(/&/g, "&amp;") };
}

/** Static markup: every element carrying data-title-id takes its words from the id. The element's own first words are kept
 *  (data-title-original) so putting the original back is exact. Elements that are not there are simply not there. */
export function applyTitles(root, lang, settings = current) {
  markShared(root);
  root?.querySelectorAll?.("[data-title-id]").forEach((el) => {
    const id = el.getAttribute("data-title-id");
    if (!TITLES[id]) return;
    // The text NODE is changed, not the element: translateStatic() remembers each node's own English, so a language switch
    // puts it back, and the words it then shows become the new original here.
    const node = el.firstChild;
    if (!node || node.nodeType !== 3) return;
    if (el.dataset.titleShown !== node.nodeValue) el.dataset.titleOriginal = node.nodeValue;
    const next = titleText(id, el.dataset.titleOriginal, lang, settings);
    if (node.nodeValue !== next) node.nodeValue = next;
    el.dataset.titleShown = next;
  });
}
