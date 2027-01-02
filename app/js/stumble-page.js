// Stumble to Unlock -- the page controller (app/stumble.html). Draws the pure model (stumble-model.js) over the Qur'an data files.
// The Qur'an text, transliteration and translation come from getSurah() (the Qur'an files); the module's own data (data/stumble/) holds grammar only.
// The unlocks are kept in this browser (localStorage, always inside try/catch) and, for a signed-in student, in their account (stumble-account.js,
// loaded after the first paint). Drafts show only behind the Owner-review switch.
// The data loads when this page opens: nothing here is on the startup path of any other page.
import { t, num, surahName } from "./i18n.js";
import { getAppLang } from "./prefs.js";
import { getSurah, getSurahIndex } from "./quran-data.js";
import * as M from "./stumble-model.js";
import * as Lm from "./stumble-lists.js";
import { listsViewHtml } from "./stumble-lists-view.js";
import { FORM_NAMES } from "./word-grammar-tables.js";

const STATE_KEY = "stumble.state.v1";
const OWNER_KEY = "stumble.owner.v1"; // whose account the device copy belongs to (a shared device must not pass one student's unlocks to the next)
const REVIEW_KEY = "stumble.review.v1";
const LISTS_KEY = "stumble.lists.v1";
const CONTEXT_KEY = "qr.sessionContext"; // written by sign-in on the other pages: { roles, viewAsRole, ... }
const SURAH = 1;
const DATA_BASE = new URL("../../data/stumble/", import.meta.url).href;

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pc = (id) => `var(--p${id})`;
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* this visit only */ } };

