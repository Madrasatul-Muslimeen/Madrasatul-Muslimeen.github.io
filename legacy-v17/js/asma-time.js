// J179 (the Owner, 28 Dec 2026: "b and both"): the Asma ul Husna app counts study time. It is kept on this phone, shown on
// the app's About page, and added to the person's account by the Study App's recorder (study-time.js) when they are signed
// in there on the same phone (same site, same storage). No sign-in and no Firebase here: this file imports nothing.
//
//   mm_asma_time = { days: { "YYYY-MM-DD": { sec: { asma, asmaSaver }, hours: { "0".."23": n } } },
//                    sent: the same shape, the part already added to an account, older: seconds pruned away }

export const ASMA_TIME_KEY = "mm_asma_time";
export const TICK_MS = 15000;
const IDLE_MS = 5 * 60 * 1000;
const KEEP_DAYS = 60;

const pad = (n) => String(n).padStart(2, "0");
const dayOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);

function read() {
  try {
    const x = JSON.parse(localStorage.getItem(ASMA_TIME_KEY) || "null");
    return { days: x?.days || {}, sent: x?.sent || {}, older: x?.older || 0 };
  } catch { return { days: {}, sent: {}, older: 0 }; }
}
function write(x) { try { localStorage.setItem(ASMA_TIME_KEY, JSON.stringify(x)); } catch { /* storage off or full */ } }

/** Days older than KEEP_DAYS are dropped; their seconds stay in the all-time total. */
function prune(x, today) {
  const limit = new Date(today);
  limit.setDate(limit.getDate() - KEEP_DAYS);
  for (const date of Object.keys(x.days)) {
    if (date >= dayOf(limit)) continue;
    x.older += sum(x.days[date].sec);
    delete x.days[date];
    delete x.sent[date];
  }
}

export function addAsmaTime(secs, { saver = false, now = new Date() } = {}) {
  if (!(secs > 0)) return;
  const x = read();
  const day = (x.days[dayOf(now)] ||= { sec: {}, hours: {} });
  const k = saver ? "asmaSaver" : "asma";
  const h = String(now.getHours());
  day.sec[k] = (day.sec[k] || 0) + secs;
  day.hours[h] = (day.hours[h] || 0) + secs;
  prune(x, now);
  write(x);
}

/** { today, week (the last 7 days, today included), all } in seconds, on this phone. */
export function asmaTimeTotals(now = new Date()) {
  const x = read();
  const from = new Date(now);
  from.setDate(from.getDate() - 6);
  let today = 0, week = 0, all = x.older;
  for (const [date, day] of Object.entries(x.days)) {
    const n = sum(day.sec);
    all += n;
    if (date >= dayOf(from)) week += n;
    if (date === dayOf(now)) today += n;
  }
  return { today, week, all };
}

/** What has not been added to an account yet, marked as added: [[date, { sec, hours }]]. A second call returns nothing. */
export function takeAsmaTime() {
  const x = read();
  const out = [];
  for (const [date, day] of Object.entries(x.days)) {
    const sent = x.sent[date] || { sec: {}, hours: {} };
    const diff = (part) => Object.fromEntries(Object.entries(day[part] || {}).map(([k, v]) => [k, v - (sent[part]?.[k] || 0)]).filter(([, v]) => v > 0));
    const sec = diff("sec"), hours = diff("hours");
    if (!Object.keys(sec).length) continue;
    out.push([date, { sec, hours }]);
    x.sent[date] = JSON.parse(JSON.stringify(day));
  }
  if (out.length) write(x);
  return out;
}

let started = false;
/** Counts while the page is in front and was touched in the last 5 minutes, or while the Asma screen saver runs. */
export function startAsmaTime() {
  if (started) return;
  started = true;
  let lastInput = Date.now(), lastTick = Date.now();
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart", "scroll", "input"]) {
    window.addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true, capture: true });
  }
  const tick = () => {
    const now = Date.now();
    const gap = Math.min(now - lastTick, TICK_MS * 2); // a sleeping phone does not count
    lastTick = now;
    const saver = !!document.getElementById("mmSaver");
    if (saver || now - lastInput <= IDLE_MS) addAsmaTime(Math.round(gap / 1000), { saver });
  };
  // The part of a tick already seen is kept when the page is left; time away is never counted.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") tick(); else lastTick = Date.now();
  });
  window.addEventListener("pagehide", () => { if (document.visibilityState === "visible") tick(); });
  setInterval(() => { if (document.visibilityState === "visible") tick(); }, TICK_MS);
}
