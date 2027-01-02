// "Why this approach?" on the Approach Card (the Owner, 2 Jan 2027; docs/reports/2027-01-02-ac-why-this-approach-owner-brief.md).
// The Owner's own references per Approach, each shown as full Arabic, English and Bangla taken from the app's own Qur'an and
// Hadith text (never typed or machine-written here). The Admin may add, edit and delete them; what is saved lives in
// appSettings/approachWhy (signed-in users read, the legacy Admin writes: the existing rule, so no Rules change). Nothing here is
// read at startup (I9): the document and the texts load the first time the section is opened.

import { getDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { createDocument, updateDocument } from "./envelope.js";
import { LEGACY } from "./collections.js";
import { getSurah } from "./quran-data.js";
import { t } from "./i18n.js";
import { getAppLang } from "./prefs.js";
import { escapeHtml } from "./html-escape.js";
import { DEFAULT_WHY, DEFAULT_TEXTS } from "./approach-why-data.js";

export { DEFAULT_WHY, DEFAULT_TEXTS };
export const TEXT_KEYS = Object.freeze(["basis", "says", "about", "how"]);

const DOC_ID = "approachWhy";
const CACHE_KEY = "qr.approachWhy";

export const HADITH_BOOKS = Object.freeze({
  bukhari: { uri: "0256Bukhari.Sahih.JK000110-ara1", en: "Sahih al-Bukhari", bn: "সহীহ বুখারী" },
  muslim: { uri: "0261Muslim.Sahih.Shamela0001727-ara1", en: "Sahih Muslim", bn: "সহীহ মুসলিম" },
  abudawud: { uri: "0275AbuDawudSijistani.Sunan.JK000142-ara1", en: "Sunan Abi Dawud", bn: "সুনানে আবু দাউদ" },
  tirmidhi: { uri: "0279Tirmidhi.Sunan.JK000140-ara1", en: "Jami' at-Tirmidhi", bn: "জামে তিরমিযী" },
  nasai: { uri: "0303Nasai.SunanSughra.JK000130-ara1", en: "Sunan an-Nasa'i", bn: "সুনানে নাসাঈ" },
  ibnmajah: { uri: "0273IbnMaja.Sunan.JK000141-ara1", en: "Sunan Ibn Majah", bn: "সুনানে ইবনে মাজাহ" },
  muwatta: { uri: "0179MalikIbnAnas.Muwatta.Shamela0028107-ara1", en: "Muwatta Malik", bn: "মুয়াত্তা মালিক" },
  nawawi40: { uri: "0676Nawawi.ArbacunaNawawiyya.Shamela0012836-ara1", en: "An-Nawawi's Forty", bn: "নববীর চল্লিশ হাদীস" },
});

const intIn = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const str = (v, max = 4000) => (typeof v === "string" ? v.slice(0, max).trim() : "");

/** One entry checked and reduced to its own fields, or null. */
export function cleanEntry(e) {
  if (!e || typeof e !== "object") return null;
  if (e.t === "q") return intIn(e.s, 1, 114) && intIn(e.a, 1, 286) && intIn(e.b, e.a, 286) && e.b - e.a < 20 ? { t: "q", s: e.s, a: e.a, b: e.b } : null;
  if (e.t === "h") return HADITH_BOOKS[e.book] && intIn(e.n, 1, 99999) ? { t: "h", book: e.book, n: e.n } : null;
  if (e.t === "x") {
    const out = { t: "x", ar: str(e.ar), en: str(e.en), bn: str(e.bn), ref: str(e.ref, 500) };
    return out.ar || out.en || out.bn ? out : null;
  }
  return null;
}

export function cleanSettings(raw) {
  const byApproach = {};
  const src = raw && typeof raw === "object" && raw.byApproach && typeof raw.byApproach === "object" ? raw.byApproach : {};
  for (const id of Object.keys(src)) {
    if (/^[\w-]{1,60}$/.test(id) && Array.isArray(src[id])) byApproach[id] = src[id].map(cleanEntry).filter(Boolean).slice(0, 20);
  }
  const textsByApproach = {};
  const own = raw && typeof raw === "object" && raw.textsByApproach && typeof raw.textsByApproach === "object" ? raw.textsByApproach : {};
  for (const id of Object.keys(own)) {
    if (!/^[\w-]{1,60}$/.test(id) || !own[id] || typeof own[id] !== "object") continue;
    textsByApproach[id] = Object.fromEntries(TEXT_KEYS.map((k) => [k, { en: str(own[id][k]?.en), bn: str(own[id][k]?.bn) }]));
  }
  return { byApproach, textsByApproach };
}

/** The Admin's saved words for this Approach, else the app's own, else none. */
export const textsFor = (settings, templateId) => settings?.textsByApproach?.[templateId] ?? DEFAULT_TEXTS[templateId] ?? null;

/** The Admin's saved list for this Approach, else the app's own. */
export function listFor(settings, templateId) {
  const saved = settings?.byApproach?.[templateId];
  return saved ?? DEFAULT_WHY[templateId] ?? [];
}

/** Markers the library's copy of a passage carries ("*", "\ 1 \", a leading "(2699)"): not part of the text. */
export const tidyArabic = (s) => String(s ?? "").replace(/^\s*\(\d+\)\s*/, "").replace(/\\\s*\d+\s*\\/g, " ").replace(/\[\d+\]/g, " ").replace(/\*/g, " ").replace(/\s+/g, " ").trim();

async function loadText(entry) {
  if (entry.t === "x") return { ar: entry.ar, en: entry.en, bn: entry.bn, ref: entry.ref };
  // Loaded only when a text is first drawn, never at startup (I9). foldedText is the Hadith terms rule: Rabb, never "Lord".
  const { foldedText } = await import("./hadith-terms.js");
  if (entry.t === "q") {
    const surah = await getSurah(entry.s);
    const rows = surah.ayahs.filter((x) => Number(x.ayah) >= entry.a && Number(x.ayah) <= entry.b);
    if (rows.length !== entry.b - entry.a + 1) throw new Error("no such āyah");
    const ar = rows.map((r) => r.uthmaniText).join(" ");
    const join = (l) => rows.map((r) => r.translations?.[l] ?? "").join(" ").trim();
    const at = entry.a === entry.b ? `${entry.s}:${entry.a}` : `${entry.s}:${entry.a}-${entry.b}`;
    return { ar, en: foldedText(join("en"), ar), bn: join("bn"), ref: `Quran ${at} · ${surah.surahNameEnglish}` };
  }
  const [{ loadCitedHadith }, { loadOpenitiConcordance }] = await Promise.all([import("./asma-cited-hadith.js"), import("./openiti-corpus.js")]);
  const book = HADITH_BOOKS[entry.book];
  const conc = await loadOpenitiConcordance(book.uri);
  const n = conc?.firstNByCite.get(entry.n);
  if (n === undefined) throw new Error("no such hadith");
  const h = await loadCitedHadith({ openiti: { versionUri: book.uri, n } });
  const ar = tidyArabic(h.arabic);
  return { ar, en: foldedText(h.translations.en?.text ?? "", ar), bn: h.translations.bn?.text ?? "", ref: `${book.en} ${entry.n}` };
}

const loadCache = () => { try { return cleanSettings(JSON.parse(localStorage.getItem(CACHE_KEY) || "null")); } catch { return cleanSettings(null); } };
const keep = (s) => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(s)); } catch { /* storage off or full */ } };