export async function initStumblePage(root) {
  root.innerHTML = `<p class="hint">${esc(t("Loading…"))}</p>`;
  let surahData, registry, quran, listsData;
  try {
    [surahData, registry, quran, listsData] = await Promise.all([
      fetch(`${DATA_BASE}surah-${String(SURAH).padStart(3, "0")}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      fetch(`${DATA_BASE}term-registry.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      getSurah(SURAH),
      fetch(`${DATA_BASE}pillar-lists.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    ]);
  } catch (err) {
    root.innerHTML = `<p class="note" role="alert">${esc(t("This lesson could not be loaded. Check your connection and try again."))}</p>`;
    return;
  }
  let mayReview = false;
  try { mayReview = M.canReviewDrafts(JSON.parse(read(CONTEXT_KEY) ?? "null")); } catch { mayReview = false; }
  // Only an owner or prime may see drafts; a saved "1" never reaches anyone else.
  const S = { review: mayReview && read(REVIEW_KEY) === "1", state: M.createState(), ayahN: 2, word: null, prompt: 0, recall: null, tab: "lesson", listPrefs: Lm.createPrefs(), openEntry: null, quiz: null, back: null, scrollTo: null, other: null };
  // J147 B (the Owner's tick, 19 Dec 2026: "Every sūrah and āyah"): S.other = { surah, ayah } is an āyah chosen in the pull-downs that has no lesson;
  // it shows the āyah with "No lesson for this āyah yet." The lessons (S.ayahN) are untouched, and nothing about it is saved.
  let surahIdx = null; const otherSurahs = new Map([[SURAH, quran]]);
  // J154 (the Architect, from Codex on #2046): a sūrah that failed to load is NOT cached as empty; it is remembered here only so the page shows
  // "Couldn't load" with a Try again button instead of fetching in a loop, and Try again (or choosing it again) clears it and fetches afresh.
  const failedSurahs = new Set();
  try { const raw = read(LISTS_KEY); if (raw) S.listPrefs = Lm.restorePrefs(JSON.parse(raw)); } catch { /* a bad save is ignored */ }
  // Arriving from another page (the Word Card, the Grammar approach card, ...): ?list=<pillar>[&form=<n>|&term=<id>]&back=1 opens that list, and
  // back=1 draws a way back to the page the reader came from (the way-back law).
  try {
    const qs = new URLSearchParams(location.search), lp = +qs.get("list");
    if (lp >= 1 && lp <= 9) {
      S.tab = "lists"; S.scrollTo = `pl-${lp}`;
      S.listPrefs.off[lp] = false; delete S.listPrefs.off[lp];
      if (qs.get("form")) S.openEntry = `form:${+qs.get("form")}`;
      if (/^[A-Za-z0-9:_.-]{1,60}$/.test(qs.get("entry") ?? "")) S.openEntry = qs.get("entry"); // coming back from an entry's Word Card / Grammar approach link
    }
    // ?surah=1&ayah=<n>&back=1 (the Ayah Card): open that āyah's lesson.
    const an = +qs.get("ayah");
    if (+qs.get("surah") === SURAH && an >= 1 && !(lp >= 1 && lp <= 9)) S.ayahN = an;
    const sn = +qs.get("surah");
    if (sn > 1 && sn <= 114 && an >= 1 && !(lp >= 1 && lp <= 9)) S.other = { surah: sn, ayah: an };
    if (qs.get("back") === "1" && qs.get("inWindow") !== "1") S.back = { kind: "page" }; // with or without a list or an āyah (the Grammar approach's walk opens the lessons): a way back to the page the reader came from
  } catch { /* a bad query is ignored */ }
  const saveLists = () => write(LISTS_KEY, JSON.stringify(S.listPrefs));
  const listsNow = () => Lm.visibleLists(listsData, { includeDraft: S.review });
  // The device copy holds the saved form (with what "Start again" forgot), one per account once this device has seen a sign-in.
  const stateKey = (owner) => (owner ? `${STATE_KEY}:${owner}` : STATE_KEY);
  const readSaved = (owner) => { try { return M.restoreSaved(JSON.parse(read(stateKey(owner)) ?? "null")); } catch { return M.restoreSaved(null); } };
  let deviceOwner = read(OWNER_KEY) || null;
  let saved = readSaved(deviceOwner);
  S.state = M.liveState(saved);
  let account = null, syncing = null, syncAgain = false;
  S.where = "device"; // "device" | "account" | "waiting" (signed in, the account copy not reached yet)
  const keep = () => { saved = M.mergeSaved(M.restoreSaved(S.state), saved); write(stateKey(deviceOwner), JSON.stringify(saved)); };
  // `S.state` was just changed by the reader: it is the newest word on every entry it holds (each change is stamped with the time).
  const save = () => { keep(); sync(); };
  async function sync() {
    if (!account) return;
    if (syncing) { syncAgain = true; return; }
    if (navigator.onLine === false) { S.where = "waiting"; paintWhere(); return; }
    syncing = (async () => {
      do {
        syncAgain = false;
        const { ok, merged } = await account.mod.syncStumble(account.who, saved);
        if (!ok) { S.where = "waiting"; paintWhere(); return; }
        const before = JSON.stringify(M.liveState(saved));
        saved = M.mergeSaved(saved, merged); write(stateKey(deviceOwner), JSON.stringify(saved));
        S.state = M.liveState(saved); S.where = "account";
        if (JSON.stringify(S.state) !== before) render(); else paintWhere();
      } while (syncAgain);
    })().catch(() => { S.where = "waiting"; paintWhere(); }).finally(() => { syncing = null; });
    await syncing;
  }
  async function connectAccount() {
    try {
      const mod = await import("./stumble-account.js");
      const who = await mod.whoAmI();
      if (!who) {
        // Signed out: what is done now belongs to nobody yet, so it must not go into the last student's copy.
        if (deviceOwner) { deviceOwner = null; write(OWNER_KEY, ""); saved = readSaved(null); S.state = M.liveState(saved); S.recall = null; render(); }
        return;
      }
      if (deviceOwner !== who.key) {
        // The first account on a device takes what was studied here before; another student's copy is never carried across.
        const carried = deviceOwner ? null : saved;
        saved = M.mergeSaved(readSaved(who.key), carried);
        deviceOwner = who.key; write(OWNER_KEY, who.key); write(stateKey(who.key), JSON.stringify(saved));
        if (carried) write(STATE_KEY, "null");
        S.state = M.liveState(saved); S.recall = null; render();
      }
      account = { mod, who }; S.where = "waiting";
      window.addEventListener("online", sync);
      await sync();
    } catch { /* offline or not signed in: the device copy is what there is */ }
  }
  const whereText = () => (S.where === "account" ? t("Your progress is saved in your account, and in this browser for when you are offline.")
    : S.where === "waiting" ? t("Your progress is kept in this browser. It will be saved to your account when you are connected.")
      : t("Your progress is kept in this browser only. Nothing is sent anywhere."));
  function paintWhere() { const el = root.querySelector("[data-where]"); if (el) el.textContent = whereText(); }
  const stamped = () => (S.state = M.stamp(S.state)); // before every change, so "the later wins" holds
  const lesson = () => M.visibleLesson(surahData, registry, { includeDraft: S.review });
  const quranWord = (ayah, pos) => quran.ayahs.find((a) => a.ayah === ayah)?.words.find((w) => w.position === pos);

  const studyBtn = (term) => { const l = Lm.listForTerm(listsNow(), term.id, term.pillar); return l ? `<button class="btn small" data-study-list="${l.pillar}" data-study-term="${esc(term.id)}">${esc(t("Study this list"))} →</button>` : ""; };
  const termCard = (term) => `<div class="term" style="--pc:${pc(term.pillar)}"><div class="head"><span class="name">${esc(term.term)}</span><span class="tag ${term.lens === "Sarf" ? "sarf" : "nahw"}">${esc(t(term.lens))}</span><span class="pill">${num(term.pillar)} · ${esc(t(M.PILLARS[term.pillar - 1].en))}</span>${term.suggested ? `<span class="tag sug">${esc(t("suggested by Claude"))}</span>` : ""}${term.status === "draft" ? `<span class="tag sug">${esc(t("draft"))}</span>` : ""}</div><p class="rule">${esc(term.rule)}</p>${studyBtn(term)}</div>`;

  function radarSvg(progress) {
    const cx = 150, cy = 150, R = 92, n = 9, pt = (i, r) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    const vals = M.radarValues(progress);
    const rings = [0.33, 0.66, 1].map((f) => `<polygon points="${M.PILLARS.map((_, i) => pt(i, R * f).join(",")).join(" ")}" fill="none" stroke="var(--line)"/>`).join("");
    const spokes = M.PILLARS.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/>`; }).join("");
    const poly = M.PILLARS.map((_, i) => pt(i, R * Math.max(vals[i], 0.04)).join(",")).join(" ");
    const dots = M.PILLARS.map((p, i) => { const [x, y] = pt(i, R * Math.max(vals[i], 0.04)); return `<circle cx="${x}" cy="${y}" r="${vals[i] > 0 ? 5 : 3}" fill="${pc(p.id)}"/>`; }).join("");
    const labels = M.PILLARS.map((p, i) => { const [x, y] = pt(i, R + 22); return `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="13" font-weight="700" style="fill:${pc(p.id)}">${num(p.id)}</text>`; }).join("");
    const aria = `${t("Active Radar")}: ${M.PILLARS.map((p) => `${num(p.id)} ${t(p.en)} ${num(progress[p.id].unlocked)}/${num(progress[p.id].total)}`).join(", ")}`;
    return `<svg viewBox="0 0 300 300" width="100%" style="max-width:340px" role="img" aria-label="${esc(aria)}">${rings}${spokes}<polygon points="${poly}" fill="color-mix(in srgb, var(--accent) 22%, transparent)" stroke="var(--accent)" stroke-width="2"/>${dots}${labels}</svg>`;
  }

  function stumbleHtml(L, ayah) {
    if (S.word == null) return `<p class="hint">${esc(t("Tap a word to look closer. A dot means there is something to discover."))}</p>`;
    const w = ayah.words.find((x) => x.position === S.word);
    if (!w || !w.prompts.length) return `<p class="hint">${esc(t("Nothing to discover in this word yet."))}</p>`;
    const idx = Math.min(S.prompt, w.prompts.length - 1);
    const P = w.prompts[idx], st = S.state.prompts[P.id], qw = quranWord(ayah.ayah, w.position);
    const first = P.termObjs[0];
    const tabs = w.prompts.length > 1 ? `<div class="bar">${w.prompts.map((p, i) => `<button class="btn" data-prompt="${i}" aria-pressed="${i === idx}">${esc(t("Clue {n}", { n: num(i + 1) }))}${S.state.prompts[p.id] ? " ✓" : ""}</button>`).join("")}</div>` : "";
    const segs = M.markSpans(qw?.arabic ?? "", P.spans).map((s) => (s.marked ? `<mark>${esc(s.text)}</mark>` : esc(s.text))).join("");
    let body;
    if (!st) {
      const mode = M.promptMode(S.state, P);
      const choices = S.tryFirst === false ? [] : M.choicesFor(P, L, ayah.ayah * 7 + w.position * 3 + idx);
      body = (mode === "recognition" ? `<p class="note"><b>${esc(t("Recognition check: you have met these terms. Name what is behind this clue."))}</b></p>` : "")
        + `<p class="q">${esc(P.question)}</p>`
        + (choices.length ? `<p class="hint">${esc(t("Which term is behind this clue?"))}</p><div class="opts">${choices.map((id) => `<button class="opt" data-guess="${esc(id)}">${esc(L.byId.get(id).term)}</button>`).join("")}</div>` : "")
        + `<div><button class="btn ${choices.length ? "" : "primary"}" data-show>${esc(choices.length ? t("I am not sure, show me") : t("Show me"))}</button></div>`;
    } else {
      const fb = st.guess == null ? "" : `<p class="feedback" style="color:${st.right ? "var(--ok)" : "var(--warn)"}">${esc(st.right ? t("Yes, that is it.") : t("Not that one, and that is exactly how it sticks."))}</p>`;
      body = `<p class="q">${esc(P.question)}</p>${fb}<div class="terms">${P.termObjs.map(termCard).join("")}</div>`
        + (idx < w.prompts.length - 1 ? `<div><button class="btn primary" data-next>${esc(t("Next clue"))} →</button></div>` : "");
    }
    return `${tabs}<div><div class="clueword" style="--hl:${pc(first.pillar)}" lang="ar">${segs}</div><div class="cluenote">${esc(t("The visual clue"))}: ${esc(P.clue)}</div></div>${body}`;
  }

  function recallHtml() {
    if (!S.recall) return "";
    const term = lesson().byId.get(S.recall.id);
    if (!term) return "";
    if (S.recall.result) return `<div class="recall"><b>${esc(term.term)}</b><p class="rule">${esc(term.rule)}</p><p class="feedback" style="color:${S.recall.result === "ok" ? "var(--ok)" : "var(--warn)"}">${esc(S.recall.result === "ok" ? t("Recognised. It stays solid on your radar.") : t("Not quite. Here is the rule; it will come back soon."))}</p><button class="btn" data-recall-close>${esc(t("OK"))}</button></div>`;
    return `<div class="recall"><p class="q">${esc(t("Which rule belongs to {term}?", { term: term.term }))}</p><div class="opts">${S.recall.opts.map((id, i) => `<button class="opt" data-rc="${i}">${esc(lesson().byId.get(id).rule)}</button>`).join("")}</div></div>`;
  }

  function render() {
    const L = lesson();
    if (!L.ayat.some((a) => a.ayah === S.ayahN)) S.ayahN = L.ayat[0]?.ayah ?? 2;
    const ayah = L.ayat.find((a) => a.ayah === S.ayahN);
    const progress = M.pillarProgress(S.state, L);
    const loop = M.loopProgress(S.state, ayah, L);
    const stepNames = [t("Spot & classify"), t("Decode the shape"), t("Check the ending"), t("Zoom out")];
    const steps = loop.map((s, i) => `<div class="step ${s.have ? "on" : ""}"><b>${num(s.step)}. ${esc(stepNames[i])}</b>${i < 3 ? M.LOOP_STEPS[i].pillars.map((p) => num(p)).join(" · ") : esc(ayah.sentenceType.en)}<div class="meter"><i style="width:${(s.have / s.of) * 100}%"></i></div></div>`).join("");
    const fading = M.fadingTerms(S.state).filter((id) => L.byId.has(id));
    const active = Object.entries(S.state.unlocked).filter(([id]) => L.byId.has(id));
    const wordsHtml = ayah.words.map((w) => {
      const qw = quranWord(ayah.ayah, w.position);
      const done = w.prompts.filter((p) => S.state.prompts[p.id]).length;
      const cls = done === 0 ? "" : done === w.prompts.length ? "done" : "partial";
      return `<button class="word ${S.word === w.position ? "sel" : ""} ${cls}" data-word="${w.position}" lang="ar" aria-label="${esc(qw?.transliteration ?? "")}">${esc(qw?.arabic ?? "")}${w.prompts.length ? `<span class="dot"></span>` : ""}</button>`;
    }).join("");
    const sel = S.word != null ? quranWord(ayah.ayah, S.word) : null;
    const qa = quran.ayahs.find((a) => a.ayah === ayah.ayah);
    const allDone = ayah.words.flatMap((w) => w.prompts).length > 0 && ayah.words.flatMap((w) => w.prompts).every((p) => S.state.prompts[p.id]);
    const otherSec = S.other ? otherHtml(L) : "";
    root.innerHTML = `
    <header><div><h1>${esc(t("Stumble to Unlock"))}</h1><p class="sub">${esc(t("Read the āyah first. Tap a word that makes you stumble; the grammar term unlocks only when you meet it."))}</p></div>
      <div class="tools"><button class="btn" id="tf" aria-pressed="${S.tryFirst !== false}" title="${esc(t("Guess before the answer is shown. A miss still unlocks the term."))}">🎯 ${esc(t("Try first"))}</button><button class="btn" id="rs">${esc(t("Start again"))}</button><a class="btn" id="howto" href="./knowledge.html#feature-stumble">${esc(t("How to use"))}</a></div></header>
    ${mayReview ? `<div class="review"><label><input type="checkbox" id="rv" ${S.review ? "checked" : ""}> <span>${esc(t("Owner review: also show the draft āyāt and terms"))}</span></label><p class="note">${esc(t("Drafts were written by Claude and stay hidden from ordinary readers until the Owner ticks them."))}</p></div>` : ""}
    ${M.allPillarsUnlocked(progress) ? `<div class="milestone">★ ${esc(t("All 9 pillars unlocked"))}</div>` : ""}
    ${tabsHtml()}
    ${S.tab === "lists" ? listsBodyHtml() : `<div class="main">
      ${otherSec || `<section class="card"><h2>${esc(t("The four-step loop"))}</h2><div class="loop">${steps}</div>
        <div class="bar">${L.ayat.map((a) => `<button class="btn" data-ayah="${a.ayah}" aria-pressed="${a.ayah === S.ayahN}">${esc(t("Āyah {surah}:{n}", { surah: num(SURAH), n: num(a.ayah) }))}${a.status !== "live" ? " ✎" : ""}</button>`).join("")}</div>
        ${ayah.status !== "live" ? `<p class="note draft">${esc(t("Draft: awaiting the Owner's review"))}</p>` : ""}
        <div class="ayah" dir="rtl" lang="ar">${wordsHtml}</div>
        ${sel ? `<p class="wordgloss">${esc(sel.transliteration)} · ${esc(sel.translation?.[getAppLang()] ?? sel.translation?.en ?? "")}</p>` : ""}
        <details class="peek"><summary>${esc(t("Peek at the meaning"))}</summary><div>${esc(qa?.translations?.[getAppLang()] ?? qa?.translations?.en ?? "")}</div></details>
        <div class="stumble">${stumbleHtml(L, ayah)}</div>
        ${allDone ? `<div class="stumble"><b>${esc(t("Zoom out: how the words lock together"))}</b><div class="term" style="--pc:var(--accent)"><span class="name">${esc(ayah.sentenceType.en)}</span><p class="rule">${esc(t("Now read the whole āyah once more and name its sentence type."))}</p></div></div>` : ""}
      </section>`}
      <div style="display:grid;gap:14px;min-width:0">
        <section class="card"><h2>${esc(t("Active Radar"))}</h2><div class="radarwrap">${radarSvg(progress)}</div></section>
        <section class="card"><h2>${esc(t("9-Pillar Mastery"))}</h2><div class="pillars">${M.PILLARS.map((p) => { const g = progress[p.id]; return `<div class="pillar ${g.total && g.unlocked >= g.total ? "full" : ""}" style="--pc:${pc(p.id)}"><div class="top"><b><span class="n">${num(p.id)}</span> ${esc(t(p.en))}</b><span class="note">${num(g.unlocked)}/${num(g.total)}</span></div><div class="ar">${esc(p.ar)} · ${esc(t(p.lens))}</div><div class="pbar"><i style="width:${g.total ? (g.unlocked / g.total) * 100 : 0}%"></i></div></div>`; }).join("")}</div></section>
        <section class="card"><h2>${esc(t("Terms on your radar"))}</h2>${active.length ? `<div class="radarlist">${active.map(([id, u]) => { const term = L.byId.get(id); return `<div class="ritem ${u.state === "fading" ? "fading" : ""}" style="--pc:${pc(term.pillar)}"><div><b>${esc(term.term)}</b><small>${num(term.pillar)} · ${esc(t(M.PILLARS[term.pillar - 1].en))} · ${esc(t(term.lens))}</small></div><span class="state ${u.state === "fading" ? "fade" : ""}">${esc(u.state === "taught" ? t("just learned") : u.state === "fading" ? t("fading") : t("recognised"))}</span></div>`; }).join("")}</div>` : `<p class="empty">${esc(t("Nothing unlocked yet. Start with the āyah above."))}</p>`}
          <div class="bar" style="margin-top:10px"><button class="btn" id="tm" ${active.length ? "" : "disabled"}>⏳ ${esc(t("Let some time pass"))}</button>${fading.length ? `<button class="btn primary" id="rc">${esc(t("Quick recall"))} (${num(fading.length)})</button>` : ""}</div>${recallHtml()}</section>
      </div>
    </div>`}
    <p class="note" data-where>${esc(whereText())}</p>`;
    if (S.scrollTo) { const el = document.getElementById(S.scrollTo); S.scrollTo = null; if (el) el.scrollIntoView({ block: "start" }); }
  }

  function tabsHtml() {
    const back = S.back ? `<button class="btn" data-back>← ${esc(S.back.kind === "lesson" ? t("Back to the lesson") : S.back.kind === "page" ? t("Back") : t("Back to the list"))}</button>` : "";
    return `<div class="bar tabs"><div class="tabset" role="tablist"><button class="btn" role="tab" data-tab="lesson" aria-pressed="${S.tab === "lesson"}" aria-selected="${S.tab === "lesson"}">${esc(t("Lessons"))}</button><button class="btn" role="tab" data-tab="lists" aria-pressed="${S.tab === "lists"}" aria-selected="${S.tab === "lists"}">${esc(t("Lists"))}</button>${back}</div>${pickHtml()}</div>`;
  }
  // J147 (the Owner, 19 Dec 2026): a Surah pull-down and an Āyah pull-down beside Lessons | Lists | ← Back, to choose the āyah to study.
  // J147 B (the Owner's tick, 19 Dec 2026): they list EVERY sūrah and āyah. An āyah with a lesson opens it; any other shows "No lesson for this āyah yet."
  // Al-Fātiḥah's āyāt the reader may not see (drafts, without the Owner-review switch) are listed like any other āyah with no lesson.
  function pickHtml() {
    const ayat = lesson().ayat, sNow = S.other?.surah ?? SURAH, aNow = S.other?.ayah ?? S.ayahN;
    const list = surahIdx ?? [{ surahNumber: SURAH, nameEnglish: quran.surahNameEnglish ?? "", ayahCount: quran.ayahCount ?? quran.ayahs.length }];
    const sOpt = list.map((x) => `<option value="${x.surahNumber}" ${x.surahNumber === sNow ? "selected" : ""}>${esc(`${num(x.surahNumber)} · ${surahName(x.surahNumber, x.nameEnglish ?? "")}`)}</option>`).join("");
    const count = list.find((x) => x.surahNumber === sNow)?.ayahCount ?? 0;
    const aOpt = Array.from({ length: count }, (_, i) => i + 1).map((n) => { const l = sNow === SURAH ? ayat.find((a) => a.ayah === n) : null; return `<option value="${n}" ${n === aNow ? "selected" : ""}>${esc(num(n))}${l && l.status !== "live" ? " ✎" : ""}</option>`; }).join("");
    return `<div class="pick"><select id="pickSurah" aria-label="${esc(t("Surah"))}" title="${esc(t("Surah"))}">${sOpt}</select><select id="pickAyah" aria-label="${esc(t("Ayah"))}" title="${esc(t("Ayah"))}">${aOpt}</select></div>`;
  }
  /** Choose sūrah:āyah from the pull-downs: its lesson when it has one the reader may see, else the āyah with "No lesson for this āyah yet." */
  function chooseAyah(surah, ayahN) {
    S.tab = "lesson"; S.word = null; S.prompt = 0;
    if (surah === SURAH && lesson().ayat.some((a) => a.ayah === ayahN)) { S.other = null; S.ayahN = ayahN; render(); return; }
    failedSurahs.delete(surah); // J154: choosing a sūrah again also tries it again
    S.other = { surah, ayah: ayahN }; render();
  }
  function otherHtml(L) {
    const { surah, ayah: an } = S.other, data = otherSurahs.get(surah);
    if (!data && failedSurahs.has(surah)) {
      return `<section class="card" id="noLesson"><p class="note" data-load-failed>${esc(t("Couldn't load this unit's text just now."))}</p><div class="bar"><button class="btn" data-retry-surah="${surah}">${esc(t("Try again"))}</button></div></section>`;
    }
    if (!data) {
      getSurah(surah).then((d) => { failedSurahs.delete(surah); otherSurahs.set(surah, d); render(); }).catch(() => { failedSurahs.add(surah); render(); });
      return `<section class="card" id="noLesson"><p class="hint">${esc(t("Loading…"))}</p></section>`;
    }
    const qa = data.ayahs.find((a) => a.ayah === an);
    const arabic = qa ? (qa.words?.length ? qa.words.map((w) => `<a class="word" data-leave data-other-word="${w.position}" lang="ar" href="./quranrevival.html?word=${surah}:${an}:${w.position}&back=1" aria-label="${esc(w.transliteration ?? "")}">${esc(w.arabic)}</a>`).join(" ") : esc(qa.uthmaniText ?? "")) : "";
    const tr = qa?.translations?.[getAppLang()] ?? qa?.translations?.en ?? "";
    // The Owner, 1 Jan 2027 ("Whatever Surah is chosen, it always shows Ayat of Fatiha"): the buttons are the CHOSEN sūrah's own āyāt (ten at a
    // time around the one on screen; the pull-down has them all). Only Al-Fātiḥah has lessons, so one button leads there.
    const all = data.ayahs.map((a) => a.ayah).filter((n) => n >= 1), at = Math.max(0, all.indexOf(an)), from = Math.max(0, Math.min(at - (at % 10), all.length - 1));
    const chips = surah === SURAH
      ? L.ayat.map((a) => `<button class="btn" data-ayah="${a.ayah}" aria-pressed="false">${esc(t("Āyah {surah}:{n}", { surah: num(SURAH), n: num(a.ayah) }))}${a.status !== "live" ? " ✎" : ""}</button>`).join("")
      : (from > 0 ? `<button class="btn" data-other-ayah="${all[from - 1]}" aria-label="${esc(t("Previous āyāt"))}">‹</button>` : "")
        + all.slice(from, from + 10).map((n) => `<button class="btn" data-other-ayah="${n}" aria-pressed="${n === an}">${esc(t("Āyah {surah}:{n}", { surah: num(surah), n: num(n) }))}</button>`).join("")
        + (from + 10 < all.length ? `<button class="btn" data-other-ayah="${all[from + 10]}" aria-label="${esc(t("Next āyāt"))}">›</button>` : "")
        + (L.ayat.length ? `<button class="btn primary" data-ayah="${L.ayat[0].ayah}">${esc(t("Open the lessons: {surah}", { surah: surahName(SURAH, quran.surahNameEnglish ?? "Al-Faatiha") }))}</button>` : "");
    return `<section class="card" id="noLesson"><h2>${esc(t("Āyah {surah}:{n}", { surah: num(surah), n: num(an) }))}</h2>
        <p class="note" data-no-lesson><b>${esc(t("No lesson for this āyah yet."))}</b></p>
        <div class="bar">${chips}</div>
        ${arabic ? `<div class="ayah" dir="rtl" lang="ar">${arabic}</div>${qa.words?.length ? `<p class="hint">${esc(t("Tap a word to see its meaning and grammar on the Word card."))}</p>` : ""}` : ""}
        ${tr ? `<details class="peek"><summary>${esc(t("Peek at the meaning"))}</summary><div>${esc(tr)}</div></details>` : ""}
      </section>`;
  }
  const pillarName = (id) => t(M.PILLARS[id - 1].en);
  const wordLabel = (ayah, pos) => { const w = quranWord(ayah, pos); return w ? `${w.transliteration}` : String(pos); };
  function listsBodyHtml() {
    return listsViewHtml({ lists: listsNow(), prefs: S.listPrefs, openEntry: S.openEntry, quiz: S.quiz, lesson: lesson(), wordLabel, t, num, pillarName, formNames: FORM_NAMES, lang: getAppLang() });
  }

  root.addEventListener("click", (e) => {
    const q = (s) => e.target.closest(s);
    const L = lesson();
    const ayah = () => L.ayat.find((a) => a.ayah === S.ayahN);
    const prompt = () => { const w = ayah()?.words.find((x) => x.position === S.word); return w ? w.prompts[Math.min(S.prompt, w.prompts.length - 1)] : null; };
    if (q("#tf")) { S.tryFirst = S.tryFirst === false; render(); return; }
    if (q("#rs")) { stamped(); saved = M.forgetAll(M.mergeSaved(saved, S.state), S.state.clock); S.state = M.liveState(saved); S.word = null; S.prompt = 0; S.recall = null; save(); render(); return; }
    // An open entry's links out (the Word Card, the Grammar approach card): this page's own address is first set to reopen THIS entry (the way-back law, decision 86).
    if (q("[data-leave]")) {
      if (new URLSearchParams(location.search).get("inWindow") === "1") q("[data-leave]").target = "_top"; // a page of the app never opens inside the window
      if (q("[data-other-word]") && S.other) { // ← Back from the Word card returns to this āyah
        try {
          const u = new URL(location.href);
          for (const k of ["list", "form", "entry", "term"]) u.searchParams.delete(k);
          u.searchParams.set("surah", String(S.other.surah)); u.searchParams.set("ayah", String(S.other.ayah));
          history.replaceState(history.state, "", u);
        } catch { /* the link still opens */ }
        return;
      }
      try {
        const from = listsNow().find((l) => l.entries.some((en) => en.id === S.openEntry));
        const u = new URL(location.href), keep = u.searchParams.get("back");
        for (const k of ["list", "form", "entry", "surah", "ayah", "back"]) u.searchParams.delete(k);
        u.searchParams.set("list", String(from?.pillar ?? (String(S.openEntry).startsWith("form:") ? 9 : 1))); u.searchParams.set("entry", String(S.openEntry));
        if (keep) u.searchParams.set("back", keep);
        history.replaceState(history.state, "", u);
      } catch { /* the link still opens */ }
      return;
    }
    const tab = q("[data-tab]"); if (tab) { S.tab = tab.dataset.tab; S.back = null; render(); return; }
    if (q("[data-back]") && S.back) {
      const b = S.back; S.back = null;
      if (b.kind === "page") { history.back(); return; }
      if (b.kind === "lesson") { S.tab = "lesson"; S.other = null; S.ayahN = b.ayahN; S.word = b.word; S.prompt = b.prompt; } else { S.tab = "lists"; S.openEntry = b.entryId; S.scrollTo = `pl-${b.pillar}`; }
      render(); return;
    }
    const lt = q("[data-list-toggle]"); if (lt) { const p = +lt.dataset.listToggle; S.listPrefs = Lm.setListOn(S.listPrefs, p, !Lm.isListOn(S.listPrefs, p)); saveLists(); render(); return; }
    const en = q("[data-entry]"); if (en) { S.openEntry = S.openEntry === en.dataset.entry ? null : en.dataset.entry; render(); return; }
    const go = q("[data-goto-ayah]");
    if (go) {
      const from = listsNow().find((l) => l.entries.some((x) => x.id === S.openEntry));
      S.back = { kind: "list", pillar: from?.pillar ?? (String(S.openEntry).startsWith("form:") ? 9 : 1), entryId: S.openEntry };
      S.tab = "lesson"; S.other = null; S.ayahN = +go.dataset.gotoAyah; S.word = +go.dataset.gotoWord;
      const w = L.ayat.find((a) => a.ayah === S.ayahN)?.words.find((x) => x.position === S.word);
      S.prompt = Math.max(0, w ? w.prompts.findIndex((p) => p.id === go.dataset.gotoPrompt) : 0);
      render(); return;
    }
    const sl = q("[data-study-list]");
    if (sl) {
      const p = +sl.dataset.studyList, list = Lm.listForPillar(listsNow(), p);
      S.back = { kind: "lesson", ayahN: S.ayahN, word: S.word, prompt: S.prompt };
      S.listPrefs = Lm.setListOn(S.listPrefs, p, true); saveLists();
      S.openEntry = Lm.entryForTerm(list, sl.dataset.studyTerm)?.id ?? null; S.tab = "lists"; S.scrollTo = `pl-${p}`;
      render(); return;
    }
    const qs = q("[data-quiz-start]"); if (qs) { S.quiz = { pillar: +qs.dataset.quizStart, seed: Math.floor(S.state.clock + Object.keys(S.state.prompts).length) + 1, picked: null }; render(); return; }
    const qo = q("[data-quiz-opt]"); if (qo && S.quiz) { S.quiz.picked = qo.dataset.quizOpt; render(); return; }
    const qn = q("[data-quiz-next]"); if (qn && S.quiz) { S.quiz = { pillar: S.quiz.pillar, seed: S.quiz.seed + 1, picked: null }; render(); return; }
    const retry = q("[data-retry-surah]"); if (retry) { failedSurahs.delete(+retry.dataset.retrySurah); render(); return; }
    const oa = q("[data-other-ayah]"); if (oa && S.other) { chooseAyah(S.other.surah, +oa.dataset.otherAyah); return; }
    const ay = q("[data-ayah]"); if (ay) { S.other = null; S.ayahN = +ay.dataset.ayah; S.word = null; S.prompt = 0; render(); return; }
    const wd = q("[data-word]"); if (wd) { S.word = +wd.dataset.word; const w = ayah().words.find((x) => x.position === S.word); const next = w.prompts.findIndex((p) => !S.state.prompts[p.id]); S.prompt = Math.max(0, next); render(); return; }
    const pr = q("[data-prompt]"); if (pr) { S.prompt = +pr.dataset.prompt; render(); return; }
    const g = q("[data-guess]"); if (g && prompt()) { S.state = M.resolvePrompt(stamped(), prompt(), g.dataset.guess).state; save(); render(); return; }
    if (q("[data-show]") && prompt()) { S.state = M.resolvePrompt(stamped(), prompt(), null).state; save(); render(); return; }
    if (q("[data-next]")) { S.prompt += 1; render(); return; }
    if (q("#tm")) { S.state = M.passTime(stamped()); save(); render(); return; }
    if (q("#rc")) {
      const id = M.fadingTerms(S.state).find((x) => L.byId.has(x)); if (!id) return;
      const term = L.byId.get(id);
      const others = Object.keys(S.state.unlocked).filter((x) => x !== id && L.byId.has(x));
      const pool = others.length >= 2 ? others : [...L.byId.keys()].filter((x) => x !== id);
      const seed = S.state.clock + id.length;
      const opts = [id, pool[seed % pool.length], pool[(seed + 1) % pool.length]].filter((x, i, a) => a.indexOf(x) === i);
      const rot = seed % opts.length; S.recall = { id, opts: opts.map((_, i) => opts[(i + rot) % opts.length]), result: null }; render(); return;
    }
    const rc = q("[data-rc]"); if (rc && S.recall) { const ok = S.recall.opts[+rc.dataset.rc] === S.recall.id; const r = M.recall(stamped(), S.recall.id, ok ? S.recall.id : S.recall.opts[+rc.dataset.rc]); S.state = r.state; S.recall.result = ok ? "ok" : "no"; save(); render(); return; }
    if (q("[data-recall-close]")) { S.recall = null; render(); }
  });
  root.addEventListener("change", (e) => { if (e.target.id === "pickAyah") { chooseAyah(S.other?.surah ?? SURAH, +e.target.value); return; } if (e.target.id === "pickSurah") { const n = +e.target.value; chooseAyah(n, n === SURAH ? (lesson().ayat[0]?.ayah ?? 1) : 1); return; } if (e.target.id === "rv") { S.review = e.target.checked; write(REVIEW_KEY, S.review ? "1" : "0"); S.word = null; S.prompt = 0;
      // J154 (the Architect, from Codex on #2046): the āyah on screen is chosen again under the new setting, so a draft āyah that now has a
      // lesson (review on) shows it, instead of staying on "No lesson for this āyah yet".
      if (S.other) { chooseAyah(S.other.surah, S.other.ayah); return; }
      render(); } });
  render();
  connectAccount();
  getSurahIndex().then((idx) => { surahIdx = idx; render(); }).catch(() => { /* the pull-down keeps Al-Fātiḥah only */ });
}
