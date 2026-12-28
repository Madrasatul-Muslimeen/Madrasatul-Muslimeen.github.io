// The Study time page (study-time.html): My time, the weekly Leagues, Feedback, My learners (owner, prime, teacher, guardian),
// Everyone (the platform admin) and Settings. The Owner, 15 Dec 2026: "so that we know how long and where user spend more
// time" ... "Let the teacher see student's data" ... "user's feedback, improvement suggestions, issues encountered, likes,
// satisfaction levels, comments" ... "A comparative study ladder with other users (motivate to contest)"; 18 Dec 2026:
// "Weekly leagues only" (groups of 20 in five leagues; the top 5 move up, the bottom 3 move down, every week), and the
// knowledge Boards (words known, Approaches, the Approach wheel; study-boards-page.js, 18-19 Dec 2026).
//
// Reads are by document id, or one field, so no composite index is needed. Every failure is shown in words (I15).

import { db } from "./firebase-init.js";
import {
  collection, doc, getDoc, getDocs, query, where, orderBy, limit, addDoc, updateDoc, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { t, num } from "./i18n.js";
import { getAppLang } from "./prefs.js";
import { APP_VERSION } from "./version.js";
import {
  STUDY_TIME, STUDY_PROFILES, FEATURE_LABELS, localDate, appName, deviceKind, flushStudyTime,
} from "./study-time.js";
import {
  STUDY_LEAGUE, LEAGUES, TOP_TIER, MOVE_UP, MOVE_DOWN, MIN_FOR_DOWN, DAY_CAP_MIN, STEADY_MIN, STEADY_BONUS,
  weekOf, weekEnd, groupEntries, standing, entryRef, countryName, flagOf,
} from "./study-league.js";
import { mountStudySettings } from "./study-time-profile.js";

export const APP_FEEDBACK = "appFeedback";
/** Fields a feedback create sends (the Rules check compares them with the Rules). */
export const FEEDBACK_CREATE_FIELDS = Object.freeze(["uid", "kind", "rating", "text", "feature", "app", "version", "device",
  "status", "schemaVersion", "createdAt", "updatedAt", "createdBy"]);
export const FEEDBACK_UPDATE_FIELDS = Object.freeze(["status", "reply", "updatedAt"]);

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const why = (err) => esc(err?.code || err?.message || err);
const label = (k) => t(FEATURE_LABELS[k] || k);

export function hm(sec) {
  const m = Math.round((sec || 0) / 60);
  if (m < 60) return t("{m} min", { m: num(m) });
  return t("{h} h {m} min", { h: num(Math.floor(m / 60)), m: num(m % 60) });
}

function daysBack(n) {
  const out = [];
  const d = new Date();
  for (let i = 0; i < n; i++) { out.push(localDate(d)); d.setDate(d.getDate() - 1); }
  return out;
}

function bars(map, { keyLabel = (k) => k, max = 12 } = {}) {
  const rows = Object.entries(map).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, max);
  if (!rows.length) return `<p class="st-muted">${esc(t("Nothing recorded yet."))}</p>`;
  const top = rows[0][1];
  return `<div class="st-bars">${rows.map(([k, v]) => `
    <div class="st-bar-row"><span class="st-bar-name">${esc(keyLabel(k))}</span>
      <span class="st-bar-track"><span class="st-bar-fill" style="width:${Math.max(3, Math.round((v / top) * 100))}%"></span></span>
      <span class="st-bar-val">${esc(hm(v))}</span></div>`).join("")}</div>`;
}

function hourStrip(hours) {
  const top = Math.max(1, ...Object.values(hours));
  let cells = "";
  for (let h = 0; h < 24; h++) {
    const v = hours[String(h)] || 0;
    cells += `<span class="st-hour" title="${h}:00 · ${esc(hm(v))}" style="opacity:${v ? 0.25 + 0.75 * (v / top) : 0.08}"></span>`;
  }
  return `<div class="st-hours">${cells}</div><div class="st-hours-axis"><span>0</span><span>6</span><span>12</span><span>18</span><span>23</span></div>`;
}

