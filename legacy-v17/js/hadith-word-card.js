/**
 * The Hadith Word Card (HWC), Keys to Understanding K1 Part A (PCF MSA J03, the Owner's ticks of 4 Nov 2026).
 *
 * On a HadeethEnc hadith card, "Words" lists the hadith's Arabic words. Tapping one:
 *   - ROOT IS IN THE QUR'AN (the root is computed from the Qur'an data by tools/hadith-data-pull/hadith-word-roots.mjs, never
 *     typed): a link to QR's Word card at that Qur'an word, with ← Back (back=1) -- QR's Word card is QR's, not copied here;
 *   - otherwise: this card, five levels (WbW, Root, Family, Taṣrīf, Depth), each saying plainly what the data does and
 *     does not hold. Grammar the data does not give is NOT invented; a level without data says so.
 * Words are numbered by hadith-words.js, the one tokeniser the marks use too.
 */
import { t, num } from "./i18n.js";
import { el } from "./hadith-shared-ui.js";
import { tokeniseHadith, quranRootOf, normaliseArabic } from "./hadith-words.js";
import { hadithMarksRow } from "./hadith-key-marks.js";

const FORMS_URL = "../tools/hadith-data-pull/output/hadith-words/quran-forms.json";
let formsPromise = null;
/** The Qur'an form index, fetched once, on the first tap of "Words" (never at startup, I9). */
export function loadQuranForms(fetchImpl = fetch) {
  formsPromise ??= fetchImpl(FORMS_URL).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((d) => d.values);
  formsPromise.catch(() => { formsPromise = null; });
  return formsPromise;
}

const DICT_URL = "../tools/hadith-data-pull/output/hadith-words/dictionary.json";
let dictPromise = null;
/** The Hadith word dictionary (the commonest Qur'an-rootless forms; a computer's suggestions), fetched once, when a word's sheet opens (I9). */
export function loadHadithDictionary(fetchImpl = fetch) {
  dictPromise ??= fetchImpl(DICT_URL).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((d) => d.entries ?? {});
  dictPromise.catch(() => { dictPromise = null; });
  return dictPromise;
}
const POS = { noun: "noun", noun_prop: "name", noun_quant: "noun", noun_num: "number", adj: "adjective", adj_comp: "adjective", adj_num: "number", verb: "verb", verb_pseudo: "verb", adv: "adverb", prep: "preposition", pron: "pronoun", pron_dem: "pronoun", pron_rel: "pronoun", pron_interrog: "pronoun", conj: "particle", conj_sub: "particle", part_neg: "particle", part_voc: "particle", part: "particle", interj: "particle" };
// CAMeL's part-of-speech tags come in families (part_verb, part_interrog, adv_interrog ...): the tag's first word names the label.
export const posName = (p) => t(POS[p] ?? ({ part: "particle", conj: "particle", interj: "particle", noun: "noun", adj: "adjective", verb: "verb", adv: "adverb", pron: "pronoun", prep: "preposition" })[String(p).split("_")[0]] ?? "other");
const suggested = () => el("p", "hwc-src", t("A computer's suggestion (CAMeL Tools), not checked by a scholar."));
/** "ح.د.ث" -> "ح د ث" */
const spaced = (root) => root.split(".").join(" ");
const cleanGloss = (g) => String(g ?? "").replace(/\s*\+\s*/g, " + ").replace(/<verb>/g, "").replace(/\s+/g, " ").trim();

/** HadeethEnc's own gloss for a word: the words_meanings entry whose words include this one (sourced, never made up). */
export function meaningFor(wordsMeanings, norm) {
  if (!Array.isArray(wordsMeanings)) return null;
  for (const m of wordsMeanings) {
    if (!m || typeof m.word !== "string") continue;
    const parts = normaliseArabic(m.word).split(/\s+/);
    if (parts.includes(norm) || parts.some((p) => p.length > 2 && (norm.endsWith(p) || p.endsWith(norm)) && Math.abs(p.length - norm.length) <= 1)) {
      return { word: m.word, meaning: String(m.meaning ?? "").trim() };
    }
  }
  return null;
}

// "from=hadith-<id>" makes QR's way-back pill say "Back to the hadith"; a book PASSAGE (an id starting "passage-") is not necessarily one
// hadith, so it goes back with QR's plain "Back" (QR names only hadith- and dua- origins).
export function qrWordHref(ref, hadithId) { return `./quranrevival.html?word=${ref}&back=1&from=${/^passage-/.test(String(hadithId)) ? "" : "hadith-"}${hadithId}`; }

const LEVELS = [["WbW", "word by word"], ["Root", "where it comes from"], ["Family", "its relatives"], ["Taṣrīf", "its forms"], ["Depth", "the sentence"]];

function well(title, ...kids) { const w = el("div", "hwc-well"); if (title) w.appendChild(el("h4", null, title)); for (const k of kids) w.appendChild(typeof k === "string" ? el("p", null, k) : k); return w; }
function noData(text) { return el("p", "hwc-nodata", text); }

