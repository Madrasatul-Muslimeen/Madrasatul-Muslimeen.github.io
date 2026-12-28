// Study time recorder (the Owner, 15 Dec 2026: "collect the login, timing of study, and feature study data of the users, so
// that we know how long and where user spend more time" ... "Plan it, per user" ... "Include Asma screen saver run too",
// "Data not deleted", "Record my data as well as Prime", "Build this feature with your proposals").
//
// Load-speed contract: this file is NOT on any page's startup path. screensaver-idle.js (which every page arms) imports it
// a few seconds after the page is up, and only when the page is not a sign-in page and the test harness has not switched
// the screensaver watcher off.
//
// What it records, for a signed-in person whose "Record my study time" switch is on (the default):
//   studyTime/{uid}__{YYYY-MM-DD}  seconds per part of the app, seconds per hour of the day, how many times the app was
//                                  opened, and each visit's start and end time with the app and the kind of device.
//   studyLeague/{w-YYYY-MM-DD}/entries/{uid}  the week's league points and "last seen" (study-league.js), only when the
//                                  person has a user name AND has switched "Show me in the weekly leagues" on.
// It never records what anyone reads, writes or types: only which part of the app is open and for how long.
//
// A second counts when the page is in front and the person touched it in the last 5 minutes, or while the Asma screen
// saver runs (the Owner asked for that time too; it is kept under its own name). Counts wait in this device's storage
// and are sent every 5 minutes and when the page is left, so nothing is lost on a reload or without a connection.

import { auth, db } from "./firebase-init.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc, getDoc, setDoc, writeBatch, increment, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getActiveContext } from "./session-context.js";
import { screensaverRunning } from "./screensaver-idle.js";
import { takeAsmaTime } from "./asma-time.js";

export const STUDY_TIME = "studyTime";
export const STUDY_PROFILES = "studyProfiles";

const PENDING_KEY = "mm_study_pending";
const MADE_KEY = "mm_study_made";
const DAYSEC_KEY = "mm_study_daysec";
export const PROFILE_KEY = "mm_study_profile";
const TICK_MS = 15000;
const FLUSH_MS = 5 * 60 * 1000;
const IDLE_MS = 5 * 60 * 1000;
const PROFILE_FRESH_MS = 6 * 60 * 60 * 1000;

/** Every part of the app the recorder can name, with the words people see. Keys are safe Firestore field names. */
export const FEATURE_LABELS = Object.freeze({
  app: "The whole app", asmaSaver: "Asma screen saver", read: "Quran: Read", explore: "Quran: Explore", writing: "Quran: Writing",
  note: "Notes (writing)", wordCard: "Quran: Word card", quranHome: "Quran: Home", quran: "Quran: other",
  hadith: "Hadith", dua: "Dua", asma: "Asma ul Husna", arabic: "Arabic", notes: "Notes", journey: "Journey map",
  ldog: "Learn Deen On-the-Go", knowledge: "Knowledge", poster: "Ayah poster", health: "Health", lifeSkill: "Life Skill",
  general: "General Study", nature: "Nature-Life", deen: "Deen Study", bookmarks: "Bookmarks", homework: "Homework",
  classes: "Classes", monitor: "Monitor", curriculum: "Curriculum", catalogue: "Catalogue", studyTime: "Study time",
  scholars: "Scholars", siyagah: "Siyagah", other: "Other pages",
});

// Page file name -> part of the app. Anything not listed is "other".
const PAGE_FEATURE = [
  [/^hadith/, "hadith"], [/^dua/, "dua"], [/^asma/, "asma"], [/^arabic/, "arabic"], [/notes/, "notes"],
  [/^journey/, "journey"], [/^ldog/, "ldog"], [/^knowledge/, "knowledge"], [/poster/, "poster"], [/^health/, "health"],
  [/^life-skill/, "lifeSkill"], [/^general/, "general"], [/^nature/, "nature"], [/^deen/, "deen"],
  [/^bookmarks/, "bookmarks"], [/^homework/, "homework"], [/^classes/, "classes"], [/^monitor/, "monitor"],
  [/^curriculum/, "curriculum"], [/^catalogue/, "catalogue"], [/^study-time/, "studyTime"], [/scholar/, "scholars"],
  [/siyagah/, "siyagah"],
];

