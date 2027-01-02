// The Dua module's own page (PCF MSA J104; docs/governance/dua-module-plan.md), build round R1:
//   D19 the page (app/dua-study.html mounts this),
//   D01 the seven Dua groups, D21 the groups and a group's parts as pull-down menus,
//   D02 numbers in every group, in the group's own order,
//   D04 every Dua opens in its Dua Card, with ‹ › through its group and ← Back to the group.
// Build round R2:
//   D22 on the Dua Card only the Dua itself and the progress stay open; every other block (meaning, source, the whole
//       narration, ✓ Check) opens from the card's menu as a pop-up card with ✕ back to the Dua,
//   D11 the Asma ul Husna poster's bottom banner under every Dua Card, D12 a top banner frame above it,
//   D05 a title for every Dua that has one (groups.json `titles`, English and Bangla), until D03 can save titles.
// The re-layout is done here, around the card Hadith Study's Dua tab also uses, so that tab is unchanged.
// Build round R3: D07 the poster and D14 copy / share, both from the card's menu (dua-poster.js draws them from the
// "sheet" each card hands over here).
// The groups come from tools/hadith-data-pull/output/dua/groups.json (dua-groups.mjs), read when this page opens, never
// at the app's startup (I9). A Dua from the Hadith books opens the same Dua card as Hadith Study's Dua tab (duaCard in
// dua-browser.js), with its progress, notes, bookmark and checks. Where the reader is (group, part, list page, open
// Dua) is kept in this page's address, so every way back (decision 86) lands exactly here.
import { isStumblePublic, hasStumbleLesson, stumbleLessonHref } from "./stumble-gate.js";
import { t, num } from "./i18n.js";
import { getAppLang, quranFontStack } from "./prefs.js";
import { loadDuaCardsSummary, loadDuaCardsPage, loadDuaWordLinks, loadDuaVowels, loadDuaWordGrammar, loadDuaIndex, loadOpenitiBookIndex } from "./openiti-corpus.js";
import { duaCard, duaLoadFailed, fillDuaProgress, loadDuaCheckEnv } from "./dua-browser.js";
import { quickTaskButton } from "./quick-task.js";
import { el, openitiDisplayTitle, openitiArabicRowName } from "./hadith-shared-ui.js";
import { duaWords, duaNarration, duaWordsFingerprint } from "./dua-words.js";
import { placeDialogAtHome } from "./home-window.js";
import { posterNodes, shareNodes, selectionBar, fullTextNodes } from "./dua-poster.js";
import { openDuaWindow, canFloatDuaCard } from "./dua-card-window.js";
import { trapModal } from "./modal-focus.js";
import { installMenuTabs } from "./dua-menu-tabs.js";

const DRAFTS_URL = "../tools/hadith-data-pull/output/dua/draft-meanings.json";
const GROUPS_URL = "../tools/hadith-data-pull/output/dua/groups.json";
const BANNER_URL = "./img/dua-banner-bottom.webp";
export const PER_PAGE = 50;
export const GROUP_IDS = ["occasions", "books", "prophets", "rasul", "sahaba", "salaf", "ulama"];

// The Owner (14 Nov 2026): the madrasah's and a person's own groups are listed with the built-in ones. Their ids look like g-xxxxxxxx
// (dua-groups-menu.js, loaded on demand); their names are kept here once they are loaded.
const CUSTOM_ID = /^g-[a-z0-9]{8}$/;
const customNames = new Map();
/**
 * A Qur'anic dua reference "7:23" / "2:285-286" -> its permanent group key "quran-7-23" / "quran-2-285-286" (null otherwise). The same rule as
 * quranPlanKey in dua-saving-data.js, kept here so this page does not import the saving layer at start-up (I9); a test compares the two.
 */
export function quranKeyOf(ref) {
  const m = /^([0-9]{1,3}):([0-9]{1,3})(?:-([0-9]{1,3}))?$/.exec(String(ref ?? ""));
  return m ? `quran-${m[1]}-${m[2]}${m[3] ? `-${m[3]}` : ""}` : null;
}
// D01: the seven groups' names. "Rasulullah" is always followed by "Sallallahu A'laihi Wa Sallam" (saw128).
export function groupName(id) {
  if (customNames.has(id)) { const n = customNames.get(id); return (getAppLang() === "bn" && n.bn) || n.en; }
  return ({
    occasions: t("Dua by Occasions"), books: t("Dua by Hadith Books"), prophets: t("Dua of Prophets"),
    rasul: t("Dua of Rasulullah Sallallahu A'laihi Wa Sallam"), sahaba: t("Dua of the Sahaba"), salaf: t("Dua of the Salaf"),
    ulama: t("Dua of the Ulama"),
  })[id];
}
const EMPTY = {
  sahaba: () => t("No duas here yet. Each one needs a checked source: which Companion said it, and the book that reports it."),
  salaf: () => t("No duas here yet. Each one needs a checked source, for example an-Nawawi's al-Adhkār."),
  ulama: () => t("No duas here yet. Each one needs the scholar's name and the book it is from."),
};

let draftsPromise = null;
/** 10 B: the draft meanings file, read once on the first press of a Hisn card's Menu; a failed read is not kept. */
function loadDraftMeanings() {
  if (!draftsPromise) {
    draftsPromise = fetch(DRAFTS_URL).then((res) => { if (!res.ok) throw new Error("draft meanings"); return res.json(); }).then((d) => d?.meanings || {});
    draftsPromise.catch(() => { draftsPromise = null; });
  }
  return draftsPromise;
}

let groupsPromise = null;
/** The groups file, read once; a failed read is not kept, so Try again really asks again. */
export function loadDuaGroups({ fetchImpl = fetch, url = GROUPS_URL } = {}) {
  if (!groupsPromise) {
    groupsPromise = fetchImpl(url).then(async (res) => {
      if (!res.ok) throw new Error(`Could not load the Dua groups (${res.status}).`);
      return buildDuaGroups(await res.json());
    });
    groupsPromise.catch(() => { groupsPromise = null; });
  }
  return groupsPromise;
}

/** Pure: the file -> { groups: Map(id -> group), duaRow: Map(n -> [n, page, places, line]) }, every list as entries. */
export function buildDuaGroups(data) {
  if (!Array.isArray(data?.duas) || !Array.isArray(data?.groups)) throw new Error("Invalid Dua groups shape.");
  const duaRow = new Map(data.duas.map((r) => [r[0], r]));
  const groups = new Map();
  for (const g of data.groups) {
    const entries = (items, kind) => items.map((x) => (kind === "dua" ? { kind, n: x[0], std: x[1] ?? null } : { kind, ...x }));
    if (g.id === "occasions") groups.set(g.id, { id: g.id, parts: g.parts.map((p) => ({ id: p.id, en: p.en, bn: p.bn, items: entries(p.items, "hisn") })) });
    else if (g.id === "books") groups.set(g.id, { id: g.id, parts: g.parts.map((p) => ({ id: p.id, en: p.en, bn: p.bn, ar: p.ar, short: p.short, items: entries(p.items, "dua") })) });
    else if (g.id === "rasul") groups.set(g.id, { id: g.id, items: data.duas.map((r) => ({ kind: "dua", n: r[0] })) });
    else if (g.id === "prophets") groups.set(g.id, { id: g.id, items: entries(g.items, "quran") });
    else groups.set(g.id, { id: g.id, items: entries(g.items, "dua") });
  }
  for (const id of GROUP_IDS) if (!groups.has(id)) throw new Error(`Dua group ${id} is missing.`);
  return { groups, duaRow, titles: data.titles ?? {}, credits: data.credits ?? [] };
}

export const partName = (p) => (getAppLang() === "bn" && p.bn) || p.en;

/**
 * Pure (D05): a list entry's title in the reader's language -- { text, ar } -- or null. Bangla falls back to English;
 * with neither, a Hisn dhikr's chapter or a Hadith dua's book chapter heading stands in, in Arabic (ar: true).
 */