const CSS = `
.ac-why-item { display: grid; grid-template-columns: minmax(0,1fr); gap: 6px; border-bottom: 1px solid var(--card-line, #ddd); padding-bottom: 10px; }
.ac-why-item p { margin: 0; overflow-wrap: anywhere; }
.ac-why-item .ac-why-ar { font: 26px/2 var(--quran-font, 'Amiri', serif); direction: rtl; text-align: center; }
.ac-why-item ~ h4, [data-why-box] h4 { margin: 4px 0 0; font-size: 14px; color: var(--card-heading, #1F3A6E); }
.ac-why-ref { font-size: 13px; color: var(--card-text-muted, #666); }
.ac-why-form { display: grid; gap: 8px; }
.ac-why-form label { display: grid; gap: 2px; font-size: 12px; color: var(--card-text-muted, #666); }
.ac-why-form input, .ac-why-form textarea, .ac-why-form select { width: 100% !important; min-height: 44px; font: inherit; font-size: 16px; color: var(--card-text, #111); background: var(--card-bg, #fff); border: 1px solid var(--card-line, #ccc); border-radius: 10px; padding: 6px 10px; }
`;
function style() {
  if (typeof document === "undefined" || document.getElementById("approachWhyStyle")) return;
  const el = document.createElement("style");
  el.id = "approachWhyStyle";
  el.textContent = CSS;
  document.head.appendChild(el);
}

