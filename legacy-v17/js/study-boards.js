// Knowledge boards (the Owner, 18 Dec 2026: "include another competition about word known (number n %) (for all 5 levels
// separately), then approaches By Surah n Ayat"; 19 Dec: "Show 3 choices with switch. But instead of flag, put their
// profile icon, enable profile icon with image only of non-living things such as flowers etc").
//
// Beside the weekly leagues (study time), these boards race on what has been learned:
//   - Words known at each Word card level: Word by Word and Family (words), Root, Taṣrīf and Depth (roots).
//   - Each Approach: Surahs finished and Ayat Achieved or Mastered, counted as the My Status wheel counts them.
//   - "Most gained this week": what was added since this week's first save.
// Only learners with a user name and "Show me in the leagues and boards" switched on take part; the email never shows.
//
// The counts are saved by the learner's own app when it has just worked them out for its own screens (the Word card's
// level tabs, My Status), at most once every 5 minutes and only when they changed. Not on any startup path: the Qur'an
// page loads this module by import() only after such a count, and only when the switch is on.
//
//   studyBoards/{uid}  { uid, userName, country, icon, words: {wbw, root, family, tasrif, depth}, appr: {approach_NN:
//                      {s, a}}, bw, bwords, bappr, lastAt, off, hidden } + stamps. Read by everyone signed in.

import { db, auth } from "./firebase-init.js";
import {
  collection, doc, getDocs, limit, query, setDoc, updateDoc, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { localDate, periodsOf } from "./study-time.js";

export const STUDY_BOARDS = "studyBoards";
/** The Word card levels, in the Word card's tab order, with what each counts and out of how many. */
export const WORD_BOARDS = Object.freeze([
  Object.freeze({ key: "wbw", name: "Word by Word", unit: "words", total: 77429 }),
  Object.freeze({ key: "root", name: "Root", unit: "roots", total: 1642 }),
  Object.freeze({ key: "family", name: "Family", unit: "words", total: 74122 }),
  Object.freeze({ key: "tasrif", name: "Taṣrīf", unit: "roots", total: 1642 }),
  Object.freeze({ key: "depth", name: "Depth", unit: "roots", total: 1642 }),
]);
export const SURAH_TOTAL = 114;
export const AYAH_TOTAL = 6236;
/** Profile pictures: non-living things only (the Owner, 19 Dec 2026). The Rules accept only these. */
export const PROFILE_ICONS = Object.freeze(["🌸", "🌷", "🌹", "🌺", "🌻", "🌼", "💐", "🪷", "🍀", "🌿", "🍃", "🍁",
  "🌳", "🌴", "🌵", "🌾", "🪴", "🌙", "⭐", "🌟", "☀️", "🌈", "❄️", "🌊", "⛰️", "🏝️", "💎", "📘", "📖", "🕌",
  "🏮", "🕯️", "⏳", "🧭", "🪐", "🌍", "🍎", "🍇", "🍊", "🫒"]);
export const BOARD_CREATE_FIELDS = Object.freeze(["uid", "userName", "country", "icon", "words", "appr", "bw", "bwords",
  "bappr", "lastAt", "off", "hidden", "schemaVersion", "createdAt", "updatedAt", "createdBy"]);
export const BOARD_UPDATE_FIELDS = Object.freeze(["userName", "country", "icon", "words", "appr", "bw", "bwords", "bappr",
  "lastAt", "off", "updatedAt"]);
/** Badges on every board, at these percentages. */
export const BADGES = Object.freeze([[100, "👑"], [75, "💎"], [50, "🥇"], [25, "🥈"], [10, "🥉"]]);
export const badgeFor = (pct) => (BADGES.find(([p]) => pct >= p) || [0, ""])[1];

const SENT_KEY = "mm_board_sent";
const GAP_MS = 5 * 60 * 1000;
const readJson = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const writeJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const clampInt = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));