export function titleOf(data, e, lang = getAppLang()) {
  const pick = (tt) => (tt ? (lang === "bn" && tt.bn) || tt.en || null : null);
  if (e.kind === "quran" || e.kind === "added") { const x = pick(e.title); return x ? { text: x, ar: false } : null; }
  if (e.kind === "hisn") { const x = pick(e.title); return x ? { text: x, ar: false } : e.chapter ? { text: e.chapter, ar: true } : null; }
  const x = pick(data.titles?.[e.n]);
  if (x) return { text: x, ar: false };
  const line = data.duaRow?.get(e.n)?.[3];
  return Array.isArray(line) ? { text: line[0], ar: true } : null;
}
/** The list a place names: a part's items, a group's items, or null (a group with parts, none chosen). */
export function listOf(data, where) {
  const g = data.groups.get(where.g);
  if (!g) return null;
  if (g.parts) return g.parts.find((p) => p.id === where.part)?.items ?? null;
  return g.items;
}
// A group's count counts each dua once: one dua narrated in three books is one dua of "Dua by Hadith Books".
const keyOf = (e) => (e.kind === "dua" ? `d${e.n}` : e.kind === "hisn" ? `h${e.h}` : `q${e.ref}`);
export const countOf = (g) => (g.parts ? new Set(g.parts.flatMap((p) => p.items.map(keyOf))).size : g.items.length);

/** Where the reader is, read from and written to this page's address. */
export function readPlace(search) {
  const q = new URLSearchParams(search);
  const g = GROUP_IDS.includes(q.get("g")) || CUSTOM_ID.test(q.get("g") ?? "") ? q.get("g") : "rasul";
  const part = q.get("part") || null;
  const lp = Math.max(1, Number.parseInt(q.get("lp"), 10) || 1);
  const open = /^\d{1,5}$/.test(q.get("open") ?? "") ? Number(q.get("open")) : null;
  // Decision 90's way back from a dua word's Word card: ?view=dua&dua=<n> reopens that Dua's card.
  // D06 (round R4): a Dua bookmark, or the Continue strip, opens ?resume=dua:<n> -- the same Dua's card.
  const resume = /^dua:(\d{1,5})$/.exec(q.get("resume") ?? "");
  const dua = q.get("view") === "dua" && /^\d{1,5}$/.test(q.get("dua") ?? "") ? Number(q.get("dua")) : resume ? Number(resume[1]) : null;
  // A Hisn dhikr's tied Dua card, opened from that dhikr (open names the dhikr).
  const tie = /^\d{1,5}$/.test(q.get("tie") ?? "") ? Number(q.get("tie")) : null;
  // PCF MSA J106 7A (the Owner, 14 Nov 2026): the Hadith books' Dua chapters live here. ?books=1 lists the Dua books, &book=<versionUri> one book's chapters.
  const books = q.get("books") === "1";
  const bookRaw = q.get("book") ?? "";
  const book = books && /^[0-9A-Za-z.\-]{1,80}$/.test(bookRaw) ? bookRaw : null;
  return { g, part, lp, open, dua, tie, books, book };
}
function writePlace(where) {
  try {
    const u = new URL(location.href);
    for (const k of ["g", "part", "lp", "open", "tie", "view", "duaPage", "dua", "resume", "books", "book"]) u.searchParams.delete(k);
    u.searchParams.set("g", where.g);
    if (where.part) u.searchParams.set("part", where.part);
    if (where.lp > 1) u.searchParams.set("lp", String(where.lp));
    if (where.open != null) u.searchParams.set("open", String(where.open));
    if (where.tie != null) u.searchParams.set("tie", String(where.tie));
    if (where.books) { u.searchParams.set("books", "1"); if (where.book) u.searchParams.set("book", where.book); }
    history.replaceState(history.state, "", u);
  } catch { /* the page still works; only the way back from another page is less exact */ }
}