/** Adds one day document into running totals. */
function addDay(acc, data) {
  for (const [k, v] of Object.entries(data.sec || {})) { acc.sec[k] = (acc.sec[k] || 0) + v; acc.total += v; }
  for (const [k, v] of Object.entries(data.hours || {})) acc.hours[k] = (acc.hours[k] || 0) + v;
  acc.opens += data.opens || 0;
  if (Object.values(data.sec || {}).some((v) => v > 0)) { acc.days += 1; if (!acc.last || data.date > acc.last) acc.last = data.date; }
  for (const s of Object.values(data.sess || {})) {
    acc.dev[s.dev] = (acc.dev[s.dev] || 0) + 1; acc.app[s.app] = (acc.app[s.app] || 0) + 1;
    const key = `${data.date} ${s.e || s.s || ""}`;
    if (!acc.seen || key > `${acc.seen.date} ${acc.seen.e || acc.seen.s || ""}`) acc.seen = { date: data.date, s: s.s, e: s.e };
  }
  return acc;
}
const emptyAcc = () => ({ sec: {}, hours: {}, opens: 0, days: 0, total: 0, last: "", seen: null, dev: {}, app: {} });
const mins = (hhmm) => { const [h, m] = String(hhmm || "").split(":").map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : NaN; };

/** "Last seen": the day, the time the visit ended and how long it lasted. */
function lastSeenText(seen) {
  if (!seen) return "—";
  const spent = mins(seen.e) - mins(seen.s);
  const day = seen.date === localDate() ? t("Today") : seen.date;
  return Number.isFinite(spent) && spent >= 0
    ? t("{day} at {time}, for {spent}", { day, time: seen.e || seen.s, spent: hm(spent * 60) })
    : t("{day} at {time}", { day, time: seen.e || seen.s || "" });
}

/** "Last seen" from a league entry: lastAt (the server's time) and lastMin (that visit's minutes). */
function entrySeen(e) {
  const at = e.lastAt?.toDate?.();
  if (!at) return "—";
  const day = localDate(at) === localDate() ? t("Today") : localDate(at);
  const time = at.toTimeString().slice(0, 5);
  return e.lastMin ? t("{day} at {time}, for {spent}", { day, time, spent: hm(e.lastMin * 60) }) : t("{day} at {time}", { day, time });
}
const topOf = (m) => Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || "";

async function readDays(uid, dates) {
  const snaps = await Promise.all(dates.map((d) => getDoc(doc(db, STUDY_TIME, `${uid}__${d}`)).catch((err) => ({ err }))));
  return snaps;
}

