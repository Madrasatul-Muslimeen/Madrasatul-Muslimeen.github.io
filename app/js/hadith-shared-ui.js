// Helpers shared by the Hadith library (hadith-browser.js) and the Dua tab (dua-browser.js), moved here unchanged
// from hadith-browser.js (PCF MSA J106, at the MSA Architect's request) so the Dua module can mount its own file
// without importing the whole library. Pure UI helpers: no Firebase, no state.
import { t, num } from "./i18n.js";
import { plainMessageFor } from "./errors.js";
import { getAppLang } from "./prefs.js";
import { loadHadithTranslation, splitChapterHeading } from "./hadith-translations.js";
import { loadHadithRecords, hadeethEncSourceUrl } from "./hadeethenc-corpus.js";
import { applyHarakat } from "./hadith-text-size.js"; // the harakāt switch (the Owner, 14 Dec 2026)
import { termsFolder } from "./hadith-terms-ui.js"; // the Owner's translation-terms rule (8 Nov 2026)

export const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

export const HADEETHENC_LANG_LABELS = { ar: "العربية", en: "English", bn: "বাংলা" };
// A language named INSIDE a sentence is named in the reader's language ("— ইংরেজি দেখানো হচ্ছে", not "— English …"),
// unlike a language picker, which names each language in its own script (bangla-sweep-newer-screens, 31 Oct 2026).
export const langNameInProse = (lang) => ({ ar: t("Arabic"), en: t("English"), bn: t("Bangla") })[lang] ?? lang;

// Audit part 130 (F1, F3, F5): a pane whose data could not be read (offline, most often) says so in the app's one
// plain read-failure sentence (errors.js plainMessageFor with { read: true }, the same words the Dua tab and the
// shared tools use, in the page's language), with a "Try again" button (44px) that re-runs the read. The browser's
// own error text ("Failed to fetch") is never shown.
export function readFailedNote(err, retry) {
  const box = el("div", "hadith-read-failed");
  box.dataset.hadithReadFailed = "";
  box.setAttribute("role", "alert");
  box.style.cssText = "background:#fff4e0;color:#4a2f00;border:1px solid #d9a441;border-radius:10px;padding:12px 14px;margin:10px 0;line-height:1.45;font-size:.95rem;";
  const msg = el("p", null, plainMessageFor(err, { read: true }));
  msg.style.cssText = "margin:0 0 10px;";
  box.appendChild(msg);
  if (retry) {
    const btn = el("button", null, t("Try again"));
    btn.type = "button";
    btn.dataset.hadithReadRetry = "";
    btn.style.cssText = "min-height:44px;min-width:120px;padding:8px 18px;font-size:1rem;border-radius:8px;border:1px solid #8a5a00;background:#fff;color:#4a2f00;cursor:pointer;";
    btn.addEventListener("click", () => { btn.disabled = true; retry(); });
    box.appendChild(btn);
  }
  return box;
}

let hadithStudyActionsPromise = null;
export function loadHadithStudyActions() {
  if (!hadithStudyActionsPromise) hadithStudyActionsPromise = import("./hadith-study-actions.js");
  return hadithStudyActionsPromise;
}

/**
 * Architect review (#316): a chapter title is shown TIDIED, never stored
 * tidied -- the split data keeps the source's heading as written. Twenty of
 * 5,191 source headings carry an unbalanced bracket ("( 5 كتاب الغسل") or an
 * inline "\\ 390 \\" cross-reference; those marks are dropped for display
 * only, and an empty title reads "(untitled)" rather than a file id.
 */
export function openitiDisplayTitle(title) {
  let s = String(title ?? "").replace(/\\\s*\d+\s*\\/g, " ").replace(/\s+/g, " ").trim();
  const opens = (s.match(/\(/g) || []).length, closes = (s.match(/\)/g) || []).length;
  if (opens > closes) s = s.replace(/^\(\s*/, "");
  if (closes > opens) s = s.replace(/\s*\)$/, "");
  return s || t("(untitled)");
}