const shown = (id) => {
  const el = document.getElementById(id);
  return !!(el && !el.hidden && el.getClientRects().length);
};

/** Which part of the app the person is in right now. The Asma screen saver wins, then an open sheet, then the page. */
export function currentFeature(doc_ = document, page = location.pathname.split("/").pop()) {
  if (screensaverRunning()) return "asmaSaver";
  if (/^(quranrevival\.html)?$/.test(page)) {
    if (shown("writingSheet")) return "writing";
    if (shown("noteOpener")) return "note";
    if (shown("wbwPanel")) return "wordCard";
    if (shown("exploreView")) return "explore";
    if (shown("readView")) return "read";
    if (doc_.body?.classList.contains("landing-view")) return "quranHome";
    return "quran";
  }
  for (const [re, key] of PAGE_FEATURE) if (re.test(page)) return key;
  return "other";
}

export function appName() { return /quranrevival/i.test(location.hostname + location.pathname.split("/")[1]) ? "qr" : "msa"; }

export function deviceKind() {
  const w = Math.min(screen.width || innerWidth, screen.height || innerHeight);
  const touch = navigator.maxTouchPoints > 0;
  if (touch && w < 600) return "phone";
  if (touch && w < 1100) return "tablet";
  return "computer";
}

const pad = (n) => String(n).padStart(2, "0");
export function localDate(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
const hhmm = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** The week a date belongs to, named by its Monday (local), and the month. */
export function periodsOf(dateIso) {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return { week: `w-${localDate(dt)}`, month: `m-${dateIso.slice(0, 7)}` };
}

function readJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; }
}
function writeJson(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }

/** This device's copy of the person's study profile (user name and the two switches), or null. */
export function cachedProfile(uid) {
  const p = readJson(PROFILE_KEY, null);
  return p && p.uid === uid ? p : null;
}
export function cacheProfile(uid, data) {
  writeJson(PROFILE_KEY, {
    uid, userName: data?.userName || "", record: data?.record !== false, ladder: data?.ladder === true,
    country: data?.country || "", icon: data?.icon || "", league: Number.isInteger(data?.league) ? data.league : 0, leagueWeek: data?.leagueWeek || "",
    at: Date.now(),
  });
}

async function freshProfile(uid) {
  const c = cachedProfile(uid);
  if (c && Date.now() - (c.at || 0) < PROFILE_FRESH_MS) return c;
  try {
    // Makes the profile (Google name and email, read only by the person and the platform admin) the first time.
    const m = await import("./study-time-profile.js");
    await m.ensureProfile(auth.currentUser);
  } catch {
    if (!c) cacheProfile(uid, null);
  }
  return cachedProfile(uid);
}

// ---- pending counts ------------------------------------------------------------------------------------------------
// { [uid]: { [date]: { sec: {feature: n}, hours: {h: n}, opens: n, sess: {sid: {s, e, app, dev}} } } }
function pendingAll() { return readJson(PENDING_KEY, {}); }
function addPending(uid, date, patch) {
  const all = pendingAll();
  const day = ((all[uid] ||= {})[date] ||= { sec: {}, hours: {}, opens: 0, sess: {} });
  for (const [k, v] of Object.entries(patch.sec || {})) day.sec[k] = (day.sec[k] || 0) + v;
  for (const [k, v] of Object.entries(patch.hours || {})) day.hours[k] = (day.hours[k] || 0) + v;
  day.opens += patch.opens || 0;
  Object.assign(day.sess, patch.sess || {});
  writeJson(PENDING_KEY, all);
}
function takePending(uid) {
  const all = pendingAll();
  const mine = all[uid] || {};
  delete all[uid];
  writeJson(PENDING_KEY, all);
  return mine;
}
function putBack(uid, days) {
  for (const [date, day] of Object.entries(days)) addPending(uid, date, day);
}

