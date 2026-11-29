// A module page's "Resources": named links to videos, audio and PDFs (the Owner, 29 Nov 2026, on the Arabic Language page:
// "Enable a Menu button here for 'Resources' ... add links of PDF, Videos, Audios under it", and the first link "ALS - Why
// Learning Arabic?").
//
// PURE: no Firebase, no DOM. The list a reader sees is the module's BUILT-IN links (shipped here, so every reader has them with
// no read) plus the links the owner/prime added, stored in ONE additive field `moduleResources` on the TENANT document -- the
// same owner/prime-writable home as `learnNextKnownGroups` and `approachListTitle` (the tenant `allow update` rule names no
// field list), so no Rules change. A stored item with a built-in's id REPLACES it (that is how a built-in is renamed or hidden).
// Nothing is deleted (I4): "remove" means hidden, and a hidden link can be shown again.
//
// Only http(s) links are accepted, so a link can never be a script (javascript:) or a local file.
import { safeHref } from "./html-escape.js";

export const MODULE_RESOURCES_FIELD = "moduleResources";
export const RESOURCE_KINDS = ["video", "audio", "pdf", "link"];
const MAX_ITEMS = 200, MAX_TITLE = 120, MAX_URL = 2000;

/** The links every reader of a module gets. Add a module's built-ins here. */
export const BUILT_IN_RESOURCES = {
  arabic: [
    { id: "als-why-learning-arabic", title: "ALS - Why Learning Arabic?", url: "https://www.youtube.com/watch?v=SmbVPUiPdp0", kind: "video" },
  ],
};

/** What a link IS, read off its address (the owner may also pick the type by hand). */
export function kindOfUrl(url) {
  let u;
  try { u = new URL(String(url ?? "")); } catch { return "link"; }
  const host = u.hostname.replace(/^www\./i, "").toLowerCase();
  const path = u.pathname.toLowerCase();
  if (/\.pdf$/.test(path)) return "pdf";
  if (/\.(mp3|m4a|wav|ogg|oga|aac|opus|flac)$/.test(path)) return "audio";
  if (/\.(mp4|webm|mov|m4v|ogv)$/.test(path)) return "video";
  if (host === "youtu.be" || host === "youtube.com" || host.endsWith(".youtube.com") || host === "vimeo.com" || host.endsWith(".vimeo.com")) return "video";
  return "link";
}

const isHttp = (s) => /^https?:\/\//i.test(s);
const cleanId = (s) => (typeof s === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(s) ? s : null);

/** A stored/typed item made safe, or null. `title` and `url` are required; the type falls back to what the address says. */
export function cleanResource(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = cleanId(raw.id);
  const title = typeof raw.title === "string" ? raw.title.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE) : "";
  const urlIn = typeof raw.url === "string" ? raw.url.trim() : "";
  if (!id || !title || !urlIn || urlIn.length > MAX_URL || !isHttp(urlIn) || !safeHref(urlIn)) return null;
  const kind = RESOURCE_KINDS.includes(raw.kind) ? raw.kind : kindOfUrl(urlIn);
  const out = { id, title, url: urlIn, kind };
  if (raw.hidden === true) out.hidden = true;
  return out;
}

/** The stored settings of a tenant document, made safe: { [moduleId]: item[] }. Anything odd is dropped, never thrown. */
export function moduleResourcesFromTenantDoc(tenantDoc) {
  const raw = tenantDoc?.[MODULE_RESOURCES_FIELD];
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [moduleId, list] of Object.entries(raw)) {
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(moduleId) || !Array.isArray(list)) continue;
    const seen = new Set();
    const items = [];
    for (const r of list.slice(0, MAX_ITEMS)) {
      const c = cleanResource(r);
      if (c && !seen.has(c.id)) { seen.add(c.id); items.push(c); }
    }
    if (items.length) out[moduleId] = items;
  }
  return out;
}

/** The links of one module in the order a reader sees them: built-ins first, then added ones; a stored item with a built-in's id replaces it.
 *  Hidden ones leave unless `includeHidden`. Each item carries `builtIn`. */
export function resourceList(moduleId, settings, { includeHidden = false } = {}) {
  const builtIn = (BUILT_IN_RESOURCES[moduleId] ?? []).map((b) => ({ ...b, builtIn: true }));
  const stored = settings?.[moduleId] ?? [];
  const byId = new Map(stored.map((s) => [s.id, s]));
  const merged = builtIn.map((b) => (byId.has(b.id) ? { ...byId.get(b.id), builtIn: true } : b));
  for (const s of stored) if (!builtIn.some((b) => b.id === s.id)) merged.push({ ...s, builtIn: false });
  return includeHidden ? merged : merged.filter((m) => !m.hidden);
}

/** Check what the owner typed. { ok: true, item } (without an id yet) or { ok: false, error: "title" | "url" }. */
export function validateResourceInput({ title, url, kind } = {}) {
  const t = typeof title === "string" ? title.replace(/\s+/g, " ").trim() : "";
  if (!t) return { ok: false, error: "title" };
  const u = typeof url === "string" ? url.trim() : "";
  if (!u || u.length > MAX_URL || !isHttp(u) || !safeHref(u)) return { ok: false, error: "url" };
  try { new URL(u); } catch { return { ok: false, error: "url" }; }
  return { ok: true, item: { title: t.slice(0, MAX_TITLE), url: u, kind: RESOURCE_KINDS.includes(kind) ? kind : kindOfUrl(u) } };
}

/** A fresh id for an added link (the caller may pass the clock and a random source to test). */
export function newResourceId(now = Date.now(), rand = Math.random) {
  return `r${now.toString(36)}${Math.floor(rand() * 36 ** 4).toString(36).padStart(4, "0")}`;
}

/** A NEW settings object with the item added, or (same id) replaced. Returns the settings unchanged when the item is not valid. */
export function withResource(settings, moduleId, item) {
  const c = cleanResource(item);
  if (!c || !/^[a-z][a-z0-9_]{0,39}$/.test(moduleId)) return settings ?? {};
  const list = [...(settings?.[moduleId] ?? [])];
  const i = list.findIndex((x) => x.id === c.id);
  if (i >= 0) list[i] = c; else list.push(c);
  return { ...(settings ?? {}), [moduleId]: list.slice(0, MAX_ITEMS) };
}

/** A NEW settings object with a link hidden (or shown again). A built-in is hidden by storing its copy marked hidden. */
export function withResourceHidden(settings, moduleId, id, hide) {
  const current = resourceList(moduleId, settings, { includeHidden: true }).find((r) => r.id === id);
  if (!current) return settings ?? {};
  const { builtIn: _builtIn, hidden: _hidden, ...rest } = current;
  return withResource(settings, moduleId, hide ? { ...rest, hidden: true } : rest);
}

/** Save the whole settings object on the tenant document (additive field). `updateDocument` is envelope.js's. */
export async function saveModuleResources(db, tenantId, settings, updateDocument) {
  const clean = moduleResourcesFromTenantDoc({ [MODULE_RESOURCES_FIELD]: settings });
  await updateDocument(db, "tenants", tenantId, { [MODULE_RESOURCES_FIELD]: clean });
  return clean;
}
