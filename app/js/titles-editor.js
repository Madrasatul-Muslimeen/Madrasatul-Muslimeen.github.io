// J195 stage 1: the Owner's editing tool for headings and section titles. A dialog over the page (the way-back law: closing
// it leaves the reader exactly where they were). English and Bangla are edited separately; "Put the original back" takes
// the app's own words again (the words the Owner wrote are kept in the doc, switched off). Nothing else is edited here.
import { TITLES, TITLE_IDS, TITLE_MAX, TITLE_LANGS, cleanTitle, titleOverride, titleSettings, withTitle, appWordingChanged } from "./titles.js";
import { t } from "./i18n.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LANG_NAME = { en: "English", bn: "বাংলা" };

const CSS = `
dialog.titles-editor{width:min(640px,96vw);max-height:90vh;margin:auto;padding:0;border:1px solid #c9a24a;border-radius:14px;background:#0f1d33;color:#e9eef5;font:inherit}
dialog.titles-editor::backdrop{background:rgba(3,8,18,.65)}
.ted-head{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:#0f1d33;border-bottom:1px solid #2c4262;z-index:1}
.ted-head h2{margin:0;font-size:1.05rem}
.ted-close{min-width:44px;min-height:44px;border:1px solid #2c4262;border-radius:9px;background:transparent;color:inherit;font:inherit;font-size:1.2rem;cursor:pointer}
.ted-body{padding:10px 14px 16px;display:flex;flex-direction:column;gap:10px}
.ted-note{margin:0;font-size:.85rem;opacity:.9}
.ted-card{border:1px solid #2c4262;border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:6px}
.ted-name{margin:0;font-weight:700}
.ted-where{margin:0;font-size:.8rem;opacity:.85;padding-inline-start:1.1rem}
.ted-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ted-row label{font-size:.82rem;min-width:52px}
.ted-row input{flex:1 1 180px;min-width:0;min-height:44px;padding:4px 8px;border-radius:8px;border:1px solid #2c4262;background:#0b1826;color:inherit;font:inherit;font-size:16px}
.ted-btn{min-height:44px;padding:2px 12px;border-radius:9px;border:1px solid #c9a24a;background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer}
.ted-btn:disabled{opacity:.45;cursor:default}
.ted-flag{margin:0;font-size:.82rem;color:#ffd27a;font-weight:600}
.ted-mine{font-size:.8rem;color:#8fe3b0;font-weight:600}
.ted-status{margin:0;font-size:.88rem;font-weight:600;color:#8fcaff}
.ted-status[data-bad]{color:#ff9d8f}
`;

/**
 * `appWording(id, lang)` -> the app's own words; `save(nextSettings)` writes it (throws when refused);
 * `onChanged()` redraws the page's titles. `returnFocus` gets the focus back on close.
 */