function levelBody(i, ctx) {
  const { tok, tokens, wm, dict } = ctx;
  const dictLost = () => noData(t("The word dictionary could not be loaded. Check the connection and open this word again."));
  const entry = dict?.[tok.norm] ?? null;
  const body = el("div", "hwc-body");
  if (i === 0) {
    const w = well(t(ctx.unit === "passage" ? "Meaning in this passage" : "Meaning in this hadith"));
    if (wm?.meaning) w.appendChild(el("p", null, wm.meaning));
    else if (!entry?.[3]) w.appendChild(wm ? el("p", null, "—") : noData(t(ctx.source !== "hadeethenc" ? "No meaning is listed for this word yet. Nothing is guessed here." : "HadeethEnc gives no meaning for this word. Nothing is guessed here.")));
    if (wm?.meaning) w.appendChild(el("p", "hwc-src", t("Source: HadeethEnc's list of word meanings for this hadith.")));
    if (!wm?.meaning && entry?.[3]) { w.appendChild(el("p", null, cleanGloss(entry[3]))); w.appendChild(suggested()); }
    body.appendChild(w);
    body.appendChild(well(t("Word {n} of {total}", { n: num(tok.pos), total: num(tokens.length) })));
  } else if (i === 1) {
    if (entry?.[1]) { const r = el("p", "hwc-ar", spaced(entry[1])); r.lang = "ar"; r.dir = "rtl"; body.appendChild(well(t("Root"), r, suggested())); }
    else if (ctx.dictFailed) body.appendChild(well(t("Root"), dictLost()));
    else body.appendChild(well(t("Root"), noData(t("The Qur'an's dictionaries do not hold this word's root, and no root has been added for it yet."))));
  } else if (i === 2) {
    const same = tokens.filter((x) => x.norm === tok.norm);
    body.appendChild(well(t(ctx.unit === "passage" ? "Same word in this passage" : "Same word in this hadith"), el("p", null, t("{n} times, at word {positions}", { n: num(same.length), positions: same.map((x) => num(x.pos)).join(", ") }))));
    const kin = entry?.[1] ? Object.entries(dict).filter(([f, e]) => e[1] === entry[1] && f !== tok.norm).slice(0, 12).map(([f]) => f) : [];
    if (kin.length) { const l = el("p", "hwc-ar", kin.join("  ·  ")); l.lang = "ar"; l.dir = "rtl"; body.appendChild(well(t("Other words in the dictionary with this root"), l, suggested())); }
    else if (ctx.dictFailed) body.appendChild(well(null, dictLost()));
    else body.appendChild(well(null, noData(t("Relatives of this word in other hadith are not listed yet."))));
  } else if (i === 3) {
    if (entry?.[0]) {
      const lem = el("p", "hwc-ar", entry[0]); lem.lang = "ar"; lem.dir = "rtl";
      body.appendChild(well(t("Forms"), el("p", "hwc-src", t("Dictionary form")), lem, el("p", null, `${t("Part of speech")}: ${posName(entry[2])}`), suggested()));
    } else if (ctx.dictFailed) body.appendChild(well(t("Forms"), dictLost()));
    else body.appendChild(well(t("Forms"), noData(t("No grammar data for this word yet. The Qur'an's verb tables cover Qur'an words only."))));
  } else {
    const lo = Math.max(0, tok.pos - 4), hi = Math.min(tokens.length, tok.pos + 3);
    const line = el("p", "hwc-ar"); line.lang = "ar"; line.dir = "rtl";
    tokens.slice(lo, hi).forEach((x, k) => { const s = el("span", x.pos === tok.pos ? "hwc-here" : null, x.written); line.appendChild(s); if (k < hi - lo - 1) line.appendChild(document.createTextNode(" ")); });
    body.appendChild(well(t("The words around it"), line));
    if (wm) { const note = el("p", null, `${wm.word} — ${wm.meaning}`); note.dir = "auto"; body.appendChild(well(t("HadeethEnc's note"), note)); }
  }
  return body;
}