const madeSet = () => new Set(readJson(MADE_KEY, []));
function markMade(id) { const s = [...madeSet(), id].slice(-60); writeJson(MADE_KEY, [...new Set(s)]); }

// ---- sending -------------------------------------------------------------------------------------------------------
/** Fields each write sends (tools/i18n-verify/study-time-rules.mjs compares them with the Rules). */
export const STUDY_TIME_CREATE_FIELDS = Object.freeze(["uid", "date", "tenantId", "personId", "sec", "hours", "opens", "sess",
  "schemaVersion", "createdAt", "updatedAt", "createdBy"]);
export const STUDY_TIME_UPDATE_FIELDS = Object.freeze(["sec", "hours", "opens", "sess", "updatedAt"]);

let flushing = null;
/** The fields one day's write sends. Exported so the Rules check can prove every field is one the Rules allow. */
export function studyTimeWrite(uid, date, day, { create, tenantId = null, personId = null }) {
  const data = { updatedAt: serverTimestamp() };
  if (create) {
    Object.assign(data, { uid, date, tenantId, personId, schemaVersion: 1, createdAt: serverTimestamp(), createdBy: uid });
  }
  data.sec = Object.fromEntries(Object.entries(day.sec).map(([k, v]) => [k, increment(v)]));
  data.hours = Object.fromEntries(Object.entries(day.hours).map(([k, v]) => [k, increment(v)]));
  if (day.opens) data.opens = increment(day.opens);
  if (Object.keys(day.sess).length) data.sess = day.sess;
  return data;
}

/** This device's counted seconds per day (the league points come from them), the last 8 days. */
function addDaySec(uid, date, secs) {
  const all = readJson(DAYSEC_KEY, {});
  const mine = (all[uid] ||= {});
  mine[date] = (mine[date] || 0) + secs;
  for (const d of Object.keys(mine).sort().slice(0, -8)) delete mine[d];
  writeJson(DAYSEC_KEY, all);
}
const daySecs = (uid) => readJson(DAYSEC_KEY, {})[uid] || {};
/** Counted minutes of this visit (this tab), for "last seen". */
function visitSeconds(add = 0) {
  try {
    const v = Number(sessionStorage.getItem("mm_study_visit_sec") || 0) + add;
    if (add) sessionStorage.setItem("mm_study_visit_sec", String(v));
    return v;
  } catch { return 0; }
}

async function existsKnown(ref, key) {
  if (madeSet().has(key)) return true;
  const snap = await getDoc(ref);
  if (snap.exists()) markMade(key);
  return snap.exists();
}

/** Sends what waits. Returns a promise that settles when the server has taken (or refused) every write; a second call
    while one runs gets the same promise. Offline it waits until the connection is back, so callers race it. */
export function flushStudyTime() {
  if (!flushing) flushing = sendPending().finally(() => { flushing = null; });
  return flushing;
}