export function openTitlesEditor({ appWording, save, onChanged, returnFocus = null, blocked = "" } = {}) {
  document.querySelector("dialog.titles-editor")?.close();
  if (!document.getElementById("titlesEditorCss")) {
    const style = document.createElement("style");
    style.id = "titlesEditorCss";
    style.textContent = CSS;
    document.head.append(style);
  }
  const dlg = document.createElement("dialog");
  dlg.className = "titles-editor";
  dlg.setAttribute("aria-label", t("Edit titles"));
  let status = { text: "", bad: false }, busy = false;

  const cardHtml = (id) => {
    const rows = TITLE_LANGS.map((l) => {
      const mine = titleOverride(id, l);
      const orig = appWording(id, l);
      const flag = appWordingChanged(id, l, orig)
        ? `<p class="ted-flag" data-ted-flag="${id}:${l}">${esc(t("The app's own words are now “{now}” (they were “{was}” when you wrote yours). Yours stay until you change them.", { now: orig, was: titleSettings().titles[id][l].was }))}</p>` : "";
      return `<div class="ted-row"><label for="ted-${id}-${l}">${LANG_NAME[l]}</label>
        <input id="ted-${id}-${l}" data-ted-input="${id}:${l}" maxlength="${TITLE_MAX}" value="${esc(mine ?? orig)}" dir="auto" autocomplete="off">
        <button type="button" class="ted-btn" data-ted-save="${id}:${l}"${busy || blocked ? " disabled" : ""}>${esc(t("Save"))}</button>
        ${mine ? `<button type="button" class="ted-btn" data-ted-reset="${id}:${l}"${busy || blocked ? " disabled" : ""}>${esc(t("Put the original back"))}</button>` : ""}
        ${mine ? `<span class="ted-mine">${esc(t("Yours. Original: {original}", { original: orig }))}</span>` : ""}</div>${flag}`;
    }).join("");
    return `<section class="ted-card" data-ted-card="${id}"><p class="ted-name">${esc(appWording(id, "en"))}</p><ul class="ted-where">${TITLES[id].where.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>${rows}</section>`;
  };

  const changes = () => TITLE_IDS.flatMap((id) => TITLE_LANGS.map((l) => ({ id, l, text: titleOverride(id, l) })).filter((c) => c.text));

  const draw = () => {
    const mine = changes();
    dlg.innerHTML = `<div class="ted-head"><h2>${esc(t("Edit titles"))}</h2><button type="button" class="ted-close" data-ted-close aria-label="${esc(t("Close"))}">×</button></div>
      <div class="ted-body">
        <p class="ted-note">${esc(t("Headings and section titles only. Everyone who is signed in sees your words."))}</p>
        ${blocked ? `<p class="ted-flag" data-ted-blocked role="alert">${esc(blocked)}</p>` : ""}
        <p class="ted-status" data-ted-status role="status"${status.bad ? " data-bad" : ""}>${esc(status.text)}</p>
        <section class="ted-card" data-ted-changes><p class="ted-name">${esc(t("Your changes ({n})", { n: mine.length }))}</p>${mine.length
          ? mine.map((c) => `<div class="ted-row"><span>${esc(appWording(c.id, c.l))} → <b>${esc(c.text)}</b> (${LANG_NAME[c.l]})</span><button type="button" class="ted-btn" data-ted-reset="${c.id}:${c.l}"${busy || blocked ? " disabled" : ""}>${esc(t("Put the original back"))}</button></div>`).join("")
          : `<p class="ted-note">${esc(t("Nothing changed yet."))}</p>`}</section>
        ${TITLE_IDS.map(cardHtml).join("")}
      </div>`;
  };

  async function apply(id, lang, text) {
    if (busy || blocked) return;
    const was = appWording(id, lang), before = titleOverride(id, lang);
    if (cleanTitle(text) === cleanTitle(before ?? was)) { status = { text: t("No change."), bad: false }; draw(); return; }
    busy = true; status = { text: t("Saving…"), bad: false }; draw();
    try {
      await save(withTitle(titleSettings(), id, lang, text, was));
      status = { text: t("Saved."), bad: false };
      onChanged?.();
    } catch (error) {
      console.warn("Titles: not saved", error);
      status = { text: error?.code === "permission-denied" ? t("Not saved: this account is not allowed to save titles for everyone.") : t("Not saved. Check the connection and try again."), bad: true };
    }
    busy = false; draw();
  }

  dlg.addEventListener("click", (e) => {
    const el = e.target.closest("button");
    if (!el) return;
    if (el.hasAttribute("data-ted-close")) { dlg.close(); return; }
    const key = el.getAttribute("data-ted-save") ?? el.getAttribute("data-ted-reset");
    if (!key) return;
    const [id, lang] = key.split(":");
    void apply(id, lang, el.hasAttribute("data-ted-reset") ? "" : dlg.querySelector(`[data-ted-input="${key}"]`).value);
  });
  // Presses and keys in this dialog stay in it: the card under it must not close or move.
  for (const type of ["click", "keydown", "pointerdown"]) dlg.addEventListener(type, (e) => e.stopPropagation());
  dlg.addEventListener("close", () => { dlg.remove(); returnFocus?.focus?.(); });
  draw();
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}