// ---- tabs ----------------------------------------------------------------------------------------------------------
async function renderMine(box, ctx) {
  const n = Number(ctx.range || 7);
  box.innerHTML = `<p>${esc(t("Loading…"))}</p>`;
  // This visit's counts first, but never wait long (offline, a write waits for the connection).
  await Promise.race([flushStudyTime().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
  const snaps = await readDays(ctx.user.uid, daysBack(n));
  const denied = snaps.find((s) => s.err);
  const acc = emptyAcc();
  const visits = [];
  for (const s of snaps) {
    if (s.err || !s.exists()) continue;
    const data = s.data();
    addDay(acc, data);
    for (const v of Object.values(data.sess || {})) visits.push({ date: data.date, ...v });
  }
  visits.sort((a, b) => (b.date + b.s).localeCompare(a.date + a.s));
  box.innerHTML = `
    ${rangePicker(n)}
    ${denied ? `<p class="st-warn">${esc(t("Some days could not be read ({why}). If this keeps happening, the new access rules may not be published yet.", { why: denied.err?.code || denied.err?.message || "" }))}</p>` : ""}
    <div class="st-tiles">
      <div class="st-tile"><b>${esc(hm(acc.total))}</b><span>${esc(t("Study time"))}</span></div>
      <div class="st-tile"><b>${esc(num(acc.days))}</b><span>${esc(t("Days studied"))}</span></div>
      <div class="st-tile"><b>${esc(num(acc.opens))}</b><span>${esc(t("Times opened"))}</span></div>
      <div class="st-tile"><b>${esc(acc.days ? hm(acc.total / acc.days) : "—")}</b><span>${esc(t("Per study day"))}</span></div>
    </div>
    <h3>${esc(t("Where your time goes"))}</h3>${bars(acc.sec, { keyLabel: label })}
    <h3>${esc(t("When you study"))}</h3>${hourStrip(acc.hours)}
    <h3>${esc(t("Recent visits"))}</h3>
    ${visits.length ? `<table class="st-table"><thead><tr><th>${esc(t("Day"))}</th><th>${esc(t("From"))}</th><th>${esc(t("To"))}</th><th>${esc(t("App"))}</th><th>${esc(t("Device"))}</th></tr></thead><tbody>
      ${visits.slice(0, 20).map((v) => `<tr><td>${esc(v.date)}</td><td>${esc(v.s)}</td><td>${esc(v.e)}</td><td>${esc(v.app === "qr" ? "QuranRevival" : "MSA")}</td><td>${esc(t(v.dev || ""))}</td></tr>`).join("")}
    </tbody></table>` : `<p class="st-muted">${esc(t("Nothing recorded yet."))}</p>`}
    <p class="st-muted">${esc(t("Time counts while the app is in front and you used it in the last 5 minutes, and while the Asma screen saver runs."))}</p>`;
}

function rangePicker(n, choices = [7, 30, 90]) {
  return `<div class="st-range">${choices.map((c) => `<button type="button" data-range="${c}" class="${c === n ? "st-on" : ""}">${esc(t("{n} days", { n: num(c) }))}</button>`).join("")}</div>`;
}

/** A note whose {settings} is a button that opens the Settings tab (the Owner, 19 Dec 2026: "Where in the Settings i
 *  change/ find these league n board?"). The page's own click handler opens the tab named by data-tab. */
export function settingsNote(text) {
  const [before, after = ""] = String(text).split("{settings}");
  return `<p class="st-note">${esc(before)}<button type="button" data-tab="settings" class="secondary" style="min-height:32px;padding:0.15rem 0.6rem;margin:0 0.15rem">⚙️ ${esc(t("Settings"))}</button>${esc(after)}</p>`;
}

function timeLeft(week) {
  const ms = weekEnd(week) - Date.now();
  if (ms <= 0) return t("This week has ended.");
  const d = Math.floor(ms / 864e5);
  const h = Math.floor((ms % 864e5) / 36e5);
  if (!d) return t("{h} h left this week", { h: num(h) });
  return d === 1 ? t("1 day {h} h left this week", { h: num(h) }) : t("{d} days {h} h left this week", { d: num(d), h: num(h) });
}

async function renderLeagues(box, ctx) {
  const week = weekOf(localDate());
  const lang = getAppLang();
  box.innerHTML = `<p>${esc(t("Loading…"))}</p>`;
  let mine = null;
  try {
    const m = await getDoc(entryRef(week, ctx.user.uid));
    if (m.exists()) mine = m.data();
  } catch (err) {
    box.innerHTML = `<p class="st-warn">${esc(t("The leagues could not load ({why}).", { why: err?.code || err?.message || "" }))}</p>`;
    return;
  }
  const tier = ctx.leagueTier ?? (mine ? mine.tier : 0);
  const group = ctx.leagueGroup ?? (mine ? mine.group : 1);
  let rows = [];
  try { rows = standing(await groupEntries(week, tier, group)); } catch (err) {
    box.innerHTML = `<p class="st-warn">${esc(t("The leagues could not load ({why}).", { why: err?.code || err?.message || "" }))}</p>`;
    return;
  }
  const L = LEAGUES[tier];
  const down = tier > 0 && rows.length >= MIN_FOR_DOWN;
  const me = rows.findIndex((r) => r.uid === ctx.user.uid);
  const prof = JSON.parse(localStorage.getItem("mm_study_profile") || "null");
  let note = "";
  let joinNote = "";
  if (!prof?.ladder || !prof?.userName) {
    joinNote = settingsNote(t("You are not in the leagues yet. To join, open {settings}, save a user name, then switch on \"Show me in the leagues and boards\"."));
  } else if (!mine) {
    note = t("You join this week's league the next time your study time is saved (every 5 minutes while you study).");
  } else if (me >= 0) {
    const pts = rows[me].points;
    if (tier < TOP_TIER && me >= MOVE_UP && rows[MOVE_UP - 1]) {
      note = t("You are number {n}. {p} more points puts you in the top {k}, who move up.", { n: num(me + 1), p: num(rows[MOVE_UP - 1].points - pts + 1), k: num(MOVE_UP) });
    } else if (tier < TOP_TIER && me < MOVE_UP && pts > 0) {
      note = t("You are number {n}. If you stay in the top {k}, you move up to {league} next week.", { n: num(me + 1), k: num(MOVE_UP), league: `${LEAGUES[tier + 1].icon} ${t(LEAGUES[tier + 1].name)}` });
    } else note = t("You are number {n} of {all}.", { n: num(me + 1), all: num(rows.length) });
  }
  const strip = LEAGUES.map((l, i) => `<span class="st-league${i === tier ? " st-on" : ""}" title="${esc(t(l.means))}">${l.icon} ${esc(t(l.name))}</span>`).join("");
  const adminPick = ctx.isAdmin ? `<div class="st-range">
      <select data-league-tier>${LEAGUES.map((l, i) => `<option value="${i}" ${i === tier ? "selected" : ""}>${l.icon} ${esc(t(l.name))}</option>`).join("")}</select>
      <label>${esc(t("Group"))} <input type="number" min="1" step="1" value="${group}" data-league-group style="width:4em" /></label>
      <button type="button" data-league-go>${esc(t("Show"))}</button></div>` : "";
  const mark = (i, r) => {
    if (tier < TOP_TIER && i < MOVE_UP && r.points > 0) return "⬆";
    if (down && i >= rows.length - MOVE_DOWN) return r.uid === ctx.user.uid ? t("keep going") : "⬇";
    return "";
  };
  box.innerHTML = `
    <div class="st-leagues">${strip}</div>
    <h3>${L.icon} ${esc(t(L.name))} · ${esc(t(L.means))} · ${esc(t("Group {g}", { g: num(group) }))}</h3>
    <p class="st-muted">${esc(timeLeft(week))}</p>
    ${adminPick}
    ${joinNote}${note ? `<p class="st-note">${esc(note)}</p>` : ""}
    ${rows.length ? `<table class="st-table"><thead><tr><th>#</th><th>${esc(t("User name"))}</th><th>${esc(t("Points"))}</th><th>${esc(t("Last seen"))}</th><th></th>${ctx.isAdmin ? "<th></th>" : ""}</tr></thead><tbody>
      ${rows.map((r, i) => `<tr class="${r.uid === ctx.user.uid ? "st-me" : ""}"><td>${num(i + 1)}</td>
        <td>${r.icon ? `${esc(r.icon)} ` : ""}${esc(r.userName)}${r.country ? ` <span class="st-muted">${flagOf(r.country)} ${esc(countryName(r.country, lang))}</span>` : ""}</td>
        <td>${esc(num(r.points))}</td><td>${esc(entrySeen(r))}</td><td>${esc(mark(i, r))}</td>
        ${ctx.isAdmin ? `<td><button type="button" data-hide-entry="${esc(r.uid)}" data-week="${esc(week)}">${esc(t("Hide"))}</button></td>` : ""}</tr>`).join("")}
    </tbody></table>` : `<p class="st-muted">${esc(t("No one is in this group yet."))}</p>`}
    <p class="st-muted">${esc(t("Each minute of study is 1 point, up to {cap} a day, and {bonus} extra points on each day you study {min} minutes or more. Every Monday the top {up} move up a league, and in a group of {least} or more the bottom {down} move down.", { cap: num(DAY_CAP_MIN), bonus: num(STEADY_BONUS), min: num(STEADY_MIN), up: num(MOVE_UP), least: num(MIN_FOR_DOWN), down: num(MOVE_DOWN) }))}</p>`;
}

async function renderFeedback(box, ctx) {
  const featureOptions = Object.entries(FEATURE_LABELS).map(([k, v]) => `<option value="${k}">${esc(t(v))}</option>`).join("");
  box.innerHTML = `
    <form class="st-form" data-feedback-form>
      <label>${esc(t("What kind?"))}
        <select name="kind">
          <option value="like">👍 ${esc(t("Something I like"))}</option>
          <option value="suggestion">💡 ${esc(t("An improvement idea"))}</option>
          <option value="issue">⚠️ ${esc(t("A problem I found"))}</option>
          <option value="comment">💬 ${esc(t("A comment"))}</option>
        </select></label>
      <label>${esc(t("Which part of the app?"))}<select name="feature">${featureOptions}</select></label>
      <fieldset class="st-stars"><legend>${esc(t("How satisfied are you?"))}</legend>
        ${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="rating" value="${n}" /> ${"★".repeat(n)}</label>`).join("")}</fieldset>
      <label>${esc(t("Your words"))}<textarea name="text" rows="4" maxlength="2000" required></textarea></label>
      <button type="submit">${esc(t("Send"))}</button>
      <div data-feedback-msg role="status"></div>
    </form>
    <h3>${esc(t("What you sent"))}</h3><div data-my-feedback>${esc(t("Loading…"))}</div>
    ${ctx.isAdmin ? `<h3>${esc(t("Everyone's feedback"))}</h3><div data-all-feedback>${esc(t("Loading…"))}</div>` : ""}`;
  const form = box.querySelector("[data-feedback-form]");
  const msg = box.querySelector("[data-feedback-msg]");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const text = String(f.get("text") || "").trim();
    if (!text) { msg.textContent = t("Please write a few words."); return; }
    msg.textContent = t("Sending…");
    try {
      await addDoc(collection(db, APP_FEEDBACK), {
        uid: ctx.user.uid, kind: String(f.get("kind")), rating: f.get("rating") ? Number(f.get("rating")) : null, text,
        feature: String(f.get("feature") || "app"), app: appName(), version: APP_VERSION, device: deviceKind(),
        status: "new", schemaVersion: 1, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), createdBy: ctx.user.uid,
      });
      form.reset();
      msg.textContent = t("Thank you. Your feedback was sent.");
      loadMine();
    } catch (err) {
      msg.innerHTML = `<span class="st-warn">${esc(t("Could not send ({why}).", { why: err?.code || err?.message || "" }))}</span>`;
    }
  });
  const kindIcon = { like: "👍", suggestion: "💡", issue: "⚠️", comment: "💬" };
  const statusWord = (s) => t({ new: "New", seen: "Seen", planned: "Planned", done: "Done" }[s] || s);
  const when = (ts) => (ts?.toDate ? ts.toDate().toLocaleString() : "");
  async function loadMine() {
    const el = box.querySelector("[data-my-feedback]");
    try {
      const snap = await getDocs(query(collection(db, APP_FEEDBACK), where("uid", "==", ctx.user.uid)));
      const rows = snap.docs.map((d) => d.data()).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      el.innerHTML = rows.length ? rows.map((r) => `<div class="st-fb">${kindIcon[r.kind] || ""} <b>${esc(label(r.feature) || r.feature)}</b>
        ${r.rating ? "★".repeat(r.rating) : ""} · ${esc(statusWord(r.status))} · <span class="st-muted">${esc(when(r.createdAt))}</span>
        <div>${esc(r.text)}</div>${r.reply ? `<div class="st-reply">${esc(t("Reply"))}: ${esc(r.reply)}</div>` : ""}</div>`).join("")
        : `<p class="st-muted">${esc(t("Nothing sent yet."))}</p>`;
    } catch (err) { el.innerHTML = `<p class="st-warn">${esc(t("Could not load ({why}).", { why: err?.code || err?.message || "" }))}</p>`; }
  }
  async function loadAll() {
    const el = box.querySelector("[data-all-feedback]");
    if (!el) return;
    try {
      const [snap, names] = await Promise.all([
        getDocs(query(collection(db, APP_FEEDBACK), orderBy("createdAt", "desc"), limit(100))), profileNames(),
      ]);
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const avg = rows.filter((r) => r.rating).reduce((a, r, _, all) => a + r.rating / all.length, 0);
      el.innerHTML = `<p>${esc(t("{n} pieces of feedback; average satisfaction {avg} of 5.", { n: num(rows.length), avg: avg ? avg.toFixed(1) : "—" }))}</p>` +
        rows.map((r) => `<div class="st-fb">${kindIcon[r.kind] || ""} <b>${esc(names.get(r.uid) || r.uid)}</b> · ${esc(label(r.feature) || r.feature)}
          ${r.rating ? "★".repeat(r.rating) : ""} · ${esc(r.app)} v${esc(r.version)} · ${esc(t(r.device))} · <span class="st-muted">${esc(when(r.createdAt))}</span>
          <div>${esc(r.text)}</div>
          <div class="st-fb-admin"><select data-fb-status="${esc(r.id)}">${["new", "seen", "planned", "done"].map((s) => `<option value="${s}" ${s === r.status ? "selected" : ""}>${esc(statusWord(s))}</option>`).join("")}</select>
          <input type="text" maxlength="2000" data-fb-reply="${esc(r.id)}" value="${esc(r.reply || "")}" placeholder="${esc(t("Reply (the sender sees it)"))}" />
          <button type="button" data-fb-save="${esc(r.id)}">${esc(t("Save"))}</button></div></div>`).join("");
    } catch (err) { el.innerHTML = `<p class="st-warn">${esc(t("Could not load ({why}).", { why: err?.code || err?.message || "" }))}</p>`; }
  }
  box.onclick = async (e) => { // one handler however often the tab is drawn
    const id = e.target.dataset?.fbSave;
    if (!id) return;
    e.target.disabled = true;
    try {
      await updateDoc(doc(db, APP_FEEDBACK, id), {
        status: box.querySelector(`[data-fb-status="${id}"]`).value, reply: box.querySelector(`[data-fb-reply="${id}"]`).value.trim(),
        updatedAt: serverTimestamp(),
      });
      e.target.textContent = t("Saved.");
    } catch (err) { e.target.textContent = t("Could not save ({why}).", { why: err?.code || "" }); }
    e.target.disabled = false;
  };
  loadMine();
  loadAll();
}

/** uid -> the name the platform admin sees (user name, else Google name, else email). */
async function profileNames() {
  const snap = await getDocs(collection(db, STUDY_PROFILES));
  const m = new Map();
  for (const d of snap.docs) {
    const p = d.data();
    m.set(d.id, p.userName ? `${p.userName} (${p.name || p.email || ""})` : (p.name || p.email || d.id));
    m.set(`${d.id}#email`, p.email || "");
  }
  return m;
}

