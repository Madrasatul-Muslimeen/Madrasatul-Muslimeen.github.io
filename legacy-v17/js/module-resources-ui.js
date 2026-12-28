// The "Resources" menu button on a module page and the panel under it (the Owner, 29 Nov 2026; data and rules in module-resources.js).
// Everyone sees the links; the owner or a prime (`canEdit()`) can also add a link, edit its name/address/type, hide it, and show a hidden one
// again. Nothing here talks to Firebase: `save(change)` is the page's job (it re-reads the tenant document and applies `change(settings)`, so
// two owners editing at once do not undo each other) and resolves with the settings now stored, or throws -- a failure is SHOWN in the panel (I15).
import { t } from "./i18n.js";
import { escapeHtml, safeHref } from "./html-escape.js";
import { resourceList, validateResourceInput, newResourceId, withResource, withResourceHidden, RESOURCE_KINDS } from "./module-resources.js";

const CSS = `
.res-wrap { margin: 0.4rem 0 0.6rem; }
.res-btn { min-height: 40px; display: inline-flex; align-items: center; gap: 0.4rem; }
.res-panel { margin-top: 0.5rem; border: 1px solid #d3dbea; border-radius: 0.6rem; padding: 0.7rem 0.8rem; background: #f7f9fd; color: #222; }
.res-panel[hidden] { display: none; }
.res-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.35rem; }
.res-item { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; padding: 0.35rem 0.5rem; border: 1px solid #e0e0e0; border-radius: 0.5rem; background: #fff; }
.res-kind { flex: 0 0 auto; font-size: 1.1rem; }
.res-link { flex: 1 1 12rem; min-width: 0; overflow-wrap: anywhere; color: #1F3A6E; font-weight: 600; }
.res-kindword { flex: 0 0 auto; font-size: 0.78rem; color: #555; }
.res-icon { flex: 0 0 auto; min-width: 40px; min-height: 40px; padding: 0; background: #fff; color: #1F3A6E; border: 1px solid #c9a24b; }
.res-empty { margin: 0; color: #555; font-size: 0.9rem; }
.res-form { margin-top: 0.7rem; padding-top: 0.6rem; border-top: 1px dashed #c9d2e6; display: flex; flex-direction: column; gap: 0.5rem; }
.res-form label { display: flex; flex-direction: column; gap: 0.2rem; font-size: 0.85rem; min-width: 0; }
.res-form input, .res-form select { width: 100%; box-sizing: border-box; min-height: 40px; padding: 0.4rem; font-size: 0.95rem; border: 1px solid #8c8c8c; border-radius: 0.35rem; background: #fff; color: #222; }
.res-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.res-actions button { min-height: 40px; }
.res-error { margin: 0; color: #a12a2a; font-size: 0.88rem; }
.res-hidden-head { margin: 0.7rem 0 0.3rem; font-size: 0.85rem; color: #555; }
`;
const KIND_ICON = { video: "🎬", audio: "🔊", pdf: "📄", link: "🔗" };
const kindWord = (k) => ({ video: t("Video"), audio: t("Audio"), pdf: t("PDF"), link: t("Link") }[k] ?? k);

/**
 * Mounts the button into `container` (an empty element). Returns { update({ moduleId, settings, canEdit }) } -- call it each time the
 * tenant document is (re)read. `save(change)` -> Promise<settings>.
 */