async function sendPending() {
  const user = auth.currentUser;
  if (!user) return;
  const uid = user.uid;
  const commits = [];
  // J179: time counted by the Asma app on this phone (no sign-in there) joins this signed-in person's days once.
  for (const [date, day] of takeAsmaTime()) addPending(uid, date, day);
  const days = takePending(uid);
  const touched = Object.keys(days);
  let profile = null;
  try {
    profile = await freshProfile(uid);
    if (!profile || profile.record === false) { for (const k of Object.keys(days)) delete days[k]; return; } // switched off: dropped
    const ctx = getActiveContext() || {};
    for (const [date, day] of Object.entries(days)) {
      const id = `${uid}__${date}`;
      const ref = doc(db, STUDY_TIME, id);
      try {
        const known = await existsKnown(ref, id);
        const tenantId = typeof ctx.tenantId === "string" && typeof ctx.personId === "string" ? ctx.tenantId : null;
        const personId = tenantId ? ctx.personId : null;
        const batch = writeBatch(db);
        const made = [id];
        batch.set(ref, studyTimeWrite(uid, date, day, { create: !known, tenantId, personId }), { merge: true });
        const sent = batch.commit();
        delete days[date];
        commits.push(sent.then(() => made.forEach(markMade)).catch(() => {
          putBack(uid, { [date]: day });
          // A refused create usually means another tab made the document first: ask again next time.
          writeJson(MADE_KEY, [...madeSet()].filter((k) => !made.includes(k)));
        }));
      } catch {
        // No connection, or the access rules are not published yet: keep the counts for the next try.
      }
    }
  } finally {
    putBack(uid, days);
  }
  await Promise.allSettled(commits);
  if (profile?.record !== false && profile?.ladder && profile.userName && touched.length) {
    const all = daySecs(uid);
    const dates = Object.fromEntries(touched.filter((d) => all[d]).map((d) => [d, all[d]]));
    try {
      const m = await import("./study-league.js");
      await m.syncLeague(user, profile, dates, visitSeconds() / 60);
    } catch {
      // No connection, or the access rules are not published yet: the day totals stay on this device for next time.
    }
  }
}

// ---- watching ------------------------------------------------------------------------------------------------------
let started = false;
let lastInput = Date.now();
let lastTick = Date.now();
let lastFlush = Date.now();
let sid = null;

function sessionId() {
  try {
    let s = sessionStorage.getItem("mm_study_sid");
    if (!s) { s = Math.random().toString(36).slice(2, 10); sessionStorage.setItem("mm_study_sid", s); }
    return s;
  } catch { return sid ||= Math.random().toString(36).slice(2, 10); }
}

function tick() {
  const now = Date.now();
  const user = auth.currentUser;
  const gap = Math.min(now - lastTick, TICK_MS * 2); // a sleeping computer does not count
  lastTick = now;
  if (!user || document.visibilityState !== "visible") return;
  const profile = cachedProfile(user.uid);
  if (profile && profile.record === false) return;
  const saver = screensaverRunning();
  if (!saver && now - lastInput > IDLE_MS) return;
  const secs = Math.round(gap / 1000);
  if (secs <= 0) return;
  const d = new Date();
  const date = localDate(d);
  const ss = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch {} return null; };
  const opened = ss(`mm_study_open_${date}`) ? 0 : 1;
  if (opened) ss(`mm_study_open_${date}`, "1");
  const s = sessionId();
  const startKey = `mm_study_start_${date}`;
  let start = ss(startKey);
  if (!start) { start = hhmm(d); ss(startKey, start); }
  addDaySec(user.uid, date, secs);
  visitSeconds(secs);
  addPending(user.uid, date, {
    sec: { [currentFeature()]: secs }, hours: { [String(d.getHours())]: secs }, opens: opened,
    sess: { [s]: { s: start, e: hhmm(d), app: appName(), dev: deviceKind() } },
  });
  if (now - lastFlush >= FLUSH_MS) { lastFlush = now; flushStudyTime(); }
}

/** Starts the recorder once per page. Called by screensaver-idle.js after the page is up. */
export function startStudyTime() {
  if (started) return;
  started = true;
  const touch = () => { lastInput = Date.now(); };
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart", "scroll", "input"]) {
    window.addEventListener(ev, touch, { passive: true, capture: true });
  }
  document.addEventListener("visibilitychange", () => {
    lastTick = Date.now();
    if (document.visibilityState === "hidden") flushStudyTime();
  });
  window.addEventListener("pagehide", () => flushStudyTime());
  onAuthStateChanged(auth, (user) => {
    if (!user) return;
    freshProfile(user.uid).then(() => flushStudyTime());
  });
  setInterval(tick, TICK_MS);
}