export function mountDuaStudy(root, { search = location.search } = {}) {
  const where = readPlace(search);
  // The madrasah's and the person's own groups (dua-groups-menu.js), loaded on demand: when the Dua groups menu opens, when a Dua's Menu is
  // pressed, when the address names a group, and once in the background after the first paint (for the admin's titles and group lists).
  let cg = null;
  const getCg = () => (cg ??= import("./dua-groups-menu.js").then((m) => m.createCustomGroups()));
  let cgCtl = null; // the controller once loaded (the list reads it to know whether the reader may put a group's Duas in order)
  const applyCustom = (c) => { cgCtl = c; c.apply(data); customNames.clear(); for (const [id, nm] of c.names) customNames.set(id, nm); };
  let groupNote = false; // an address named a group that could not be found or loaded: the list says so, once, in words
  let bgStarted = false;
  function backgroundCustom() {
    if (bgStarted) return;
    bgStarted = true;
    getCg().then(async (c) => {
      await c.ensure({ wait: true });
      if (!c.state.session) return;
      applyCustom(c);
      if (where.open == null && where.tie == null && !where.books && c.state.edits.size) render();
    }).catch(() => { /* titles and groups stay as they were; the built-in lists are untouched */ });
  }
  let data = null;
  const detourOf = () => (where.tie != null ? { n: where.tie, from: listOf(data, where)?.[where.open - 1]?.h } : null);

  // The Owner, 7 Nov: stepping ‹ › from a popped-up Dua Card must show the next dua IN the pop-up, not behind it.
  let carryPop = false;
  function dropPoppedCard() {
    for (const w of document.querySelectorAll("[data-dua-window]")) w.remove();
    document.body.classList.remove("dua-has-popped");
  }
  function popIfCarried(article) {
    if (!carryPop || !article?.isConnected) return;
    carryPop = false;
    article._duaPop?.();
  }
  function render() {
    try { quranPlayer?.stop(); } catch { /* nothing was playing */ }
    closePop();
    dropPoppedCard();
    root.textContent = "";
    closePull();
    const menu = el("div", "dua-pd-row");
    menu.id = "duaMenu";
    root.appendChild(menu);
    const body = el("div", "dua-study-body");
    body.id = "duaBody";
    root.appendChild(body);
    if (!data) {
      body.appendChild(el("p", "hadith-note", t("Loading…")));
      loadDuaGroups().then(async (d) => {
        data = d;
        if (CUSTOM_ID.test(where.g)) {
          try { const c = await getCg(); await c.ensure({ wait: true }); applyCustom(c); } catch { /* falls back below */ }
          if (!data.groups.has(where.g)) { Object.assign(where, { g: "rasul", part: null, open: null }); groupNote = true; }
        }
        settle(); render(); backgroundCustom();
      }).catch((err) => duaLoadFailed(body, render, err));
      return;
    }
    renderMenu(menu);
    writePlace(where);
    if (where.books) return renderBooks(body);
    if (where.tie != null) return renderDetour(body);
    const list = listOf(data, where);
    if (where.open != null && list?.[where.open - 1]) return renderCard(body, list, where.open);
    renderList(body, list);
  }

  // A place read from an address may name something that is not there (an old link): fall back to the group's start.
  function settle() {
    const g = data.groups.get(where.g);
    if (g.parts && !g.parts.some((p) => p.id === where.part)) where.part = null;
    if (!g.parts) where.part = null;
    const list = listOf(data, where);
    // Back from a tied Dua card's Word card or narration: the tie still stands only if the dhikr really holds it.
    if (where.tie != null && list?.[where.open - 1]?.card !== where.tie) where.tie = null;
    if (where.tie != null) where.dua = null;
    if (where.dua != null) {
      // Coming back from a Word card: find the Dua in this list, or else in the whole Rasulullah list.
      let i = list?.findIndex((e) => e.kind === "dua" && e.n === where.dua) ?? -1;
      if (i < 0 && list) i = list.findIndex((e) => e.kind === "hisn" && e.card === where.dua);
      if (i < 0) { where.g = "rasul"; where.part = null; i = data.groups.get("rasul").items.findIndex((e) => e.n === where.dua); }
      where.open = i >= 0 ? i + 1 : null;
      where.dua = null;
    }
    const n = listOf(data, where)?.length ?? 0;
    if (where.open != null && (where.open < 1 || where.open > n)) where.open = null;
    where.lp = Math.min(where.lp, Math.max(1, Math.ceil(n / PER_PAGE)));
  }

  // ---- D21: the groups, and a group's parts, as pull-down menus ----
  let pull = null;
  function closePull() {
    if (!pull) return;
    pull.box.remove(); pull.btn.setAttribute("aria-expanded", "false");
    document.removeEventListener("click", pull.outside, true);
    document.removeEventListener("keydown", pull.esc, true);
    pull = null;
  }
  function openPull(btn, fill) {
    if (pull?.btn === btn) { closePull(); return; }
    closePull();
    const box = el("div", "dua-pull");
    box.setAttribute("role", "menu");
    fill(box);
    btn.after(box);
    btn.setAttribute("aria-expanded", "true");
    // Audit part 138 D5: with large text the menu could run past the bottom of the screen; it ends inside it and scrolls
    // within itself (never shorter than about four rows).
    const room = innerHeight - box.getBoundingClientRect().top - 8;
    if (room < box.offsetHeight) box.style.maxHeight = `${Math.max(room, Math.min(box.offsetHeight, 12 * parseFloat(getComputedStyle(box).fontSize)))}px`;
    const outside = (e) => { if (!box.contains(e.target) && !btn.contains(e.target)) closePull(); };
    const esc = (e) => { if (e.key === "Escape") { closePull(); btn.focus(); } };
    document.addEventListener("click", outside, true);
    document.addEventListener("keydown", esc, true);
    pull = { btn, box, outside, esc };
    (box.querySelector("[aria-current]") ?? box.querySelector("button"))?.focus();
  }
  function pullItem(label, n, current, go, cls = "") {
    const b = el("button", `dua-pull-item ${cls}`.trim());
    b.type = "button";
    b.setAttribute("role", "menuitem");
    b.append(el("span", "dua-pull-label", label), el("span", "dua-pull-count", num(n)));
    if (current) b.setAttribute("aria-current", "true");
    b.addEventListener("click", () => { closePull(); go(); });
    return b;
  }
  function go(next) { groupNote = false; Object.assign(where, { part: null, lp: 1, open: null, tie: null, books: false, book: null }, next); render(); root.scrollIntoView({ block: "start" }); }
  function openBooks() { closePull(); Object.assign(where, { part: null, lp: 1, open: null, tie: null, books: true, book: null }); render(); root.scrollIntoView({ block: "start" }); }
  function pdButton(small, big, kind) {
    const b = el("button", "dua-pd");
    b.type = "button";
    b.dataset.duaPd = kind;
    b.setAttribute("aria-haspopup", "menu");
    b.setAttribute("aria-expanded", "false");
    b.append(el("small", null, small), el("b", null, `${big} ▾`));
    return b;
  }
  function renderMenu(menu) {
    const g = data.groups.get(where.g);
    const wrap = el("div", "dua-pd-wrap");
    const gb = pdButton(t("Dua groups"), groupName(where.g), "groups");
    gb.addEventListener("click", () => openPull(gb, (box) => {
      for (const id of GROUP_IDS) {
        const it = pullItem(groupName(id), countOf(data.groups.get(id)), where.g === id, () => go({ g: id }));
        it.dataset.duaGroup = id;
        box.appendChild(it);
      }
      // The Owner (14 Nov): Admin's groups and My groups are part of THIS menu: open one, add, rename, move, delete.
      const host = el("div", "dua-pull-custom");
      host.appendChild(el("p", "hadith-note", t("Loading…")));
      box.appendChild(host);
      getCg().then(async (c) => {
        await c.ensure({ wait: true });
        applyCustom(c);
        c.mountMenuTrees(host, {
          onOpen: (n) => { closePull(); go({ g: n.id }); },
          onChange: () => { applyCustom(c); if (CUSTOM_ID.test(where.g) && !data.groups.has(where.g)) go({ g: "rasul" }); },
        });
      }).catch(() => { host.textContent = ""; host.appendChild(el("p", "hadith-note", t("Could not load the groups."))); });
    }));
    wrap.appendChild(gb);
    menu.appendChild(wrap);
    const bk = el("button", "dua-pd");
    bk.type = "button";
    bk.dataset.duaPd = "books";
    bk.append(el("small", null, t("Hadith Books")), el("b", null, t("Dua chapters")));
    if (where.books) bk.setAttribute("aria-current", "true");
    bk.addEventListener("click", openBooks);
    const bkw = el("div", "dua-pd-wrap");
    bkw.appendChild(bk);
    menu.appendChild(bkw);
    if (g.parts) {
      const cur = g.parts.find((p) => p.id === where.part);
      const pw = el("div", "dua-pd-wrap");
      const pb = pdButton(groupName(where.g), cur ? partName(cur) : t("Choose a part"), "parts");
      pb.addEventListener("click", () => openPull(pb, (box) => {
        for (const p of g.parts) {
          const it = pullItem(partName(p), p.items.length, where.part === p.id, () => go({ g: where.g, part: p.id }));
          it.dataset.duaPart = p.id;
          box.appendChild(it);
        }
      }));
      pw.appendChild(pb);
      menu.appendChild(pw);
    }
  }

  // ---- PCF MSA J106 7A: the Hadith books' Dua chapters (moved here from the Hadith page's Dua tab) ----
  function renderBooks(body) {
    const section = el("section", "dua-section");
    section.id = "duaSection";
    section.appendChild(el("h2", "dua-study-h", t("Dua — the Dua chapters of the Hadith books")));
    section.appendChild(el("p", "hadith-note", t("Each narration shows its standard number, a Bangla or English translation where HadeethEnc has one, and the other books that narrate the same dua.")));
    const list = el("div", "hadith-list");
    section.appendChild(list);
    body.appendChild(section);
    list.appendChild(el("p", "hadith-note", t("Loading…")));
    const toAll = () => { where.book = null; render(); };
    const crumb = () => { const b = el("button", "hadeethenc-crumb", t("← All Dua books")); b.type = "button"; b.dataset.duaBack = "true"; b.addEventListener("click", toAll); return b; };
    loadDuaIndex().then(async (dua) => {
      list.textContent = "";
      if (!where.book) {
        for (const b of dua.books) {
          const row = el("button", "hadith-row");
          row.type = "button";
          row.dataset.duaBook = b.versionUri;
          const name = el("span", "hadith-row-name");
          const ar = el("span", "openiti-title-ar", b.titleAr); ar.lang = "ar"; ar.dir = "rtl";
          name.append(ar, document.createTextNode(` — ${b.titleEn}`));
          row.append(name, el("span", "hadith-row-meta", t("{n} narrations", { n: num(b.narrations) })));
          row.addEventListener("click", () => { where.book = b.versionUri; render(); root.scrollIntoView({ block: "start" }); });
          list.appendChild(row);
        }
        return;
      }
      const book = dua.books.find((b) => b.versionUri === where.book);
      if (!book) { where.book = null; render(); return; }
      list.appendChild(crumb());
      list.appendChild(el("h3", "dua-book-heading", book.titleEn));
      const index = await loadOpenitiBookIndex(book.versionUri);
      for (const id of book.chapterIds) {
        const c = index.chapters.find((x) => x.id === id);
        if (!c) continue;
        const row = el("button", "hadith-row");
        row.type = "button";
        row.dataset.duaChapter = id;
        row.appendChild(openitiArabicRowName(openitiDisplayTitle(c.title)));
        row.appendChild(el("span", "hadith-row-meta", t("{n} narrations", { n: num(c.hadithCount || c.passageCount) })));
        // The chapter opens in Hadith Books with ← Back, which (history.back) returns to THIS address: the book's chapter list.
        row.addEventListener("click", () => { location.href = `./hadith-collections.html?openiti=${encodeURIComponent(book.versionUri)}&chapter=${encodeURIComponent(id)}&back=1`; });
        list.appendChild(row);
      }
    }).catch((err) => {
      duaLoadFailed(list, render, err);
      if (where.book) list.prepend(crumb());
    });
  }

  // ---- D02: the numbered list ----
  function renderList(body, list) {
    const g = data.groups.get(where.g);
    const cur = g.parts?.find((p) => p.id === where.part);
    body.appendChild(el("h2", "dua-study-h", cur ? partName(cur) : groupName(where.g)));
    if (groupNote) { // stays until the reader chooses another place (go())
      const gn = el("p", "hadith-note dua-group-missing", t("That group could not be found, so the main Dua list is shown."));
      gn.setAttribute("role", "status");
      body.appendChild(gn);
    }
    if (!list) {
      // A group with parts and none chosen yet: its parts, each a button.
      const tiles = el("div", "dua-tiles");
      for (const p of g.parts) {
        const b = el("button", "dua-tile");
        b.type = "button";
        b.dataset.duaPart = p.id;
        b.appendChild(el("b", null, partName(p)));
        if (p.ar) { const a = el("span", "dua-tile-ar", p.ar); a.lang = "ar"; a.dir = "rtl"; b.appendChild(a); }
        b.appendChild(el("span", "dua-tile-n", t("{n} duas", { n: num(p.items.length) })));
        b.addEventListener("click", () => go({ g: where.g, part: p.id }));
        tiles.appendChild(b);
      }
      body.appendChild(tiles);
      return;
    }
    // The admin may add a Dua of the madrasah's own text to one of the madrasah's groups (dua-groups-menu.js, already loaded for it).
    if (g.custom === "admin") {
      const addHost = el("div", "dua-add-host");
      body.appendChild(addHost);
      getCg().then((c) => c.newDuaForm(addHost, { groupId: where.g, onSaved: () => { applyCustom(c); render(); } })).catch(() => {});
    }
    if (!list.length) {
      const e = el("p", "hadith-note dua-empty", EMPTY[where.g]?.() ?? t("No duas here yet."));
      e.dataset.duaEmpty = where.g;
      body.appendChild(e);
      return;
    }
    if (where.g === "occasions") body.appendChild(el("p", "hadith-note", t("From Hisn al-Muslim (al-Qaḥṭānī), in its own order.")));
    if (where.g === "rasul" || where.g === "books") body.appendChild(el("p", "hadith-note", t("Most narrated first. Each dua's narrations were found by matching words and are still to be checked.")));
    const pages = Math.ceil(list.length / PER_PAGE);
    const from = (where.lp - 1) * PER_PAGE;
    const pager = () => {
      const nav = el("div", "dua-pager");
      if (pages < 2) return nav;
      const prev = el("button", "dua-ref", `‹ ${t("Previous")}`);
      prev.type = "button"; prev.disabled = where.lp <= 1; prev.dataset.duaListPrev = "";
      prev.addEventListener("click", () => { where.lp--; render(); root.scrollIntoView({ block: "start" }); });
      const next = el("button", "dua-ref", `${t("Next")} ›`);
      next.type = "button"; next.disabled = where.lp >= pages; next.dataset.duaListNext = "";
      next.addEventListener("click", () => { where.lp++; render(); root.scrollIntoView({ block: "start" }); });
      nav.append(prev, el("span", "hadith-note", t("{from}–{to} of {total}", { from: num(from + 1), to: num(Math.min(from + PER_PAGE, list.length)), total: num(list.length) })), next);
      return nav;
    };
    body.appendChild(pager());
    const ol = el("ol", "dua-list");
    ol.start = from + 1;
    const canOrder = !!(g.custom && cgCtl?.canEditGroup(where.g) && list.length > 1);
    const orderStatus = el("p", "hadith-note dua-order-status");
    orderStatus.setAttribute("role", "status");
    if (canOrder) body.appendChild(orderStatus);
    // Moves the entry at list index `from` to sit before the entry currently at `before` (an index into the same list, 0..length).
    async function placeAt(fromIdx, before) {
      const rest = list.filter((_, k) => k !== fromIdx);
      const pos = before > fromIdx ? before - 1 : before;
      if (pos === fromIdx || pos < 0 || pos > rest.length) return;
      const key = cgCtl.keyOfEntry(list[fromIdx]);
      const prevKey = pos > 0 ? cgCtl.keyOfEntry(rest[pos - 1]) : null;
      const nextKey = pos < rest.length ? cgCtl.keyOfEntry(rest[pos]) : null;
      const r = await cgCtl.moveInGroup(where.g, key, { prevKey, nextKey });
      if (!r.ok) { orderStatus.textContent = t("Could not save. Nothing was changed."); return; }
      applyCustom(cgCtl);
      render();
    }
    // Pointer drag (mouse or finger) on the grip: the row under the pointer shows where it will land; letting go moves it there.
    function startDrag(ev, grip, fromIdx, olEl) {
      ev.preventDefault();
      grip.setPointerCapture?.(ev.pointerId);
      let target = null, after = false;
      const clear = () => olEl.querySelectorAll(".dua-drop-before, .dua-drop-after").forEach((x) => x.classList.remove("dua-drop-before", "dua-drop-after"));
      const move = (e) => {
        clear();
        const li = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".dua-list-item-ordered");
        if (!li || !olEl.contains(li)) { target = null; return; }
        const r = li.getBoundingClientRect();
        after = e.clientY > r.top + r.height / 2;
        target = Number(li.dataset.duaIndex);
        li.classList.add(after ? "dua-drop-after" : "dua-drop-before");
      };
      const up = () => {
        grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up);
        clear();
        if (target != null) placeAt(fromIdx, target + (after ? 1 : 0));
      };
      grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
    }
    list.slice(from, from + PER_PAGE).forEach((e, k) => {
      const i = from + k + 1;
      const li = el("li", "dua-list-item");
      const b = el("button", "dua-row");
      b.type = "button";
      b.dataset.duaNo = String(i);
      b.appendChild(el("span", "dua-row-no", num(i)));
      const main = el("span", "dua-row-main");
      const [line, meta] = rowText(e);
      const tt = titleOf(data, e);
      if (tt && !tt.ar) { const ts = el("span", "dua-row-title", tt.text); ts.dataset.duaRowTitle = ""; main.appendChild(ts); }
      if (line) {
        const ar = el("span", `dua-row-ar${line.heading ? " dua-row-heading" : ""}`, line.text);
        ar.lang = "ar"; ar.dir = "rtl";
        if (!line.heading) ar.style.fontFamily = quranFontStack();
        main.appendChild(ar);
      }
      main.appendChild(el("span", "dua-row-meta", meta));
      b.appendChild(main);
      b.addEventListener("click", () => { where.open = i; render(); root.scrollIntoView({ block: "start" }); });
      li.appendChild(b);
      // The Owner (14 Nov): the Duas of a group the reader may change are dragged into order (a grip), or moved with ↑ ↓ (keyboard, phone).
      if (canOrder) {
        li.classList.add("dua-list-item-ordered");
        li.dataset.duaIndex = String(i - 1);
        const tools = el("span", "dua-order-tools");
        const grip = el("span", "dua-order-grip", "⠿");
        grip.dataset.duaGrip = String(i); grip.setAttribute("aria-hidden", "true");
        const up = el("button", "dua-ref dua-order-btn", "↑");
        up.type = "button"; up.dataset.duaUp = String(i); up.disabled = i <= 1;
        up.setAttribute("aria-label", `${t("Move up")} ${num(i)}`);
        up.addEventListener("click", () => placeAt(i - 1, i - 2));
        const down = el("button", "dua-ref dua-order-btn", "↓");
        down.type = "button"; down.dataset.duaDown = String(i); down.disabled = i >= list.length;
        down.setAttribute("aria-label", `${t("Move down")} ${num(i)}`);
        down.addEventListener("click", () => placeAt(i - 1, i + 1));
        grip.addEventListener("pointerdown", (ev) => startDrag(ev, grip, i - 1, ol));
        tools.append(grip, up, down);
        li.appendChild(tools);
      }
      ol.appendChild(li);
    });
    body.appendChild(ol);
    body.appendChild(pager());
    if (where.focusNo) {
      root.querySelector(`[data-dua-no="${where.focusNo}"]`)?.focus();
      where.focusNo = null;
    }
  }

  /** A list row's Arabic line ({ text, heading }) and its line of facts, in the reader's language. */
  function rowText(e) {
    if (e.kind === "dua") {
      const r = data.duaRow.get(e.n);
      const line = r?.[3] ? (Array.isArray(r[3]) ? { text: r[3][0], heading: true } : { text: r[3] }) : null;
      const bits = [t("Dua {n}", { n: num(e.n) })];
      if (e.std) bits.push(t("No. {n}", { n: num(e.std) }));
      if (r) bits.push(t("Narrated in {n} places", { n: num(r[2]) }));
      return [line, bits.join(" · ")];
    }
    if (e.kind === "hisn") {
      const bits = [t("Hisn al-Muslim {ref}", { ref: num(e.h) })];
      if (e.count > 1) bits.push(t("{n} times", { n: num(e.count) }));
      return [{ text: e.ar.length > 90 ? `${e.ar.slice(0, 90)} …` : e.ar }, bits.join(" · ")];
    }
    if (e.kind === "added") {
      const ar = e.added.ar ?? "";
      return [{ text: ar.length > 90 ? `${ar.slice(0, 90)} …` : ar }, t("Added by the madrasah")];
    }
    // A Qur'anic dua of a Prophet.
    const L = getAppLang() === "bn" ? "bn" : "en";
    return [{ text: e.ar.length > 90 ? `${e.ar.slice(0, 90)} …` : e.ar }, `${e.who[L]} · ${t("Qur'an {ref}", { ref: num(e.ref) })}`];
  }

  // ---- D04: the Dua Card, with ‹ › through its group and ← Back to the group ----
  function cardBar(list, i, backLabel, onBack) {
    const bar = el("div", "dua-card-bar");
    const back = el("button", "hadeethenc-crumb dua-card-back", backLabel);
    back.type = "button";
    back.dataset.duaCardBack = "";
    back.addEventListener("click", onBack);
    bar.appendChild(back);
    if (list) {
      const steps = el("div", "dua-card-steps");
      const prev = el("button", "dua-ref", "‹");
      prev.type = "button"; prev.disabled = i <= 1; prev.dataset.duaCardPrev = "";
      prev.setAttribute("aria-label", t("Previous dua"));
      prev.addEventListener("click", () => { carryPop = !!document.querySelector("[data-dua-window], .dua-card-popped"); where.open = i - 1; where.tie = null; render(); });
      const next = el("button", "dua-ref", "›");
      next.type = "button"; next.disabled = i >= list.length; next.dataset.duaCardNext = "";
      next.setAttribute("aria-label", t("Next dua"));
      next.addEventListener("click", () => { carryPop = !!document.querySelector("[data-dua-window], .dua-card-popped"); where.open = i + 1; where.tie = null; render(); });
      const pos = el("span", "hadith-note dua-card-pos", t("{i} of {n}", { i: num(i), n: num(list.length) }));
      pos.dataset.duaCardPos = `${i}/${list.length}`;
      steps.append(prev, pos, next);
      bar.appendChild(steps);
    }
    return bar;
  }
  function backToList() {
    const i = where.open;
    where.open = null;
    where.lp = Math.ceil(i / PER_PAGE);
    where.focusNo = i;
    render();
  }
  function renderCard(body, list, i) {
    const g = data.groups.get(where.g);
    const cur = g.parts?.find((p) => p.id === where.part);
    const name = cur ? partName(cur) : groupName(where.g);
    const bar = cardBar(list, i, t("← Back to {name}", { name }), backToList);
    body.appendChild(bar);
    const e = list[i - 1];
    const slot = framedHost(body, titleOf(data, e));
    slot.parentElement.dataset.duaOpen = String(i);
    if (e.kind === "dua") return mountHadithDuaCard(slot, e.n, bar);
    if (e.kind === "added") { slot.appendChild(addedCard(e)); return; }
    if (e.kind === "hisn") { const c = hisnCard(e, bar); slot.appendChild(c); return popIfCarried(c); }
    const qc = quranCard(e, bar);
    slot.appendChild(qc);
    popIfCarried(qc);
  }
  /** A Dua the madrasah added: its own text, and the groups / title editor in plain view (there is no Hadith-book card to hang them on). */
  function addedCard(e) {
    const card = el("article", "hadith-card dua-card dua-added-card");
    card.dataset.duaAddedCard = e.key;
    const ar = el("p", "dua-added-ar", e.added.ar ?? ""); ar.lang = "ar"; ar.dir = "rtl"; ar.style.fontFamily = quranFontStack();
    card.appendChild(ar);
    const L = getAppLang() === "bn" ? "bn" : "en";
    const meaning = e.added[L] || e.added.en || e.added.bn;
    if (meaning) card.appendChild(el("p", "dua-added-meaning", meaning));
    card.appendChild(el("p", "hadith-note", t("Added by the madrasah")));
    const editHost = el("div", "dua-keep-edit-host");
    card.appendChild(editHost);
    getCg().then(async (c) => {
      await c.ensure({ wait: true });
      if (!c.state.session) return;
      applyCustom(c);
      c.keepEditor(editHost, e.key, {
        current: CUSTOM_ID.test(where.g) ? where.g : null,
        onSaved: () => applyCustom(c),
        onRemoved: () => { applyCustom(c); backToList(); },
      });
    }).catch(() => { /* the text still shows */ });
    return card;
  }
  function renderDetour(body) {
    const detour = detourOf();
    body.appendChild(cardBar(null, 0, t("← Back to Hisn al-Muslim {ref}", { ref: num(detour.from) }), () => { where.tie = null; render(); }));
    const slot = framedHost(body, titleOf(data, { kind: "dua", n: detour.n }));
    slot.parentElement.dataset.duaTieOpen = String(detour.n);
    mountHadithDuaCard(slot, detour.n);
  }

  // ---- D12 the top banner frame, D05 the title, D11 the bottom banner: the frame every Dua Card sits in ----
  function framedHost(body, title) {
    const host = el("div", "dua-card-host dua-frame");
    const arch = el("div", "dua-arch");
    arch.dataset.duaTopBanner = "";
    const ph = el("div", "dua-arch-ph");
    const b = el("b", null, "بِسْمِ ٱللَّهِ"); b.lang = "ar"; b.dir = "rtl";
    ph.append(b, el("span", null, t("Top banner · text to come")));
    arch.appendChild(ph);
    host.appendChild(arch);
    if (title) {
      const h = el("h2", `dua-card-title${title.ar ? " dua-card-title-ar" : ""}`, title.text);
      h.dataset.duaTitle = title.ar ? "ar" : "text";
      if (title.ar) { h.lang = "ar"; h.dir = "rtl"; }
      host.appendChild(h);
    }
    const slot = el("div", "dua-card-slot");
    host.appendChild(slot);
    const img = el("img", "dua-banner-bottom");
    img.src = BANNER_URL;
    img.alt = "Learn Deen On-the-Go · Madrasatul Muslimeen · Quran Revival · Aqhlaq · Ilm · Tawheed · Dawah · Hukm";
    img.loading = "lazy";
    img.dataset.duaBottomBanner = "";
    host.appendChild(img);
    body.appendChild(host);
    return slot;
  }

  // ---- D22: the card's menu; each block it names opens as a pop-up card with ✕ back to the Dua ----
  let pop = null;
  function closePop() {
    if (!pop) return;
    const { box, nodes, stash, from, esc, release } = pop;
    pop = null;
    release();
    if (stash) for (const n of nodes) stash.appendChild(n);
    box.remove();
    document.removeEventListener("keydown", esc, true);
    if (from?.isConnected) from.focus();
  }
  function openPop(from, label, nodes, stash, { openFirst = false, empty = null, key = null } = {}) {
    closePop();
    const box = el("div", "dua-pop");
    box.setAttribute("role", "dialog");
    const inBlocks = document.body.classList.contains("pc-blocks");
    if (!inBlocks) box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", label);
    box.dataset.duaPop = from.dataset.duaMenu;
    const card = el("section", "dua-popcard");
    const head = el("div", "dua-pophead");
    const close = el("button", "dua-ref dua-pop-close", key === "poster" ? `← ${t("Back")}` : `✕ ${t("Close")}`);
    close.type = "button";
    close.dataset.duaPopClose = "";
    close.addEventListener("click", closePop);
    head.append(el("h3", null, label), close);
    card.appendChild(head);
    for (const n of nodes) card.appendChild(n);
    if (!nodes.length && empty) card.appendChild(el("p", "hadith-note", empty));
    box.appendChild(card);
    box.addEventListener("click", (ev) => {
      if (ev.target === box) closePop();
      // ✓ Check opens its panel under the card: the pop-up closes so the panel is in view.
      else if (ev.target.closest?.("[data-dua-check-open]")) closePop();
    });
    const esc = (ev) => { if (ev.key === "Escape" && pop?.box === box) { ev.stopPropagation(); closePop(); } };
    document.addEventListener("keydown", esc, true);
    (inBlocks ? document.body : root).appendChild(box);
    if (key === "poster" && !inBlocks) placeDialogAtHome(card); // the Asma way: at the home window's size on a computer
    // Audit part 156 (3, 4): the pop-up is aria-modal, so Tab and Shift+Tab wrap inside it (the shared trapModal) instead
    // of walking out to the page behind; closing it still returns focus to the menu button that opened it.
    pop = { box, nodes, stash, from, esc, release: inBlocks ? () => {} : trapModal(box) };
    if (openFirst) { const d = card.querySelector("details"); if (d) d.open = true; }
    close.focus();
  }
  /**
   * Moves each section's blocks out of `article` into a hidden stash and puts the card's menu where `before` is (or at
   * the end). sections: [{ key, label, nodes, openFirst?, empty? }]; a section with no blocks and no `empty` is left out.
   */
  function cardMenu(article, sections, before = null, panel = null) {
    const stash = el("div", "dua-pop-stash");
    stash.hidden = true;
    const menu = el("nav", "dua-card-menu");
    menu.setAttribute("aria-label", t("Dua Card menu"));
    for (const s of sections) {
      if (s.build) {
        // D07 / D14: drawn fresh each time it opens, from what the card shows now.
        const b = el("button", "dua-ref dua-menu-btn", s.label);
        b.type = "button";
        b.dataset.duaMenu = s.key;
        b.setAttribute("aria-haspopup", "dialog");
        b.addEventListener("click", () => openPop(b, s.label, s.build(), null, s));
        menu.appendChild(b);
        continue;
      }
      if (!s.nodes.length && !s.empty) continue;
      for (const n of s.nodes) stash.appendChild(n);
      const b = el("button", "dua-ref dua-menu-btn", s.label);
      b.type = "button";
      b.dataset.duaMenu = s.key;
      b.setAttribute("aria-haspopup", "dialog");
      b.addEventListener("click", () => openPop(b, s.label, s.nodes, stash, s));
      menu.appendChild(b);
    }
    // D26: the card's own "Your selections" chips sit above its menu; the poster and sharing read them.
    const withSheet = sections.find((s) => s.sheet);
    const sel = withSheet ? selectionBar(withSheet.sheet) : null;
    if (panel) { if (sel) panel.appendChild(sel); panel.appendChild(menu); }
    else if (before?.parentElement === article) { if (sel) article.insertBefore(sel, before); article.insertBefore(menu, before); }
    else { if (sel) article.appendChild(sel); article.appendChild(menu); }
    article.appendChild(stash);
    return menu;
  }
  const kids = (article, sel) => [...article.children].filter((c) => c.matches(sel));
  /** D07 / D14: the poster and copy / share entries of a card's menu, for the sheet `sheetOf()` gives when opened. */
  const sheetSections = (sheetOf) => [
    { key: "fulltext", label: `📖 ${t("Full text")}`, build: () => whenReady(sheetOf, (sh) => [fullTextNodes(sh)]) },
    { key: "poster", label: `🖼 ${t("Poster")}`, sheet: sheetOf, build: () => whenReady(sheetOf, (sh) => posterNodes(sh, closePop)) },
    { key: "share", label: `${t("Copy / share")}`, build: () => whenReady(sheetOf, (sh) => shareNodes(sh, closePop)) },
  ];
  /**
   * Follow-up from the Architect (8 Nov): a sheet may still be loading its translation or draft meaning (`sheet.ready`).
   * The pop-up is built at once, and rebuilt in place when that arrives, so a fast press never shows a poster without it.
   */
  function whenReady(sheetOf, make) {
    const first = sheetOf();
    const holder = el("div", "dua-ready-holder");
    holder.append(...make(first));
    if (first.ready) first.ready.then(() => { const next = sheetOf(); if (next.en !== first.en || next.bn !== first.bn) holder.replaceChildren(...make(next)); });
    return [holder];
  }
  const titled = (tt) => ({ title: tt && !tt.ar ? tt.text : null, titleAr: tt?.ar ? tt.text : null });
  /** D22 for the Hadith books' Dua card: words and progress stay; meaning, source, narration and ✓ Check pop up. */
  function layoutHadithCard(article, sheetOf, bar = null) {
    // The Owner, 7 Nov: "The whole narration" and "Full text" were the same wish. The narration (chain and all, the dua's
    // own words marked) now lives inside 📖 Full text, so the card's own fold is taken off the card.
    for (const n of kids(article, "details.dua-narration")) n.remove();
    return dressCard(article, [
      { key: "meaning", label: t("Meaning"), nodes: kids(article, ".hadeethenc-explanation"), openFirst: true, empty: t("No meaning for this dua in the app yet.") },
      { key: "source", label: t("Source"), nodes: kids(article, ".openiti-standard-number, .dua-also") },
      { key: "check", label: t("✓ Check"), nodes: kids(article, ".dua-check-row") },
      ...sheetSections(sheetOf),
    ], bar);
  }
  /** The top bar and the one Menu, for every kind of Dua card. Returns the Keep group (a card with nothing to keep removes it). */
  function dressCard(article, sections, bar = null) {
    // Build 2 (the Owner, 7 Nov, demo v1.06): a top bar (Play, ‹ n of N ›, Menu, pop-up) and ONE Menu that holds the
    // selections, Study, Share and Keep (My Notes, Bookmark). Progress stays on the card.
    const top = el("div", "dua-topbar");
    top.dataset.duaTopbar = "";
    const play = el("button", "dua-tile dua-tile-play", "▶");
    play.type = "button"; play.disabled = true; play.dataset.duaPlay = "";
    play.setAttribute("aria-label", t("Play"));
    play.title = t("Audio is coming soon");
    top.appendChild(play);
    const steps = bar?.querySelector(".dua-card-steps");
    const mid = el("div", "dua-topbar-mid");
    if (steps) mid.appendChild(steps); // the very ‹ › and "n of N" the card always had, moved up here
    top.appendChild(mid);
    const panel = el("div", "dua-menu-panel");
    panel.id = `duaMenuPanel${Math.random().toString(36).slice(2, 7)}`;
    panel.hidden = true;
    const menuBtn = el("button", "dua-tile dua-tile-menu", "☰"); // the Owner, 7 Nov: three lines, no word, to save the bar
    menuBtn.type = "button"; menuBtn.dataset.duaMenuToggle = "";
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-controls", panel.id);
    menuBtn.setAttribute("aria-label", t("Dua menu"));
    const setMenu = (open) => {
      panel.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.textContent = open ? "✕" : "☰";
    };
    menuBtn.addEventListener("click", () => setMenu(panel.hidden));
    const popBtn = el("button", "dua-tile dua-tile-pop", "⤢");
    popBtn.type = "button"; popBtn.dataset.duaPopout = "";
    popBtn.setAttribute("aria-pressed", "false");
    popBtn.setAttribute("aria-label", t("Open as a pop-up"));
    let win = null; // the floating window, on a computer (dua-card-window.js); on a phone the card keeps its sheet
    const isPopped = () => !!win || article.classList.contains("dua-card-popped");
    const setPop = (on) => {
      if (on && !isPopped()) {
        if (canFloatDuaCard()) win = openDuaWindow(article, { title: article.querySelector(".hadith-card-head")?.textContent?.trim() || t("Dua Card"), onClose: () => { setPop(false); popBtn.focus(); } });
        else { article.classList.add("dua-card-popped"); document.body.classList.add("dua-has-popped"); }
      } else if (!on) {
        win?.close(); win = null;
        article.classList.remove("dua-card-popped");
        document.body.classList.remove("dua-has-popped");
      }
      popBtn.setAttribute("aria-pressed", String(on));
      popBtn.textContent = on ? "✕" : "⤢";
      popBtn.setAttribute("aria-label", on ? t("Close pop-up") : t("Open as a pop-up"));
    };
    popBtn.addEventListener("click", () => setPop(!isPopped()));
    article._duaPop = () => setPop(true);
    article.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape" || ev.defaultPrevented) return;
      if (isPopped()) { setPop(false); popBtn.focus(); }
      else if (!panel.hidden) { setMenu(false); menuBtn.focus(); }
    });
    top.append(menuBtn, popBtn);
    article.insertBefore(top, article.firstChild);
    article.insertBefore(panel, top.nextSibling);

    const menu = cardMenu(article, sections, null, panel);
    // Study and Share are two labelled groups; Keep (My Notes, Bookmark) arrives with the progress rows.
    const group = (key, label, keys) => {
      const g = el("div", "dua-menu-group");
      g.dataset.duaMenuGroup = key;
      g.appendChild(el("p", "dua-menu-label", label));
      const nav = el("nav", "dua-card-menu");
      nav.setAttribute("aria-label", label);
      for (const k of keys) { const b = menu.querySelector(`[data-dua-menu="${k}"]`); if (b) nav.appendChild(b); }
      g.appendChild(nav);
      return g;
    };
    const keys = sections.map((x) => x.key);
    menu.replaceWith(group("study", t("Study"), keys.filter((k) => k !== "poster" && k !== "share")), group("share", t("Share"), ["poster", "share"]));
    // Audio (the Owner chose B, 7 Nov): everything about listening lives in the Menu; the bar keeps Play only. Not working
    // until D16/D17, so the tiles are shown dimmed and say so.
    const listen = el("div", "dua-menu-group");
    listen.dataset.duaMenuGroup = "listen";
    listen.appendChild(el("p", "dua-menu-label", t("Listen")));
    const lnav = el("nav", "dua-card-menu");
    lnav.setAttribute("aria-label", t("Listen"));
    for (const [k, label] of [["reciter", t("Reciter")], ["speed", `${t("Speed")} 1×`], ["repeat", t("Repeat")], ["autoplay", t("Autoplay next")]]) {
      const b = el("button", "dua-ref dua-menu-btn", label);
      b.type = "button"; b.disabled = true; b.dataset.duaListen = k;
      lnav.appendChild(b);
    }
    listen.appendChild(lnav);
    listen.appendChild(el("p", "hadith-note", t("Audio is coming soon")));
    panel.insertBefore(listen, panel.querySelector("[data-dua-menu-group=study]"));
    const keep = el("div", "dua-menu-group dua-keep-slot");
    keep.dataset.duaMenuGroup = "keep";
    keep.hidden = true;
    keep.appendChild(el("p", "dua-menu-label", t("Keep")));
    // The Owner, 7 Nov (annotated screenshot): Share and Keep move up, straight under the selections: Share, Keep, Listen, Study.
    const shareGroup = panel.querySelector("[data-dua-menu-group=share]");
    if (shareGroup) panel.insertBefore(shareGroup, listen);
    panel.insertBefore(keep, listen);
    // 25 (the Owner, 13 Nov, demo v1.10 layout B): five tabs in one row, only the chosen tab's buttons show.
    // A tab may have a SHORTER word than its button elsewhere (Bangla "শেয়ার করুন" does not fit a fifth of a phone): "<word> (tab)".
    const tabWord = (base) => { const s = t(`${base} (tab)`); return s.endsWith("(tab)") ? t(base) : s; };
    installMenuTabs(panel, (k) => (k === "tabs" ? t("Dua menu") : tabWord(({ show: "Show", share: "Share", keep: "Keep", listen: "Listen", study: "Study" })[k])));
    return keep;
  }

  /**
   * The Keep tab's group and title editor for ONE dua (`key`: its number as text, or quran-<surah>-<ayah>), read on the first press of the
   * card's Menu, never when the card opens. Hisn al-Muslim cards never get it: the Owner (14 Nov) keeps Hisn as resources only.
   */
  function attachKeepEditor(article, keep, key) {
    const editHost = el("div", "dua-keep-edit-host");
    keep.appendChild(editHost);
    article.addEventListener("click", function onceEdit(ev) {
      if (!ev.target.closest?.("[data-dua-menu-toggle]")) return;
      article.removeEventListener("click", onceEdit);
      getCg().then(async (c) => {
        await c.ensure({ wait: true });
        if (!c.state.session) return;
        applyCustom(c);
        c.keepEditor(editHost, key, {
          current: CUSTOM_ID.test(where.g) ? where.g : null,
          onSaved: () => applyCustom(c),
          onRemoved: () => { applyCustom(c); backToList(); },
        });
        keep.hidden = false;
      }).catch(() => { /* the card works without the editor */ });
    });
  }

  /** A Dua from the Hadith books: the same card as Hadith Study's Dua tab (progress, notes, bookmark, checks). */
  function mountHadithDuaCard(host, n, bar = null) {
    host.appendChild(el("p", "hadith-note", t("Loading…")));
    const page = data.duaRow.get(n)?.[1];
    if (!page) { host.textContent = ""; host.appendChild(el("p", "hadith-note", t("Dua {n} was not found.", { n: num(n) }))); return; }
    const state = { view: "dua", dua: { mode: "duas", page }, oi: null };
    // A narration's reference opens that book in Hadith Collections, with ← Back to this very card.
    const cardRender = () => {
      if (state.view === "books" && state.oi?.bookUri) {
        location.href = `./hadith-collections.html?openiti=${encodeURIComponent(state.oi.bookUri)}&passage=${state.oi.focusPassage}&back=1`;
        return;
      }
      render();
    };
    Promise.all([loadDuaCardsSummary(), loadDuaCardsPage(page), loadDuaWordLinks(page).catch(() => null), loadDuaVowels(page).catch(() => null),
      loadDuaWordGrammar(page).catch(() => null), loadDuaCheckEnv(state)]).then(([summary, cards, links, vowels, grammar, checkEnv]) => {
      const c = cards.find((x) => x.dua === n);
      host.textContent = "";
      if (!c) { host.appendChild(el("p", "hadith-note", t("Dua {n} was not found.", { n: num(n) }))); return; }
      const rows = [];
      const article = duaCard(c, summary, state, cardRender, rows, links, page, vowels, grammar, checkEnv);
      const hadithTr = { en: null, bn: null, ready: null };
      const keep = layoutHadithCard(article, () => hadithSheet(article, c, links, n, hadithTr), bar);
      // 10 A (the Owner, 8 Nov): the poster and sharing carry HadeethEnc's translation of the hadith, labelled as such. It is
      // read on the first press of the Menu, never when the card opens.
      article.addEventListener("click", function once(ev) {
        if (!ev.target.closest?.("[data-dua-menu-toggle]")) return;
        article.removeEventListener("click", once);
        hadithTr.ready = loadHadithTranslations(c, hadithTr);
      });
      // The Owner (14 Nov): put this Dua in the madrasah's groups and your own, take it out of a list, and (admin) edit its title.
      // It lives in the Menu's Keep tab and is read on the first press of the Menu (never when the card opens).
      attachKeepEditor(article, keep, String(n));
      host.appendChild(article);
      popIfCarried(article);
      // My Notes and Bookmark are written into the progress block as it fills: they move into the Menu's Keep group.
      Promise.resolve(fillDuaProgress(rows)).then(() => {
        const row = article.querySelector(".dua-progress .dua-note-bookmark");
        if (row) { keep.appendChild(row); keep.hidden = false; }
      });
    }).catch((err) => duaLoadFailed(host, render, err));
  }

  /**
   * D07 / D14: what a Hadith-book Dua card holds, read when the poster or share opens (so the vowels switch is
   * respected). Word meanings come from the same Qur'an word links the card's word panel uses, only when those links
   * were made from these very words (their fingerprint).
   */
  function hadithSheet(article, c, wordLinks, n, hadithTr = { en: null, bn: null, ready: null }) {
    const spans = [...article.querySelectorAll(".dua-words [data-dua-word]")];
    const picked = duaWords(c.text);
    const links = wordLinks?.duas?.[c.dua];
    const ok = !!picked && !!links && links.f === duaWordsFingerprint(picked.words);
    const words = spans.length ? spans.map((s, i) => {
      const e = ok && (links.w[i] ?? -1) >= 0 ? wordLinks.entries[links.w[i]] : null;
      return [s.textContent, e?.[4] ?? "", e?.[5] ?? ""];
    }) : null;
    return {
      ...titled(titleOf(data, { kind: "dua", n })),
      ar: spans.length ? spans.map((s) => s.textContent).join(" ") : c.text,
      words, ready: hadithTr.ready, en: hadithTr.en, bn: hadithTr.bn, trNote: hadithTr.en || hadithTr.bn ? t("translation of the hadith") : null, line: t("Dua {n}", { n: num(n) }),
      narration: picked ? { text: duaNarration(c.text), start: picked.start, end: picked.end } : { text: c.text, start: 0, end: 0 },
      ref: article.querySelector(".openiti-standard-number")?.textContent || t("Dua {n}", { n: num(n) }),
    };
  }

  /** 10 A: HadeethEnc's translation of the hadith in each language it really has (never another language's text). */
  function loadHadithTranslations(c, into) {
    const ids = (c.hadeethenc || []).map(String);
    if (!ids.length) return Promise.resolve();
    return import("./hadeethenc-corpus.js").then(({ loadHadithRecords }) => Promise.all(["en", "bn"].map((L) =>
      loadHadithRecords(ids, L).then((recs) => {
        const parts = ids.map((id) => recs.get(id)).filter((r) => r && r.lang === L && r.record?.hadeeth).map((r) => r.record.hadeeth);
        into[L] = parts.length ? parts.join("\n\n") : null;
      }).catch(() => {}))));
  }

  function arabicBlock(text) {
    const p = el("p", "dua-words dua-study-ar", text);
    p.lang = "ar"; p.dir = "rtl";
    p.style.fontFamily = quranFontStack();
    return p;
  }
  /** A Hisn al-Muslim dhikr: its chapter, its words, how many times, al-Qaḥṭānī's reference, and its Dua card if tied. */
  const L2 = () => (getAppLang() === "bn" ? "bn" : "en");
  function hisnCard(e, bar = null) {
    const card = el("article", "hadith-card dua-card dua-hisn-card");
    card.dataset.duaHisn = e.h;
    card.appendChild(el("p", "hadith-card-head", t("Hisn al-Muslim {ref}", { ref: num(e.h) })));
    const h = el("h3", "dua-card-heading", e.chapter); h.lang = "ar"; h.dir = "rtl";
    card.appendChild(h);
    card.appendChild(arabicBlock(e.ar));
    if (e.count > 1) card.appendChild(el("p", "dua-hisn-count", t("Say it {n} times", { n: num(e.count) })));
    if (e.ref) {
      const r = el("p", "openiti-standard-number dua-hisn-ref");
      r.appendChild(document.createTextNode(`${t("Reference")}: `));
      const a = el("span", null, e.ref); a.lang = "ar"; a.dir = "rtl";
      r.appendChild(a);
      card.appendChild(r);
    }
    if (e.card) {
      const box = el("div", "dua-also");
      const head = el("p", "dua-also-head", t("The same dua in the Hadith books"));
      head.appendChild(el("span", "dua-proposed", t("matched by the computer, to be checked")));
      box.appendChild(head);
      const b = el("button", "dua-ref", t("Open Dua {n} ›", { n: num(e.card) }));
      b.type = "button";
      b.dataset.duaTie = String(e.card);
      b.addEventListener("click", () => { where.tie = e.card; render(); root.scrollIntoView({ block: "start" }); });
      box.appendChild(b);
      card.appendChild(box);
    }
    card.appendChild(el("p", "dua-words-note", t("Source: Hisn al-Muslim, typed by Abdellah Sellam (MIT licence).")));
    // 10 B (the Owner, 8 Nov): where HadeethEnc has nothing, a short DRAFT meaning, marked "draft, to be checked".
    const draft = { en: null, bn: null, ready: null };
    const meaning = el("div", "dua-hisn-meaning");
    meaning.appendChild(el("p", "hadith-note", t("No meaning of this dua is in the app yet.")));
    card.appendChild(meaning);
    card.addEventListener("click", function once(ev) {
      if (!ev.target.closest?.("[data-dua-menu-toggle]")) return;
      card.removeEventListener("click", once);
      draft.ready = loadDraftMeanings().then((all) => {
        const m = all[e.h];
        if (!m) return;
        draft.en = m.en || null; draft.bn = m.bn || null;
        meaning.textContent = "";
        const text = el("p", "dua-quran-meaning", m[L2()] || m.en || m.bn);
        text.lang = m[L2()] ? L2() : (m.en ? "en" : "bn");
        meaning.appendChild(text);
        meaning.appendChild(el("p", "dua-proposed", t("draft, to be checked")));
      }).catch(() => {});
    });
    card.appendChild(quickTaskButton(() => ({ kind: "dua", key: `dua_h_${String(e.h).replace(/\W+/g, "_")}`, title: `${t("Hisn al-Muslim {ref}", { ref: num(e.h) })}`, ar: e.ar, en: draft.en ?? "", bn: draft.bn ?? "" }), "hadeethenc-study-btn dua-quick-add"));
    dressCard(card, [
      { key: "meaning", label: t("Meaning"), nodes: [meaning] },
      { key: "source", label: t("Source"), nodes: kids(card, ".dua-hisn-ref, .dua-also, .dua-words-note") },
      ...sheetSections(() => ({ ...titled(titleOf(data, e)), ar: e.ar, words: null, ready: draft.ready, en: draft.en, bn: draft.bn, trNote: draft.en || draft.bn ? t("draft, to be checked") : null, line: t("Hisn al-Muslim {ref}", { ref: num(e.h) }),
        ref: `${t("Hisn al-Muslim {ref}", { ref: num(e.h) })}${e.ref ? ` · ${e.ref}` : ""}` })),
    ], bar).remove();
    return card;
  }
  /** A Qur'anic dua of a Prophet: who, the āyah, its meaning, and the āyah in Quran Study with ← Back. */
  function quranCard(e, bar = null) {
    const L = getAppLang() === "bn" ? "bn" : "en";
    const card = el("article", "hadith-card dua-card dua-quran-card");
    card.dataset.duaQuran = e.ref;
    card.appendChild(el("p", "hadith-card-head", `${e.who[L]} · ${t("Qur'an {ref}", { ref: num(e.ref) })}`));
    card.appendChild(arabicBlock(e.ar));
    card.appendChild(el("p", "dua-quran-meaning", e[L]));
    const a = el("a", "dua-ref dua-quran-open", t("Open in Quran Study ↗"));
    a.href = `./quranrevival.html?goto=${e.ref}&back=1`;
    card.appendChild(a);
    // Stumble to Unlock (QR Lead, 5 Dec 2026): "Study this āyah's grammar" only while the module is public AND this single āyah has a LIVE lesson.
    // The way back is free: this page keeps its own address on the open card (where.open), so the lesson's ← Back (history.back) reopens it.
    const sm = isStumblePublic() ? /^(\d+):(\d+)$/.exec(String(e.ref)) : null;
    if (sm && hasStumbleLesson(+sm[1], +sm[2])) {
      const sa = el("a", "dua-ref dua-quran-stumble", `${t("Study this āyah's grammar")} →`);
      sa.href = stumbleLessonHref(+sm[1], +sm[2]);
      card.appendChild(sa);
    }
    const one = /^(\d+):(\d+)$/.exec(String(e.ref)); // J200: only a single āyah has a recording to repeat
    card.appendChild(quickTaskButton(() => ({ kind: "dua", key: `dua_q_${String(e.ref).replace(/\D+/g, "_")}`, title: `${e.who[L]} · ${t("Qur'an {ref}", { ref: num(e.ref) })}`, ar: e.ar, en: e.en, bn: e.bn, ...(one ? { surah: Number(one[1]), ayah: Number(one[2]) } : {}) }), "hadeethenc-study-btn dua-quick-add"));
    const quranKeep = dressCard(card, [
      { key: "meaning", label: t("Meaning"), nodes: kids(card, ".dua-quran-meaning") },
      { key: "source", label: t("Source"), nodes: kids(card, ".dua-quran-open, .dua-quran-stumble") },
      ...sheetSections(() => ({ ...titled(titleOf(data, e)), ar: e.ar, words: e.words ?? null, en: e.en, bn: e.bn, line: e.who[L], quran: e.ref,
        ref: `${t("Qur'an {ref}", { ref: num(e.ref) })} · ${e.surah?.en ?? ""}` })),
    ], bar);
    // The Owner (14 Nov): Qur'anic duas belong in the Dua groups. The Keep slot stays (empty and hidden until the editor fills it).
    const qKey = quranKeyOf(e.ref);
    if (qKey) attachKeepEditor(card, quranKeep, qKey); else quranKeep.remove();
    wireQuranPlay(card, e.ref);
    return card;
  }
  /**
   * 7 C (the Owner, 8 Nov): a Qur'anic dua plays the recitation Quran Study already plays (its default reciter, one āyah),
   * so the ▶ in the bar works on these cards; the other duas stay dimmed until the madrasah has its own recordings (7 A/B).
   * The player is loaded on the first press, never at startup (the load-speed contract).
   */
  let quranPlayer = null; // stopped whenever the card changes, so a recitation never plays under another dua
  function wireQuranPlay(card, ref) {
    const play = card.querySelector("[data-dua-play]");
    const m = /^(\d+):(\d+)$/.exec(String(ref || ""));
    if (!play || !m) return;
    const [s, a] = [Number(m[1]), Number(m[2])];
    play.disabled = false;
    play.title = t("Play");
    let player = null;
    const say = (msg) => {
      let m = card.querySelector(".dua-play-msg");
      if (!m) { m = el("p", "hadeethenc-study-reason dua-play-msg"); m.setAttribute("role", "status"); card.querySelector("[data-dua-topbar]")?.after(m); }
      m.textContent = msg;
    };
    const sync = () => { const on = !!player?.isPlaying(); play.textContent = on ? "⏸" : "▶"; play.setAttribute("aria-label", on ? t("Pause") : t("Play")); play.dataset.duaPlaying = on ? "1" : "0"; };
    play.addEventListener("click", async () => {
      try {
        player = player || (quranPlayer = await import("./audio-player.js"));
        if (player.isPlaying()) { player.pause(); sync(); return; }
        if (player.isPaused()) { player.resume(); sync(); return; }
        player.unlockAudio();
        player.setPlaybackStateHandler(sync);
        player.setPlaybackErrorHandler(() => { say(t("The recitation could not be played. Check your internet connection and try again.")); sync(); });
        player.playAyah(s, a, "ar");
        card.querySelector(".dua-play-msg")?.remove();
        sync();
      } catch (err) {
        play.title = t("Audio could not be played");
        say(t("The recitation could not be played. Check your internet connection and try again."));
        console.error(err);
      }
    });
  }

  render();
  // The computer's block 1 (dua-pc-blocks.js) lists the same groups and opens them through these.
  return { render, where, go, openBooks, data: () => data };
}
