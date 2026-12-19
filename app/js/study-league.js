// Weekly study leagues (the Owner, 18 Dec 2026: "Ladder: Show me a real competetive process for users" ... then, of the
// three designs shown, "Weekly leagues only"). "So race one another in good deeds" (al-Baqarah 2:148).
//
// How it works (Duolingo- and Brilliant-style leagues):
//   - Five leagues, from Mubtadi to Sabiq. Each week a learner is placed in a group of up to 20 in their league.
//   - Points: 1 a minute of real study (the recorder's counted time), at most 120 a day, +10 for a day of 15 minutes
//     or more. So at most 130 a day; leaving the app open does not win.
//   - The week runs Monday to Sunday (the learner's own clock). At their first study of the next week, the top 5 of
//     their group move up a league and, in a group of 10 or more, the bottom 3 move down. Everyone starts at 0.
//   - Only learners with a user name and "Show me in the weekly leagues" switched on take part. The email never shows.
//
// Loaded only by the recorder (study-time.js, after a send) and the Study time page. Not on any startup path.
//
//   studyLeague/{w-YYYY-MM-DD}/entries/{uid}   { uid, week, tier, group, gk, userName, country, icon, day, dayPts: {date: pts},
//                                              lastAt, lastMin, off, hidden } + stamps. Read by everyone signed in.
//   studyLeague/{w-YYYY-MM-DD}/groups/t{tier}  { last, count } the group being filled in that league this week.