/** Opens the five-level sheet. `onClose` runs when it closes (focus returns to the word chip). */
export function openHadithWordCard({ tok, tokens, wordsMeanings, hadithLabel, hadithId = null, source = "hadeethenc", marks = null, unit = "hadith", onClose }) {
  const overlay = el("div", "hwc-overlay");
  const sheet = el("section", "hwc-sheet"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true");
  sheet.dataset.hwcSheet = String(tok.pos);
  const head = el("div", "hwc-head");
  const back = el("button", "hwc-back", t(unit === "passage" ? "← Back to the passage" : "← Back to the hadith card")); back.type = "button"; back.dataset.hwcBack = "true";
  head.appendChild(back);
  head.appendChild(el("span", "hwc-title", t("Hadith Word Card")));
  const xBtn = el("button", "hwc-close", "✕"); xBtn.type = "button"; xBtn.setAttribute("aria-label", t("Close")); xBtn.title = t("Close"); xBtn.dataset.hwcClose = "true"; // J140 part 3
  head.appendChild(xBtn);
  sheet.appendChild(head);
  // J140 part 3: the sheet itself no longer scrolls (the eight resize handles sit on its edges and must stay there); the body does.
  const scroll = el("div", "hwc-scroll"); sheet.appendChild(scroll);
  const big = el("p", "hwc-big", tok.written); big.lang = "ar"; big.dir = "rtl"; scroll.appendChild(big);
  scroll.appendChild(el("p", "hwc-draft", t("Draft: not yet checked by a scholar.")));
  if (hadithLabel) { const lab = el("p", "hwc-label", hadithLabel); lab.dir = "auto"; scroll.appendChild(lab); }
  const wm = meaningFor(wordsMeanings, tok.norm);
  const ctx = { tok, tokens, wm, dict: null, source, unit };
  const tabs = el("div", "hwc-tabs"); tabs.setAttribute("role", "tablist");
  const host = el("div", "hwc-host");
  const show = (i) => { for (const b of tabs.children) b.setAttribute("aria-pressed", String(b.dataset.level === String(i))); host.replaceChildren(levelBody(i, ctx)); };
  LEVELS.forEach(([name, sub], i) => {
    const b = el("button", "hwc-tab"); b.type = "button"; b.dataset.level = String(i); b.setAttribute("role", "tab");
    b.append(el("span", null, t(name)), el("small", null, t(sub)));
    b.addEventListener("click", () => show(i)); tabs.appendChild(b);
  });
  scroll.append(tabs, host); show(0);
  loadHadithDictionary().then((d) => { ctx.dict = d; show(Number(tabs.querySelector('[aria-pressed="true"]')?.dataset.level ?? 0)); }).catch(() => { ctx.dictFailed = true; show(Number(tabs.querySelector('[aria-pressed="true"]')?.dataset.level ?? 0)); });
  if (marks) scroll.appendChild(hadithMarksRow({ number: marks.number, position: tok.pos, collection: marks.collection })); // a book hadith, the Owner's decided book names
  else if (hadithId != null && source === "hadeethenc") scroll.appendChild(hadithMarksRow({ number: hadithId, position: tok.pos })); // Part B: one word's marks
  overlay.appendChild(sheet); document.body.appendChild(overlay);
  const close = () => { document.removeEventListener("keydown", onKey); overlay.remove(); onClose?.(); };
  function onKey(e) { if (e.key === "Escape") close(); }
  document.addEventListener("keydown", onKey);
  back.addEventListener("click", close);
  xBtn.addEventListener("click", close);
  back.focus();
  return close;
}

/**
 * The "Words" section of a hadith card: an ON/OFF switch (J109) that, when on, lists the words as buttons.
 * `arabic` is the hadith's Arabic text (hadithArabicText); `getForms` resolves the Qur'an form index.
 */
export function hadithWordsSection({ id, arabic, wordsMeanings, hadithLabel, source = "hadeethenc", marks = null, unit = "hadith", getForms = loadQuranForms }) {
  const box = el("div", "hwc-words"); box.dataset.hwcWords = String(id);
  const tokens = tokeniseHadith(arabic);
  if (!tokens.length) return box;
  const sw = el("button", "hwc-switch"); sw.type = "button"; sw.setAttribute("aria-expanded", "false");
  sw.innerHTML = '<span class="mm-sw" aria-hidden="true"></span> ';
  sw.append(t("Words"), " · ", num(tokens.length));
  const list = el("div", "hwc-list"); list.hidden = true;
  box.append(sw, list);
  let built = false;
  sw.addEventListener("click", async () => {
    const open = sw.getAttribute("aria-expanded") !== "true";
    sw.setAttribute("aria-expanded", String(open)); list.hidden = !open;
    if (!open || built) return;
    built = true; list.appendChild(el("p", "hwc-nodata", t("Loading…")));
    let forms = null;
    try { forms = await getForms(); } catch { forms = null; }
    list.replaceChildren();
    if (!forms) { list.appendChild(el("p", "hwc-nodata", t("The word list could not be opened. Check the connection and press Words again."))); built = false; return; }
    list.appendChild(el("p", "hwc-key", t("A word with a root in the Qur'an opens the Qur'an's Word card (↗). Any other word opens the Hadith Word Card.")));
    const row = el("div", "hwc-chips");
    for (const tok of tokens) {
      const hit = quranRootOf(forms, tok.norm);
      let node;
      if (hit) {
        node = el("a", "hwc-chip hwc-q"); node.href = qrWordHref(hit.ref, id); node.dataset.hwcKind = "q"; node.dataset.hwcRoot = hit.root;
        node.append(tok.written, " ↗");
      } else {
        node = el("button", "hwc-chip hwc-h"); node.type = "button"; node.dataset.hwcKind = "h";
        node.textContent = tok.written;
        node.addEventListener("click", () => openHadithWordCard({ tok, tokens, wordsMeanings, hadithLabel, hadithId: id, source, marks, unit, onClose: () => node.focus() }));
      }
      node.lang = "ar"; node.dir = "rtl"; node.dataset.hwcPos = String(tok.pos);
      row.appendChild(node);
    }
    list.appendChild(row);
  });
  return box;
}