export function openitiArabicRowName(text) {
  const span = el("span", "hadith-row-name openiti-row-name-ar", text);
  span.lang = "ar"; span.dir = "rtl";
  return span;
}

export function duaRefLabel(dua, versionUri, std, n, number = null) {
  const book = dua.books.find((b) => b.versionUri === versionUri);
  const name = (getAppLang() === "bn" ? book?.short?.bn : book?.short?.en) ?? book?.titleEn ?? versionUri;
  if (std != null && std !== "") return `${name} ${num(String(std))}`;
  if (number != null) return `${name} ${num(number)}`;
  return t("{book}, passage {n}", { book: name, n: num(n) });
}

/**
 * Decision 89 (the Owner, 8 Oct 2026: "include the Hadith Eng n Bangla languages"): the English and Bangla
 * translations from hadith-api, found by the narration's standard number. Two folds, the reader's language first,
 * each closed and loaded only when opened. `resolveStd` gives the standard number (or null) when first needed.
 */
const STANDARD_TRANSLATION_LABELS = { en: "English", bn: "বাংলা" };
// "English" goes through t() so a Bangla reader sees ইংরেজি, not a Latin word in the middle of a Bangla label.
const standardLangLabel = (lang) => (lang === "en" ? t("English") : STANDARD_TRANSLATION_LABELS[lang]);
export function standardTranslationFolds(versionUri, resolveStd, arabic = null) {
  const frag = document.createDocumentFragment();
  const langs = getAppLang() === "bn" ? ["bn", "en"] : ["en", "bn"];
  for (const lang of langs) {
    const details = document.createElement("details");
    details.className = "hadeethenc-explanation standard-translation";
    details.dataset.standardTranslation = lang;
    const summary = document.createElement("summary");
    summary.textContent = t("{lang} translation", { lang: standardLangLabel(lang) });
    details.appendChild(summary);
    let loaded = false;
    details.addEventListener("toggle", () => {
      if (!details.open || loaded) return;
      loaded = true;
      const wait = el("p", "hadith-note", t("Loading…"));
      details.appendChild(wait);
      let stdNo = null;
      Promise.resolve(resolveStd()).then((std) => { stdNo = std; return std ? loadHadithTranslation(versionUri, std, lang) : null; }).then((tr) => {
        wait.remove();
        if (!tr) { details.appendChild(el("p", "hadith-note", t("No {lang} translation was found for this narration.", { lang: standardLangLabel(lang) }))); return; }
        // J97 (the Owner, answer A): where Bukhārī's Bangla begins with its chapter heading, the heading is its own small
        // grey line and the hadith starts with its number and narrator. The words are all kept, only placed.
        const { heading, text: body } = splitChapterHeading(tr.edition, stdNo, tr.text);
        if (heading) {
          const head = el("p", "standard-translation-heading");
          head.lang = lang;
          head.dataset.standardTranslationHeading = lang;
          head.appendChild(el("span", "standard-translation-heading-label", t("Chapter:") + " "));
          head.appendChild(document.createTextNode(heading));
          details.appendChild(head);
          applyHarakat(head); // its Arabic follows the harakāt switch (hadith-text-size.js)
        }
        const text = el("p", "hadith-translation-text standard-translation-text");
        // The Owner's rule (8 Nov 2026): Rabb, Allah, Rasulullah Sallallahu A'laihi Wa Sallam, in English, where the narration's own Arabic permits; "As sourced" shows the words as the source wrote them.
        // Folded ONLY when the narration's Arabic is given: a caller with none (the Dua cards, a Dua Lead file) keeps the source's words, no switch.
        const tf = arabic ? termsFolder({ hadeeth_ar: arabic }, lang) : null;
        if (tf) tf.set(text, body); else text.textContent = body;
        text.lang = lang;
        text.dataset.standardTranslationText = lang;
        details.appendChild(text);
        { const sw = tf ? tf.switchEl() : null; if (sw) details.appendChild(sw); }
        const credit = document.createElement("a");
        credit.className = "hadith-view-source standard-translation-credit";
        credit.href = tr.sourceUrl;
        credit.target = "_blank";
        credit.rel = "noopener noreferrer";
        credit.textContent = tr.translator
          ? t("Translation: {who} · from hadith-api (fawazahmed0), matched by the standard number", { who: tr.translator })
          : t("Translation from hadith-api (fawazahmed0), matched by the standard number");
        details.appendChild(credit);
      }).catch(() => { wait.remove(); details.appendChild(el("p", "hadith-note", t("The translation could not be loaded right now."))); loaded = false; });
    });
    frag.appendChild(details);
  }
  return frag;
}

