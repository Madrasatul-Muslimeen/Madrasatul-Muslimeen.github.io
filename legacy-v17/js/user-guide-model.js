// The User Guide's shape and rules (the Owner, 27 Dec 2026 Sydney: "Place the user guide in the Home menu of MSA and make it
// editable by me with all standard editable functions. Enable a marking what goes to QR, so that only that part goes n updates
// in the QR at the same time." and "I edit only in MSA, QR gets that auto updated.").
// One saved copy, appSettings/userGuide: { title, sections: [{ id, title, level, html, qr }] }. MSA shows every section;
// QuranRevival shows only the sections marked qr, read from the same copy. Pure: no DOM, no Firebase (tools/i18n-verify/user-guide.mjs).

export const GUIDE_DOC_ID = "userGuide";
export const GUIDE_CACHE_KEY = "mm_user_guide";
export const GUIDE_LIMITS = Object.freeze({ sections: 120, title: 160, html: 60000, total: 800000 });

/** What a section body may hold: the editor's own formatting and the starting guide's tables. No script, style, frame,
    form, picture or event attribute; a link only to http(s) or mail. */
export const GUIDE_ALLOWED_TAGS = Object.freeze(["p", "br", "strong", "b", "em", "i", "u", "s", "h3", "h4", "ul", "ol", "li",
  "a", "blockquote", "hr", "table", "thead", "tbody", "tr", "th", "td"]);
export const GUIDE_ALLOWED_ATTR = Object.freeze(["href"]);
export const GUIDE_URI = /^(?:https?:\/\/|mailto:)/i;

const text = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max) : "");

/** A safe guide, or `fallback` when `raw` is not one (a failed or odd read keeps what is shown). */
export function cleanGuide(raw, fallback = null) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.sections)) return fallback;
  const seen = new Set();
  let total = 0;
  const sections = [];
  for (const s of raw.sections.slice(0, GUIDE_LIMITS.sections)) {
    if (!s || typeof s !== "object") continue;
    let id = text(s.id, 40).replace(/[^a-z0-9_-]/gi, "");
    if (!id || seen.has(id)) id = nextId([...seen].map((x) => ({ id: x })));
    seen.add(id);
    const html = typeof s.html === "string" ? s.html.slice(0, GUIDE_LIMITS.html) : "";
    total += html.length;
    if (total > GUIDE_LIMITS.total) break;
    sections.push({ id, title: text(s.title, GUIDE_LIMITS.title), level: s.level === 3 ? 3 : 2, html, qr: s.qr === true });
  }
  if (!sections.length) return fallback;
  return { title: text(raw.title, GUIDE_LIMITS.title), sections };
}

/** The sections a reader of this app sees: every one in MSA, only the marked ones in QR. */
export function sectionsFor(guide, app) {
  const all = guide?.sections || [];
  return app === "qr" ? all.filter((s) => s.qr === true) : all;
}

export function nextId(sections) {
  let n = 0;
  for (const s of sections) { const m = /^s(\d+)$/.exec(s.id || ""); if (m) n = Math.max(n, Number(m[1])); }
  return `s${String(n + 1).padStart(2, "0")}`;
}

/** Moves section i one place up (-1) or down (+1); a move past either end changes nothing. Returns a new list. */
export function moveSection(sections, i, dir) {
  const j = i + dir;
  if (i < 0 || i >= sections.length || j < 0 || j >= sections.length) return sections.slice();
  const out = sections.slice();
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** A new empty section after index `after` (-1 puts it first). */
export function addSection(sections, after) {
  const out = sections.slice();
  const at = Math.max(0, Math.min(out.length, after + 1));
  out.splice(at, 0, { id: nextId(sections), title: "New section", level: 2, html: "<p></p>", qr: false });
  return { sections: out, at };
}

export function deleteSection(sections, i) {
  return sections.filter((_, k) => k !== i);
}

/** Strips every tag and escapes the text: what is shown when the cleaner (DOMPurify) did not load. Safe, plain. */
export function plainText(html) {
  return String(html ?? "").replace(/<(script|style)[\s\S]*?<\/\1\s*>/gi, " ").replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim()
    .replace(/&(?!(?:amp|lt|gt|quot|#39);)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Cleans a section body before it is shown or saved. Uses the app's own DOMPurify; without it, plain text only. */
export function sanitizeGuideHtml(html, purify = globalThis.DOMPurify) {
  if (!purify || typeof purify.sanitize !== "function") return plainText(html) ? `<p>${plainText(html)}</p>` : "";
  return purify.sanitize(String(html ?? ""), {
    ALLOWED_TAGS: GUIDE_ALLOWED_TAGS.slice(), ALLOWED_ATTR: GUIDE_ALLOWED_ATTR.slice(), ALLOWED_URI_REGEXP: GUIDE_URI,
    ALLOW_DATA_ATTR: false, KEEP_CONTENT: true,
  });
}

/** Search: one character as search sees it (no accents or ʿ ʾ marks, any case), so "ayah" finds "āyah". */
const fold = (c) => c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ʿʾ‘’'`]/g, "").toLowerCase();
export function foldText(s) { return [...String(s ?? "")].map(fold).join(""); }

/** Where `q` occurs in `text`, as [start, end) ranges of `text` itself (UTF-16 indices), accents and case aside. */
export function findMatches(text, q) {
  const needle = foldText(q).trim();
  if (needle.length < 2) return [];
  let folded = "";
  const at = [];
  let i = 0;
  for (const ch of String(text ?? "")) {
    const f = fold(ch);
    for (let k = 0; k < f.length; k++) at.push(i);
    folded += f;
    i += ch.length;
  }
  at.push(i);
  const out = [];
  for (let p = folded.indexOf(needle); p >= 0; p = folded.indexOf(needle, p + needle.length)) {
    const end = p + needle.length;
    out.push([at[p], end < at.length - 1 ? at[end] : i]);
  }
  return out;
}
