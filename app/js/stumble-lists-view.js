// Stumble to Unlock -- the Lists tab's HTML (one page: a switch per category, a table per pillar, tap an entry to see where it was met, a quick quiz).
// A pure string builder over the pure list model (stumble-lists.js): the page controller (stumble-page.js) owns state and events. Everything the reader sees is
// escaped here; list content (titles, cells, hints) is grammar lesson text and is shown as written (English and Arabic); only the labels are translated.
import * as Lm from "./stumble-lists.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** The Grammar approach's permanent id (a check binds it to app/js/approach-walk.js); the walk opens on its first step. */
export const GRAMMAR_APPROACH_ID = "approach_06";
/** Two ways out of an open entry, each a plain link with a way back (back=1; the page writes this entry into its own address before leaving, so ← Back reopens it):
 *  the Word Card of the first word where the lessons met this entry (none when the lessons never met it: never a dead end), and the Grammar approach card. */
export function outLinksHtml(met, t) {
  const m = met[0], ayah = m?.ayah ?? 2;
  const word = m ? `<a class="btn small" data-leave data-open-word href="./quranrevival.html?word=1:${m.ayah}:${m.position}&back=1">${esc(t("Word Card"))} →</a>` : "";
  const grammar = `<a class="btn small" data-leave data-open-grammar href="./quranrevival.html?qpSurah=1&qpAyah=${ayah}&qpWalk=${GRAMMAR_APPROACH_ID}.0&qpView=read&back=1">${esc(t("Grammar approach card"))} →</a>`;
  return `<div class="bar" data-entry-out>${word} ${grammar}</div>`;
}

/**
 * @param {object} p
 *   lists      visible lists (visibleLists), prefs (createPrefs), openEntry (entry id | null), quiz ({ pillar, seed, picked, result } | null),
 *   lesson     the visible lesson (for "where you met this"), wordLabel(ayah, position) -> string, t(key, vars), num(n), pillarName(id)
 */