/**
 * Round H-DB3 (decision 87): HadeethEnc's translation of this narration, in the reader's language (Bangla or
 * English), closed until opened and loaded only then. HadeethEnc's conditions (decision 7): its words unchanged,
 * named, linked. Its wording can follow another narration of the same hadith, and the fold says so.
 */
// `opts.terms` opts a caller in to the translation-terms fold (the Owner's rule terms1108, Hadith Study). The Dua cards call without it and keep the source's words, no switch.
export function openitiTranslationFold(ids, opts = {}) {
  const want = getAppLang() === "bn" ? "bn" : "en";
  const details = document.createElement("details");
  details.className = "hadeethenc-explanation openiti-translation";
  details.dataset.openitiTranslation = ids.join(",");
  const summary = document.createElement("summary");
  summary.textContent = t("{lang} translation (HadeethEnc)", { lang: langNameInProse(want) });
  details.appendChild(summary);
  let loaded = false;
  details.addEventListener("toggle", () => {
    if (!details.open || loaded) return;
    loaded = true;
    const wait = el("p", "hadith-note", t("Loading…"));
    details.appendChild(wait);
    loadHadithRecords(ids, want).then((records) => {
      wait.remove();
      details.appendChild(el("p", "hadith-note openiti-translation-note", t("HadeethEnc's wording may follow another narration of this hadith.")));
      for (const id of ids) {
        const r = records.get(String(id));
        if (!r) continue;
        const box = el("div", "hadith-translation");
        if (r.lang === "ar") {
          box.appendChild(el("p", "hadith-fallback", t("No {lang} translation for this hadith. Showing the Arabic source only.", { lang: langNameInProse(want) })));
        } else {
          if (r.isFallback) box.appendChild(el("p", "hadith-fallback", t("No {lang} translation for this hadith. Showing {shown}.", { lang: langNameInProse(want), shown: langNameInProse(r.lang) })));
          const text = el("p", "hadith-translation-text");
          const tf = opts.terms ? termsFolder(r.record, r.lang) : null;
          if (tf) tf.set(text, r.record.hadeeth ?? ""); else text.textContent = r.record.hadeeth ?? "";
          text.lang = r.lang;
          text.dataset.openitiTranslationText = id;
          box.appendChild(text);
          { const sw = tf ? tf.switchEl() : null; if (sw) box.appendChild(sw); }
        }
        if (r.record.grade) box.appendChild(el("p", "hadith-attribution", t("Grade: {grade}", { grade: r.record.grade })));
        if (r.record.attribution) box.appendChild(el("p", "hadith-attribution", r.record.attribution));
        const src = document.createElement("a");
        src.className = "hadith-view-source";
        src.href = hadeethEncSourceUrl(r.lang, id);
        src.target = "_blank";
        src.rel = "noopener noreferrer";
        src.textContent = t("Source: HadeethEnc.com");
        box.appendChild(src);
        details.appendChild(box);
      }
    }).catch(() => { wait.textContent = t("The translation could not be loaded right now."); loaded = false; });
  });
  return details;
}