function peopleTable(rows, { showEmail = false } = {}) {
  if (!rows.length) return `<p class="st-muted">${esc(t("Nothing recorded yet."))}</p>`;
  return `<table class="st-table"><thead><tr><th>${esc(t("Name"))}</th>${showEmail ? `<th>${esc(t("Email"))}</th>` : ""}<th>${esc(t("Study time"))}</th><th>${esc(t("Days"))}</th><th>${esc(t("Most time in"))}</th><th>${esc(t("Last seen"))}</th><th>${esc(t("Device"))}</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${esc(r.name)}</td>${showEmail ? `<td>${esc(r.email || "")}</td>` : ""}<td>${esc(hm(r.acc.total))}</td><td>${esc(num(r.acc.days))}</td><td>${esc(r.acc.total ? label(topOf(r.acc.sec)) : "—")}</td><td>${esc(lastSeenText(r.acc.seen))}</td><td>${esc(t(topOf(r.acc.dev)) || "—")}</td></tr>`).join("")}
  </tbody></table>`;
}

async function renderEveryone(box, ctx) {
  const n = Number(ctx.range || 7);
  box.innerHTML = `<p>${esc(t("Loading…"))}</p>`;
  const from = daysBack(n).pop();
  try {
    const [snap, names] = await Promise.all([getDocs(query(collection(db, STUDY_TIME), where("date", ">=", from))), profileNames()]);
    const byUid = new Map();
    const all = emptyAcc();
    for (const d of snap.docs) {
      const data = d.data();
      addDay(all, data);
      if (!byUid.has(data.uid)) byUid.set(data.uid, emptyAcc());
      addDay(byUid.get(data.uid), data);
    }
    const sortBy = ctx.sort || "total";
    const rows = [...byUid].map(([uid, acc]) => ({ name: names.get(uid) || uid, email: names.get(`${uid}#email`), acc }))
      .sort((a, b) => (sortBy === "days" ? b.acc.days - a.acc.days : 0) || b.acc.total - a.acc.total);
    box.innerHTML = `
      ${rangePicker(n)}
      <div class="st-tiles">
        <div class="st-tile"><b>${esc(num(byUid.size))}</b><span>${esc(t("People who studied"))}</span></div>
        <div class="st-tile"><b>${esc(hm(all.total))}</b><span>${esc(t("Study time"))}</span></div>
        <div class="st-tile"><b>${esc(byUid.size ? hm(all.total / byUid.size) : "—")}</b><span>${esc(t("Per person"))}</span></div>
        <div class="st-tile"><b>${esc(num(all.opens))}</b><span>${esc(t("Times opened"))}</span></div>
      </div>
      <h3>${esc(t("Where everyone's time goes"))}</h3>${bars(all.sec, { keyLabel: label, max: 20 })}
      <h3>${esc(t("When people study"))}</h3>${hourStrip(all.hours)}
      <h3>${esc(t("Each person"))}</h3>
      <div class="st-range"><button type="button" data-sort="total" class="${sortBy === "total" ? "st-on" : ""}">${esc(t("Most time"))}</button>
        <button type="button" data-sort="days" class="${sortBy === "days" ? "st-on" : ""}">${esc(t("Most days (most steady)"))}</button></div>
      ${peopleTable(rows, { showEmail: true })}`;
  } catch (err) {
    box.innerHTML = `<p class="st-warn">${esc(t("Could not load ({why}).", { why: err?.code || err?.message || "" }))}</p>`;
  }
}