export function listsViewHtml({ lists, prefs, openEntry, quiz, lesson, wordLabel, t, num, pillarName, formNames = null, lang = "en" }) {
  if (!lists.length) return `<section class="card"><p class="empty">${esc(t("The lists are still being reviewed and will appear here once the Owner has ticked them."))}</p></section>`;
  const switches = `<div class="chips" role="group" aria-label="${esc(t("Switch lists on or off"))}">${lists.map((l) => `<button class="chip" data-list-toggle="${l.pillar}" aria-pressed="${Lm.isListOn(prefs, l.pillar)}" style="--pc:var(--p${l.pillar})">${num(l.pillar)} · ${esc(pillarName(l.pillar))}</button>`).join("")}</div>`;
  const shown = Lm.shownLists(lists, prefs);
  const cards = shown.map((l) => {
    const head = `<tr><th scope="col">${esc(t("Entry"))}</th>${l.columns.map((c) => `<th scope="col">${esc(c.label.en)}</th>`).join("")}</tr>`;
    const rows = l.entries.map((e) => {
      const open = e.id === openEntry;
      const base = `<tr class="${open ? "open" : ""}"><th scope="row"><button class="entry" data-entry="${esc(e.id)}" aria-expanded="${open}">${esc(e.title)}${e.status === "draft" ? ` <span class="tag sug">${esc(t("draft"))}</span>` : ""}</button></th>${l.columns.map((c) => `<td>${esc(e.cells[c.key])}</td>`).join("")}</tr>`;
      if (!open) return base;
      const met = Lm.entryAyat(e, lesson);
      const links = met.length
        ? met.map((m) => `<button class="btn small" data-goto-ayah="${m.ayah}" data-goto-word="${m.position}" data-goto-prompt="${esc(m.promptId)}">${esc(t("Āyah {surah}:{n}", { surah: num(1), n: num(m.ayah) }))} · ${esc(wordLabel(m.ayah, m.position))}</button>`).join(" ")
        : `<span class="note">${esc(t("Not met in the lessons yet"))}</span>`;
      return `${base}<tr class="more"><td colspan="${l.columns.length + 1}"><p class="note">${esc(e.hint.en)}</p><p><b>${esc(t("Where you met this"))}</b></p><div class="bar">${links}</div>${outLinksHtml(met, t)}</td></tr>`;
    }).join("");
    let formsHtml = "";
    const sec = (l.sections ?? []).find((x) => x.kind === "verbForms");
    if (sec && formNames) {
      const fr = Lm.verbFormRows(formNames, { lang, termIdsByForm: sec.termIdsByForm ?? {} }).map((r) => {
        const id = `form:${r.no}`, open = id === openEntry;
        const label = `${esc(r.roman)} · ${esc(r.past)}`;
        const head1 = r.termId ? `<button class="entry" data-entry="${id}" aria-expanded="${open}">${label}</button>` : label;
        const base = `<tr data-form="${r.no}" class="${open ? "open" : ""}"><th scope="row">${head1}</th><td dir="rtl" lang="ar">${esc(r.present)}</td><td dir="rtl" lang="ar">${esc(r.masdar ?? "—")}</td><td>${esc(r.meaning)}</td></tr>`;
        if (!open || !r.termId) return base;
        const met = Lm.entryAyat({ termIds: [r.termId] }, lesson);
        const links = met.length ? met.map((m) => `<button class="btn small" data-goto-ayah="${m.ayah}" data-goto-word="${m.position}" data-goto-prompt="${esc(m.promptId)}">${esc(t("Āyah {surah}:{n}", { surah: num(1), n: num(m.ayah) }))} · ${esc(wordLabel(m.ayah, m.position))}</button>`).join(" ") : `<span class="note">${esc(t("Not met in the lessons yet"))}</span>`;
        return `${base}<tr class="more"><td colspan="4"><p><b>${esc(t("Where you met this"))}</b></p><div class="bar">${links}</div>${outLinksHtml(met, t)}</td></tr>`;
      }).join("");
      formsHtml = `<h3>${esc(sec.title.en)}</h3><div class="tbl"><table class="forms"><thead><tr><th scope="col">${esc(t("Form"))}</th><th scope="col">${esc(t("Present"))}</th><th scope="col">${esc(t("Verbal noun"))}</th><th scope="col">${esc(t("Meaning"))}</th></tr></thead><tbody>${fr}</tbody></table></div>`;
    }
    let quizHtml;
    const q = quiz && quiz.pillar === l.pillar ? Lm.quizFor(l, quiz.seed) : null;
    if (!q) quizHtml = `<div class="bar"><button class="btn" data-quiz-start="${l.pillar}">${esc(t("Quick quiz"))}</button></div>`;
    else {
      const byId = new Map(l.entries.map((e) => [e.id, e]));
      const opts = q.options.map((id) => {
        const mark = quiz.picked ? (id === q.answer ? " right" : id === quiz.picked ? " miss" : "") : "";
        return `<button class="opt${mark}" data-quiz-opt="${esc(id)}" ${quiz.picked ? "disabled" : ""}>${esc(byId.get(id).title)}</button>`;
      }).join("");
      const fb = quiz.picked ? `<p class="feedback" style="color:${quiz.picked === q.answer ? "var(--ok)" : "var(--warn)"}">${esc(quiz.picked === q.answer ? t("Right: that is it.") : t("Not that one. It was: {name}", { name: byId.get(q.answer).title }))}</p><div class="bar"><button class="btn primary" data-quiz-next="${l.pillar}">${esc(t("Next question"))}</button></div>` : "";
      quizHtml = `<div class="recall"><p class="q">${esc(t("Which entry fits this?"))} ${esc(q.question)}</p><div class="opts">${opts}</div>${fb}</div>`;
    }
    return `<section class="card plist" id="pl-${l.pillar}" data-list="${l.pillar}" style="--pc:var(--p${l.pillar})"><h2><span class="pn">${num(l.pillar)}</span> ${esc(l.title.en)}</h2><p class="note">${esc(l.summary.en)}</p><div class="tbl"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div>${formsHtml}${quizHtml}</section>`;
  }).join("");
  return `<section class="card"><h2>${esc(t("Lists"))}</h2>${switches}</section>${cards}`;
}