/**
 * `host`: db(), uid() (null when signed out), isAdmin() -> Promise<boolean>.
 * The Approach Card calls html(templateId) on each draw, click(event, templateId, redraw) and input(event) for its controls.
 */
export function createApproachWhy(host) {
  let settings = loadCache();
  let fetched = false, admin = false, editing = false, form = null, tform = null, error = "";
  const texts = new Map(); // JSON of entry -> { ar, en, bn, ref } | "error"

  const key = (e) => JSON.stringify(e);

  async function refresh() {
    const uid = host.uid();
    if (!uid) return;
    const snap = await getDoc(doc(host.db(), LEGACY.APP_SETTINGS, DOC_ID));
    settings = cleanSettings(snap.exists() ? snap.data() : null);
    keep(settings);
  }

  /** What the section still lacks; runs once it is open. Calls redraw() when something new arrived. */
  function load(templateId, redraw) {
    if (!fetched) {
      fetched = true;
      Promise.all([
        refresh().catch((e) => { fetched = false; console.warn("Approach references not read; the app's own are shown", e); }),
        host.isAdmin().then((v) => { admin = !!v; }).catch(() => {}),
      ]).then(redraw);
    }
    for (const entry of listFor(settings, templateId)) {
      const k = key(entry);
      if (texts.has(k)) continue;
      texts.set(k, null);
      loadText(entry).then((x) => texts.set(k, x), (e) => { console.warn("Reference not loaded", e); texts.set(k, "error"); }).then(redraw);
    }
  }

  function itemHtml(entry, i) {
    const x = texts.get(key(entry));
    const acts = editing ? `<div class="ac-row"><button type="button" data-why="edit" data-i="${i}">${escapeHtml(t("Edit"))}</button><button type="button" data-why="del" data-i="${i}">${escapeHtml(t("Delete"))}</button></div>` : "";
    const body = !x ? `<p class="ac-note">${escapeHtml(t("Loading…"))}</p>`
      : x === "error" ? `<p class="ac-note">${escapeHtml(t("This text could not be loaded."))}</p>`
        : `${x.ar ? `<p class="ac-why-ar" lang="ar" dir="rtl" data-i18n-skip>${escapeHtml(x.ar)}</p>` : ""}
          ${x.en ? `<p lang="en" data-i18n-skip>${escapeHtml(x.en)}</p>` : ""}
          ${x.bn ? `<p class="bn" lang="bn" data-i18n-skip>${escapeHtml(x.bn)}</p>` : ""}
          <p class="ac-why-ref" data-i18n-skip>${escapeHtml(x.ref)}</p>`;
    return `<div class="ac-why-item" data-why-item>${body}${acts}</div>`;
  }

  function formHtml() {
    const f = form;
    const field = (name, label, value, attrs = "") => `<label>${escapeHtml(label)}<input data-why-f="${name}" value="${escapeHtml(String(value ?? ""))}" ${attrs}></label>`;
    const area = (name, label, value, attrs = "") => `<label>${escapeHtml(label)}<textarea data-why-f="${name}" rows="3" ${attrs}>${escapeHtml(String(value ?? ""))}</textarea></label>`;
    const kinds = [["q", t("Quran")], ["h", t("Hadith")], ["x", t("Your own text")]];
    const fields = f.t === "q" ? field("s", t("Surah number"), f.s, 'inputmode="numeric"') + field("a", t("From āyah"), f.a, 'inputmode="numeric"') + field("b", t("To āyah"), f.b, 'inputmode="numeric"')
      : f.t === "h" ? `<label>${escapeHtml(t("Book"))}<select data-why-f="book">${Object.entries(HADITH_BOOKS).map(([id, b]) => `<option value="${id}"${f.book === id ? " selected" : ""}>${escapeHtml(getAppLang() === "bn" ? b.bn : b.en)}</option>`).join("")}</select></label>${field("n", t("Hadith number"), f.n, 'inputmode="numeric"')}`
        : area("ar", t("Arabic"), f.ar, 'dir="rtl" lang="ar"') + area("en", "English", f.en) + area("bn", "বাংলা", f.bn, 'lang="bn"') + field("ref", t("Reference"), f.ref);
    return `<div class="ac-why-form" data-why-form><label>${escapeHtml(t("Type"))}<select data-why-f="t">${kinds.map(([v, l]) => `<option value="${v}"${f.t === v ? " selected" : ""}>${escapeHtml(l)}</option>`).join("")}</select></label>${fields}
      <div class="ac-row"><button type="button" class="ac-go" data-why="save">${escapeHtml(t("Save"))}</button><button type="button" data-why="cancel">${escapeHtml(t("Cancel"))}</button></div></div>`;
  }

  /** Plain text as paragraphs, a line each; the Bangla where there is some and the app is in Bangla. */
  function para(value, cls = "") {
    const bn = getAppLang() === "bn" && value?.bn;
    const text = bn ? value.bn : value?.en ?? "";
    return text.split("\n").map((x) => x.trim()).filter(Boolean).map((x) => `<p${cls ? ` class="${cls}"` : ""} lang="${bn ? "bn" : "en"}" data-i18n-skip>${escapeHtml(x)}</p>`).join("");
  }
  const aboutHtml = (templateId) => { style(); return para(textsFor(settings, templateId)?.about); };
  const howHtml = (templateId) => { style(); return para(textsFor(settings, templateId)?.how); };
  const TEXT_LABELS = () => ({ basis: t("The basis"), says: t("What does it say?"), about: t("What is this Approach about?"), how: t("How do we do it?") });

  function textFormHtml() {
    const area = (k, l, lang, label) => `<label>${escapeHtml(label)}<textarea data-why-t="${k}_${l}" rows="4" lang="${lang}">${escapeHtml(tform[`${k}_${l}`])}</textarea></label>`;
    return `<div class="ac-why-form" data-why-textform>${TEXT_KEYS.map((k) => area(k, "en", "en", `${TEXT_LABELS()[k]} (English)`) + area(k, "bn", "bn", `${TEXT_LABELS()[k]} (বাংলা)`)).join("")}
      <div class="ac-row"><button type="button" class="ac-go" data-why="savetexts">${escapeHtml(t("Save"))}</button><button type="button" data-why="cancel">${escapeHtml(t("Cancel"))}</button></div></div>`;
  }

  function html(templateId) {
    style();
    const list = listFor(settings, templateId);
    const own = settings.byApproach[templateId] !== undefined;
    const body = list.length ? list.map(itemHtml).join("") : `<p class="ac-note">${escapeHtml(t("No reference has been chosen for this Approach yet."))}</p>`;
    const words = textsFor(settings, templateId);
    const says = para(words?.says);
    const tools = !admin ? "" : form ? formHtml() : tform ? textFormHtml()
      : `<div class="ac-row ac-small"><button type="button" data-why="texts">${escapeHtml(t("Edit texts"))}</button><button type="button" data-why="toggle" aria-pressed="${editing}">${escapeHtml(t("Edit references"))}</button>${editing ? `<button type="button" data-why="add">${escapeHtml(t("Add a reference"))}</button>${own && DEFAULT_WHY[templateId] ? `<button type="button" data-why="reset">${escapeHtml(t("Put back the app's references"))}</button>` : ""}` : ""}</div>`;
    return `<div data-why-box>${para(words?.basis)}${body}${says ? `<h4>${escapeHtml(t("What does it say?"))}</h4>${says}` : ""}${tools}<p class="ac-result" role="alert">${escapeHtml(error)}</p></div>`;
  }

  /** Writes this Approach's list (null: back to the app's own). Throws when the rules refuse (I15). */
  async function save(templateId, list, words) {
    const db = host.db(), uid = host.uid();
    await refresh(); // another device's change to another Approach is kept
    const byApproach = { ...settings.byApproach }, textsByApproach = { ...settings.textsByApproach };
    if (words) textsByApproach[templateId] = words;
    else if (list) byApproach[templateId] = list;
    else delete byApproach[templateId];
    const ref = doc(db, LEGACY.APP_SETTINGS, DOC_ID);
    if ((await getDoc(ref)).exists()) await updateDocument(db, LEGACY.APP_SETTINGS, DOC_ID, { byApproach, textsByApproach });
    else await createDocument(db, LEGACY.APP_SETTINGS, DOC_ID, { byApproach, textsByApproach }, uid);
    settings = { byApproach, textsByApproach };
    keep(settings);
  }

  const fromForm = (f) => cleanEntry(f.t === "q" ? { t: "q", s: Number(f.s), a: Number(f.a), b: Number(f.b || f.a) }
    : f.t === "h" ? { t: "h", book: f.book, n: Number(f.n) } : f);

  function input(e) {
    const words = e.target.closest?.("[data-why-t]");
    if (words && tform) { tform[words.dataset.whyT] = words.value; return true; }
    const el = e.target.closest?.("[data-why-f]");
    if (!el || !form) return false;
    form[el.dataset.whyF] = el.value;
    return true;
  }

  async function click(e, templateId, redraw) {
    const btn = e.target.closest?.("[data-why]");
    if (!btn) return;
    const act = btn.dataset.why, i = Number(btn.dataset.i);
    const list = [...listFor(settings, templateId)];
    error = "";
    const put = async (next) => {
      try { await save(templateId, next); form = null; } catch (err) { console.warn("References not saved", err); error = t("That save did not go through."); }
      redraw();
    };
    if (act === "toggle") { editing = !editing; redraw(); }
    else if (act === "add") { form = { t: "q", at: -1, book: "bukhari" }; redraw(); }
    else if (act === "edit") { form = { book: "bukhari", ...list[i], at: i }; redraw(); }
    else if (act === "cancel") { form = null; tform = null; redraw(); }
    else if (act === "texts") {
      const words = textsFor(settings, templateId);
      tform = Object.fromEntries(TEXT_KEYS.flatMap((k) => [[`${k}_en`, words?.[k]?.en ?? ""], [`${k}_bn`, words?.[k]?.bn ?? ""]]));
      redraw();
    }
    else if (act === "savetexts") {
      const words = Object.fromEntries(TEXT_KEYS.map((k) => [k, { en: str(tform[`${k}_en`]), bn: str(tform[`${k}_bn`]) }]));
      try { await save(templateId, null, words); tform = null; } catch (err) { console.warn("Texts not saved", err); error = t("That save did not go through."); }
      redraw();
    }
    else if (act === "del") { if (globalThis.confirm(t("Delete this reference?"))) { list.splice(i, 1); await put(list); } }
    else if (act === "reset") await put(null);
    else if (act === "save") {
      const entry = fromForm(form);
      let ok = !!entry;
      if (ok) ok = await loadText(entry).then((x) => (texts.set(key(entry), x), true), () => false); // a reference the app cannot find is refused
      if (!ok) { error = t("That reference was not found. Check the numbers."); redraw(); return; }
      if (form.at >= 0) list[form.at] = entry; else list.push(entry);
      await put(list);
    }
  }

  /** The card moved to another Approach: an unfinished form is dropped. */
  const reset = () => { form = null; tform = null; editing = false; error = ""; };

  return { html, aboutHtml, howHtml, load, click, input, reset };
}