/** An Approach's catalogue id, the same in every madrasah ("approach_05"), or "" for one a madrasah added itself. */
export function approachKey(trackable) {
  const id = trackable?.sourceTemplateId || trackable?.id || "";
  return /^approach_\d\d$/.test(id) ? id : "";
}

/**
 * Saves the signed-in learner's own counts. `words`: {wbw, root, family, tasrif, depth} (any of them);
 * `appr`: {approach_NN: {s, a}}. Quietly does nothing when the switch is off, nothing changed, or a save was made in the
 * last 5 minutes; a failure waits for the next count (I15: the counts themselves are on the person's own screens).
 */
export async function saveBoards({ words, appr } = {}) {
  const user = auth.currentUser;
  const prof = readJson("mm_study_profile");
  if (!user || !prof || prof.uid !== user.uid || !prof.ladder || !prof.userName) return;
  const sent = readJson(SENT_KEY);
  const mine = sent && sent.uid === user.uid ? sent : null;
  const nextWords = { ...(mine?.words || {}) };
  for (const b of WORD_BOARDS) if (words && words[b.key] != null) nextWords[b.key] = clampInt(words[b.key], b.total);
  const nextAppr = { ...(mine?.appr || {}) };
  for (const [k, v] of Object.entries(appr || {})) {
    if (/^approach_\d\d$/.test(k)) nextAppr[k] = { s: clampInt(v?.s, SURAH_TOTAL), a: clampInt(v?.a, AYAH_TOTAL) };
  }
  const week = periodsOf(localDate()).week;
  const head = { userName: prof.userName, country: prof.country || "", icon: PROFILE_ICONS.includes(prof.icon) ? prof.icon : "" };
  const same = mine && mine.bw === week && JSON.stringify([mine.words, mine.appr, mine.head]) === JSON.stringify([nextWords, nextAppr, head]);
  if (same || (mine && Date.now() - (mine.at || 0) < GAP_MS)) return;
  const bw = week;
  const bwords = mine?.bw === week ? mine.bwords : (mine ? mine.words : nextWords);
  const bappr = mine?.bw === week ? mine.bappr : (mine ? mine.appr : nextAppr);
  const body = { ...head, words: nextWords, appr: nextAppr, bw, bwords: bwords || {}, bappr: bappr || {}, lastAt: serverTimestamp(), off: false, updatedAt: serverTimestamp() };
  const ref = doc(db, STUDY_BOARDS, user.uid);
  try {
    if (mine?.made) await updateDoc(ref, body);
    else {
      await setDoc(ref, { uid: user.uid, ...body, hidden: false, schemaVersion: 1, createdAt: serverTimestamp(), createdBy: user.uid })
        .catch(async (err) => { if (err?.code === "permission-denied") await updateDoc(ref, body); else throw err; });
    }
  } catch (err) {
    console.warn("Knowledge boards: not saved this time", err?.code || err);
    return;
  }
  writeJson(SENT_KEY, { uid: user.uid, made: true, at: Date.now(), head, words: nextWords, appr: nextAppr, bw, bwords: body.bwords, bappr: body.bappr });
}

/** Takes the learner off the boards (the switch was turned off). */
export async function leaveBoards(uid) {
  const sent = readJson(SENT_KEY);
  if (!sent?.made || sent.uid !== uid) return;
  await updateDoc(doc(db, STUDY_BOARDS, uid), { off: true, updatedAt: serverTimestamp() });
  writeJson(SENT_KEY, null);
}

/** Every board entry that counts (hidden and switched-off ones left out). One read of the collection. */
export async function readBoards() {
  const snap = await getDocs(query(collection(db, STUDY_BOARDS), limit(2000)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((e) => !e.hidden && !e.off);
}

/** This week's gain: the count now less this week's starting count (0 when the entry has not been saved this week). */
export function gainOf(entry, get) {
  const week = periodsOf(localDate()).week;
  if (entry.bw !== week) return 0;
  return Math.max(0, (Number(get(entry)) || 0) - (Number(get({ words: entry.bwords, appr: entry.bappr })) || 0));
}