export function mountModuleResources({ container, save, now = () => Date.now() }) {
  if (!document.getElementById("moduleResourcesCss")) {
    const s = document.createElement("style");
    s.id = "moduleResourcesCss";
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  let moduleId = "", settings = {}, canEdit = false, open = false, editingId = null, error = "", pendingHideId = null, hideTimer = 0, busy = false, draft = null; // `draft`: what was typed, kept when a save fails

  container.innerHTML = `<div class="res-wrap">
    <button type="button" class="res-btn" id="resourcesBtn" aria-expanded="false" aria-controls="resourcesPanel"></button>
    <div class="res-panel" id="resourcesPanel" hidden></div>
  </div>`;
  const btn = container.querySelector("#resourcesBtn");
  const panel = container.querySelector("#resourcesPanel");

  function render() {
    btn.innerHTML = `<span aria-hidden="true">📚</span> ${escapeHtml(t("Resources"))} <span aria-hidden="true">${open ? "▴" : "▾"}</span>`;
    btn.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
    if (!open) return;
    const all = resourceList(moduleId, settings, { includeHidden: true });
    const shown = all.filter((r) => !r.hidden), hidden = all.filter((r) => r.hidden);
    const editing = editingId ? all.find((r) => r.id === editingId) : null;
    const row = (r) => {
      const href = safeHref(r.url);
      const link = href ? `<a class="res-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.title)}</a>` : `<span class="res-link">${escapeHtml(r.title)}</span>`;
      const tools = canEdit ? `<button type="button" class="res-icon" data-res-edit="${escapeHtml(r.id)}" title="${escapeHtml(t("Edit"))}" aria-label="${escapeHtml(t("Edit"))}: ${escapeHtml(r.title)}">✎</button>
        <button type="button" class="res-icon" data-res-hide="${escapeHtml(r.id)}" title="${escapeHtml(t("Hide"))}" aria-label="${escapeHtml(t("Hide"))}: ${escapeHtml(r.title)}">${pendingHideId === r.id ? escapeHtml(t("Hide?")) : "🗑"}</button>` : "";
      return `<li class="res-item"><span class="res-kind" aria-hidden="true">${KIND_ICON[r.kind] ?? "🔗"}</span>${link}<span class="res-kindword">${escapeHtml(kindWord(r.kind))}</span>${tools}</li>`;
    };
    const list = shown.length
      ? `<ul class="res-list">${shown.map(row).join("")}</ul>`
      : `<p class="res-empty">${escapeHtml(canEdit ? t("No resources yet. Add the first link below.") : t("No resources yet."))}</p>`;
    const hiddenBlock = canEdit && hidden.length
      ? `<p class="res-hidden-head">${escapeHtml(t("Hidden"))}</p><ul class="res-list">${hidden.map((r) => `<li class="res-item"><span class="res-link">${escapeHtml(r.title)}</span><button type="button" class="res-icon" style="padding:0 0.6rem" data-res-show="${escapeHtml(r.id)}">${escapeHtml(t("Show again"))}</button></li>`).join("")}</ul>`
      : "";
    const form = canEdit ? `<form class="res-form" id="resForm" novalidate>
      <label>${escapeHtml(t("Name"))}<input type="text" id="resTitle" maxlength="120" autocomplete="off" value="${escapeHtml(draft?.title ?? editing?.title ?? "")}"></label>
      <label>${escapeHtml(t("Link (PDF, video or audio address)"))}<input type="url" id="resUrl" inputmode="url" autocomplete="off" placeholder="https://" value="${escapeHtml(draft?.url ?? editing?.url ?? "")}"></label>
      <label>${escapeHtml(t("Type"))}<select id="resKind"><option value="">${escapeHtml(t("Detect from the link"))}</option>${RESOURCE_KINDS.map((k) => `<option value="${k}"${(draft ? draft.kind === k : editing && editing.kind === k) ? " selected" : ""}>${escapeHtml(kindWord(k))}</option>`).join("")}</select></label>
      ${error ? `<p class="res-error" role="alert" id="resError">${escapeHtml(error)}</p>` : ""}
      <div class="res-actions"><button type="submit" id="resSubmit"${busy ? " disabled" : ""}>${escapeHtml(editing ? t("Save changes") : t("Add link"))}</button>${editing ? `<button type="button" class="secondary" id="resCancel">${escapeHtml(t("Cancel"))}</button>` : ""}</div>
    </form>` : "";
    panel.innerHTML = list + hiddenBlock + form;
  }

  async function commit(change) {
    busy = true; error = "";
    render();
    try {
      settings = await save(change);
      editingId = null; draft = null;
    } catch (e) {
      error = t("Could not save: {why}", { why: String(e?.message ?? e).slice(0, 160) }); // I15: the person sees it
    }
    busy = false;
    render();
  }

  btn.addEventListener("click", () => { open = !open; if (!open) { editingId = null; error = ""; pendingHideId = null; draft = null; } render(); if (open) panel.querySelector("a, input")?.focus?.({ preventScroll: true }); });
  panel.addEventListener("click", (e) => {
    const edit = e.target.closest("[data-res-edit]"), hide = e.target.closest("[data-res-hide]"), show = e.target.closest("[data-res-show]");
    if (edit) { editingId = edit.dataset.resEdit; error = ""; draft = null; render(); panel.querySelector("#resTitle")?.focus(); return; }
    if (e.target.closest("#resCancel")) { editingId = null; error = ""; draft = null; render(); return; }
    if (hide) {
      const id = hide.dataset.resHide;
      if (pendingHideId !== id) { pendingHideId = id; clearTimeout(hideTimer); hideTimer = setTimeout(() => { pendingHideId = null; render(); }, 4000); render(); return; } // first tap asks, second hides
      pendingHideId = null; clearTimeout(hideTimer);
      commit((s) => withResourceHidden(s, moduleId, id, true));
      return;
    }
    if (show) commit((s) => withResourceHidden(s, moduleId, show.dataset.resShow, false));
  });
  panel.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!canEdit || busy) return;
    draft = { title: panel.querySelector("#resTitle").value, url: panel.querySelector("#resUrl").value, kind: panel.querySelector("#resKind").value };
    const v = validateResourceInput(draft);
    if (!v.ok) {
      error = v.error === "title" ? t("Please give the link a name.") : t("Please paste a full link that starts with http:// or https://");
      render();
      panel.querySelector(v.error === "title" ? "#resTitle" : "#resUrl")?.focus();
      return;
    }
    const id = editingId ?? newResourceId(now());
    commit((s) => withResource(s, moduleId, { ...v.item, id }));
  });

  render();
  return {
    update(next) {
      moduleId = next.moduleId; settings = next.settings ?? {}; canEdit = !!next.canEdit;
      if (!canEdit) { editingId = null; pendingHideId = null; }
      render();
    },
  };
}