import { db } from "./firebase-init.js";
import {
  collection, doc, getDoc, getDocs, query, where, runTransaction, updateDoc, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { STUDY_PROFILES, localDate, periodsOf, cacheProfile } from "./study-time.js";

export const STUDY_LEAGUE = "studyLeague";
export const LEAGUES = Object.freeze([
  Object.freeze({ icon: "🌱", name: "Mubtadi", means: "Beginner" }),
  Object.freeze({ icon: "📘", name: "Mujtahid", means: "Striving" }),
  Object.freeze({ icon: "⭐", name: "Muhsin", means: "Doing it well" }),
  Object.freeze({ icon: "🌙", name: "Mutqin", means: "Proficient" }),
  Object.freeze({ icon: "🏅", name: "Sabiq", means: "Foremost" }),
]);
export const TOP_TIER = LEAGUES.length - 1;
export const GROUP_SIZE = 20;
export const MOVE_UP = 5;
export const MOVE_DOWN = 3;
export const MIN_FOR_DOWN = 10;
export const DAY_CAP_MIN = 120;
export const STEADY_MIN = 15;
export const STEADY_BONUS = 10;
export const DAY_MAX = DAY_CAP_MIN + STEADY_BONUS;

/** Fields each write sends (tools/i18n-verify/study-time-rules.mjs compares them with the Rules). */
export const LEAGUE_ENTRY_CREATE_FIELDS = Object.freeze(["uid", "week", "tier", "group", "gk", "userName", "country", "icon", "day",
  "dayPts", "lastAt", "lastMin", "off", "hidden", "schemaVersion", "createdAt", "updatedAt", "createdBy"]);
export const LEAGUE_ENTRY_UPDATE_FIELDS = Object.freeze(["userName", "country", "icon", "day", "dayPts", "lastAt", "lastMin", "off",
  "updatedAt"]);
export const LEAGUE_GROUP_FIELDS = Object.freeze(["last", "count", "updatedAt"]);

const ENTRY_KEY = "mm_league_entry";

/** Points for one day's counted seconds. */
export function dayPoints(sec) {
  const m = Math.floor((sec || 0) / 60);
  return Math.min(m, DAY_CAP_MIN) + (m >= STEADY_MIN ? STEADY_BONUS : 0);
}
export const weekOf = (dateIso) => periodsOf(dateIso).week;
/** The Monday 00:00 (local) that starts `week`. */
export function weekStart(week) {
  const [y, m, d] = week.slice(2).split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function prevWeekOf(week) {
  const d = weekStart(week);
  d.setDate(d.getDate() - 7);
  return `w-${localDate(d)}`;
}
/** When `week` ends: the next Monday 00:00 (local). */
export function weekEnd(week) {
  const d = weekStart(week);
  d.setDate(d.getDate() + 7);
  return d;
}
export const groupKey = (tier, group) => `t${tier}g${group}`;
export const pointsOf = (entry) => Object.values(entry?.dayPts || {}).reduce((a, b) => a + (Number(b) || 0), 0);

/** The group's entries that count, best first (hidden and switched-off entries left out). */
export function standing(entries) {
  return entries.filter((e) => !e.hidden && !e.off)
    .map((e) => ({ ...e, points: pointsOf(e) }))
    .sort((a, b) => b.points - a.points || String(a.userName).localeCompare(String(b.userName)));
}

/** Where `uid` goes next week from `tier`, given their group's final entries. */
export function nextTier(tier, entries, uid) {
  const list = standing(entries);
  const i = list.findIndex((e) => e.uid === uid);
  if (i < 0) return tier;
  const rank = i + 1;
  if (rank <= MOVE_UP && tier < TOP_TIER && list[i].points > 0) return tier + 1;
  if (tier > 0 && list.length >= MIN_FOR_DOWN && rank > list.length - MOVE_DOWN) return tier - 1;
  return tier;
}

export async function groupEntries(week, tier, group) {
  const snap = await getDocs(query(collection(db, STUDY_LEAGUE, week, "entries"), where("gk", "==", groupKey(tier, group))));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
export const entryRef = (week, uid) => doc(db, STUDY_LEAGUE, week, "entries", uid);

function readCache(uid) {
  try { const c = JSON.parse(localStorage.getItem(ENTRY_KEY) || "null"); return c && c.uid === uid ? c : null; } catch { return null; }
}
function writeCache(c) { try { localStorage.setItem(ENTRY_KEY, JSON.stringify(c)); } catch {} }

/** Puts the person in this week's group of their league (moving them up or down from last week first). */
async function joinWeek(user, profile, week) {
  const uid = user.uid;
  let tier = Number.isInteger(profile.league) ? profile.league : 0;
  const prev = prevWeekOf(week);
  if (profile.leagueWeek === prev) {
    const mine = await getDoc(entryRef(prev, uid));
    if (mine.exists()) {
      const e = mine.data();
      tier = nextTier(e.tier, await groupEntries(prev, e.tier, e.group), uid);
    }
  }
  tier = Math.max(0, Math.min(TOP_TIER, tier));
  return runTransaction(db, async (tx) => {
    const gref = doc(db, STUDY_LEAGUE, week, "groups", `t${tier}`);
    const eref = entryRef(week, uid);
    const g = await tx.get(gref);
    const e = await tx.get(eref);
    if (e.exists()) return e.data();
    let last = 1;
    let count = 1;
    if (g.exists()) {
      const gd = g.data();
      if (gd.count < GROUP_SIZE) { last = gd.last; count = gd.count + 1; } else { last = gd.last + 1; count = 1; }
    }
    tx.set(gref, { last, count, updatedAt: serverTimestamp() });
    tx.update(doc(db, STUDY_PROFILES, uid), { league: tier, leagueWeek: week, updatedAt: serverTimestamp() });
    const data = {
      uid, week, tier, group: last, gk: groupKey(tier, last), userName: profile.userName, country: profile.country || "", icon: profile.icon || "",
      day: "", dayPts: {}, lastAt: serverTimestamp(), lastMin: 0, off: false, hidden: false,
      schemaVersion: 1, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), createdBy: uid,
    };
    tx.set(eref, data);
    return data;
  });
}

/**
 * Sends this device's points for `dates` ({date: counted seconds that day}) and "last seen" to the person's league
 * entries. Called by the recorder after each send; failures wait for the next send (the totals are kept locally).
 */
export async function syncLeague(user, profile, dates, lastMin) {
  if (!user || !profile?.ladder || !profile.userName) return;
  const uid = user.uid;
  const byWeek = new Map();
  for (const [date, sec] of Object.entries(dates)) {
    const w = weekOf(date);
    if (!byWeek.has(w)) byWeek.set(w, []);
    byWeek.get(w).push([date, dayPoints(sec)]);
  }
  const thisWeek = weekOf(localDate());
  for (const [week, days] of [...byWeek].sort()) {
    let c = readCache(uid);
    if (!c || c.week !== week) {
      if (week !== thisWeek) {
        // Last week's late counts: only to an entry that already exists.
        const snap = await getDoc(entryRef(week, uid));
        if (!snap.exists()) continue;
        c = { uid, week, sent: snap.data().dayPts || {} };
      } else {
        const snap = await getDoc(entryRef(week, uid));
        const data = snap.exists() ? snap.data() : await joinWeek(user, profile, week);
        c = { uid, week, sent: { ...(data.dayPts || {}) } };
        cacheProfile(uid, { ...profile, league: data.tier, leagueWeek: week });
      }
      if (week === thisWeek) writeCache(c);
    }
    for (const [date, pts] of days.sort()) {
      const best = Math.min(DAY_MAX, Math.max(pts, Number(c.sent[date]) || 0));
      const patch = {
        userName: profile.userName, country: profile.country || "", icon: profile.icon || "", day: date, [`dayPts.${date}`]: best,
        lastAt: serverTimestamp(), lastMin: Math.max(0, Math.min(1440, Math.round(lastMin || 0))), off: false,
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(entryRef(week, uid), patch);
      } catch {
        // Another device sent more for that day: take its figure and keep the higher one next time.
        const snap = await getDoc(entryRef(week, uid)).catch(() => null);
        if (snap?.exists()) c.sent = { ...(snap.data().dayPts || {}) };
        continue;
      }
      c.sent[date] = best;
    }
    if (week === thisWeek) writeCache(c);
  }
}

/** Takes this week's entry out of the leagues now (the switch was turned off). */
export async function leaveThisWeek(uid) {
  const ref = entryRef(weekOf(localDate()), uid);
  const snap = await getDoc(ref).catch(() => null);
  if (snap?.exists() && !snap.data().off) await updateDoc(ref, { off: true, updatedAt: serverTimestamp() });
}

// ---- country ------------------------------------------------------------------------------------------------------
/** Every country code the picker offers (ISO 3166-1 alpha-2). */
export const COUNTRY_CODES = Object.freeze(("AF AX AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW "
  + "BV BR IO BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE "
  + "SZ ET FK FO FJ FI FR GF PF TF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HM VA HN HK HU IS IN ID IR IQ IE IM IL "
  + "IT JM JP JE JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS "
  + "MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF "
  + "PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA GS SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC "
  + "TV UG UA AE GB US UM UY UZ VU VE VN VG VI WF EH YE ZM ZW XK").split(" "));

/** A first guess from the device's time zone, for the picker only (the learner chooses). "" when unsure. */
const TZ_COUNTRY = {
  Sydney: "AU", Melbourne: "AU", Brisbane: "AU", Perth: "AU", Adelaide: "AU", Hobart: "AU", Darwin: "AU", Canberra: "AU",
  Dhaka: "BD", Karachi: "PK", Kolkata: "IN", Calcutta: "IN", London: "GB", Dublin: "IE", Riyadh: "SA", Dubai: "AE",
  Qatar: "QA", Kuwait: "KW", Bahrain: "BH", Muscat: "OM", Baghdad: "IQ", Tehran: "IR", Kabul: "AF", Cairo: "EG",
  Istanbul: "TR", Amman: "JO", Beirut: "LB", Damascus: "SY", Jerusalem: "PS", Gaza: "PS", Hebron: "PS", Tripoli: "LY",
  Tunis: "TN", Algiers: "DZ", Casablanca: "MA", Khartoum: "SD", Mogadishu: "SO", Nairobi: "KE", Lagos: "NG",
  Johannesburg: "ZA", Kuala_Lumpur: "MY", Singapore: "SG", Jakarta: "ID", Makassar: "ID", Jayapura: "ID", Manila: "PH",
  Bangkok: "TH", Colombo: "LK", Kathmandu: "NP", Yangon: "MM", Maldives: "MV", Tashkent: "UZ", Almaty: "KZ",
  Bishkek: "KG", Dushanbe: "TJ", Baku: "AZ", Auckland: "NZ", Toronto: "CA", Vancouver: "CA", Edmonton: "CA",
  Winnipeg: "CA", Halifax: "CA", New_York: "US", Chicago: "US", Denver: "US", Los_Angeles: "US", Phoenix: "US",
  Anchorage: "US", Honolulu: "US", Paris: "FR", Berlin: "DE", Amsterdam: "NL", Brussels: "BE", Madrid: "ES",
  Rome: "IT", Stockholm: "SE", Oslo: "NO", Copenhagen: "DK", Vienna: "AT", Zurich: "CH", Sarajevo: "BA",
  Tirana: "AL", Moscow: "RU", Kazan: "RU", Shanghai: "CN", Hong_Kong: "HK", Tokyo: "JP", Seoul: "KR",
  Sao_Paulo: "BR", Buenos_Aires: "AR", Mexico_City: "MX",
};
export function guessCountry() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return TZ_COUNTRY[zone.split("/").pop()] || "";
  } catch { return ""; }
}
export function countryName(code, lang = "en") {
  if (!code) return "";
  try { return new Intl.DisplayNames([lang, "en"], { type: "region" }).of(code) || code; } catch { return code; }
}
export const flagOf = (code) => (/^[A-Z]{2}$/.test(code || "") ? String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0))) : "");