async function renderLearners(box, ctx) {
  const n = 7;
  box.innerHTML = `<p>${esc(t("Loading…"))}</p>`;
  if (!ctx.tenantId) { box.innerHTML = `<p class="st-muted">${esc(t("Choose your madrasah in My account first."))}</p>`; return; }
  try {
    const { getTenantRosterSnap } = await import("./roster-access.js");
    const roster = await getTenantRosterSnap(db, ctx.tenantId);
    const people = roster.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => p.authUid && p.authUid !== ctx.user.uid).slice(0, 40);
    const dates = daysBack(n);
    const rows = [];
    for (const p of people) {
      const snaps = await readDays(p.authUid, dates);
      const acc = emptyAcc();
      for (const s of snaps) if (!s.err && s.exists()) addDay(acc, s.data());
      rows.push({ name: p.displayName || p.name || p.fullName || t("Learner"), acc });
    }
    rows.sort((a, b) => b.acc.total - a.acc.total);
    box.innerHTML = `<p class="st-muted">${esc(t("The last 7 days, for the people you teach or look after. A learner's time shows here once they have studied while this madrasah was chosen in their app."))}</p>${peopleTable(rows)}`;
  } catch (err) {
    box.innerHTML = `<p class="st-warn">${esc(t("Could not load ({why}).", { why: err?.code || err?.message || "" }))}</p>`;
  }
}

/** Mounts the page into `root`. ctx: { user, roles, isAdmin, tenantId }. */
export function mountStudyTimePage(root, base) {
  const ctx = { ...base, range: 7, sort: "total" };
  const roles = base.roles || [];
  const tabs = [
    ["mine", t("My time")], ["leagues", t("Leagues")], ["boards", t("Boards")], ["feedback", t("Feedback")],
    ...(roles.some((r) => ["owner", "prime", "teacher", "guardian"].includes(r)) ? [["learners", t("My learners")]] : []),
    ...(base.isAdmin ? [["everyone", t("Everyone")]] : []),
    ["settings", t("Settings")],
  ];
  const want = new URLSearchParams(location.search).get("tab");
  let current = tabs.some(([k]) => k === want) ? want : "mine";
  root.innerHTML = `<div class="st-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}">${esc(l)}</button>`).join("")}</div><div class="st-panel"></div>`;
  const panel = root.querySelector(".st-panel");
  const draw = () => {
    for (const b of root.querySelectorAll("[data-tab]")) b.setAttribute("aria-selected", String(b.dataset.tab === current));
    panel.onclick = null;
    const r = {
      mine: renderMine, leagues: renderLeagues,
      boards: (box) => import("./study-boards-page.js").then((m) => m.renderBoards(box, ctx)), feedback: renderFeedback, learners: renderLearners, everyone: renderEveryone,
      settings: (box) => mountStudySettings(box),
    }[current];
    Promise.resolve(r(panel, ctx)).catch((err) => { panel.innerHTML = `<p class="st-warn">${esc(t("Could not load ({why}).", { why: err?.code || err?.message || "" }))}</p>`; });
  };
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.tab) { current = b.dataset.tab; draw(); }
    else if (b.dataset.range) { ctx.range = Number(b.dataset.range); draw(); }
    else if (b.hasAttribute("data-league-go")) {
      ctx.leagueTier = Number(root.querySelector("[data-league-tier]").value);
      ctx.leagueGroup = Math.max(1, Math.floor(Number(root.querySelector("[data-league-group]").value) || 1));
      draw();
    }
    else if (b.dataset.sort) { ctx.sort = b.dataset.sort; draw(); }
    else if (b.dataset.hideEntry) {
      b.disabled = true;
      try {
        await updateDoc(doc(db, STUDY_LEAGUE, b.dataset.week, "entries", b.dataset.hideEntry), { hidden: true, updatedAt: serverTimestamp() });
        draw();
      } catch (err) { b.textContent = t("Could not save ({why}).", { why: err?.code || "" }); }
    }
  });
  draw();
}
