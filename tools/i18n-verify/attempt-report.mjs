// J196 (4): the pure weekly/monthly attempt report. Run from the repository root.
import { attemptReport } from "../../app/js/attempts.js";
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
}
const at = (y, m, d, h = 12) => ({ at: new Date(y, m - 1, d, h).toISOString() });
const chunks = [{ attempts: {
  "ayah:2:5::memorise": [at(2026, 12, 26), at(2026, 12, 26, 23), at(2026, 12, 25), at(2026, 12, 31)],
  "qword:2:5:1::learning": [at(2026, 12, 27), at(2026, 11, 30)],
  "dua:1::memorise": [at(2026, 12, 27)],
  "page:12::reading": [at(2027, 1, 1)],
} }, {}, null];
// 29 Dec 2026 is a Tuesday; a week starting Saturday (6) is 26 Dec - 1 Jan.
const w = attemptReport(chunks, { period: "week", now: new Date(2026, 11, 29, 9), weekStartsOn: 6 });
check("a week is seven days from its first day", w.rows.length === 7 && w.rows[0].from.getDate() === 26 && w.rows[6].from.getMonth() === 0, JSON.stringify(w.rows.map((r) => r.from.getDate())));
check("26 Dec counts two Approach attempts, 25 Dec (last week) is left out", w.rows[0].approaches === 2 && w.approaches === 4, `${w.rows[0].approaches} ${w.approaches}`);
check("a qword entry is a Word; a dua entry is not part of the report", w.words === 1 && w.rows[1].words === 1, String(w.words));
check("a Page attempt on 1 Jan is in this week", w.rows[6].approaches === 1);
const s = attemptReport(chunks, { period: "week", now: new Date(2026, 11, 29, 9), weekStartsOn: 0 });
check("weekStartsOn is honoured (Sunday: 27 Dec first)", s.rows[0].from.getDate() === 27, String(s.rows[0].from.getDate()));
const m = attemptReport(chunks, { period: "month", now: new Date(2026, 11, 29) });
check("December: 1-7, 8-14, 15-21, 22-31", m.rows.map((r) => `${r.from.getDate()}-${r.to.getDate()}`).join() === "1-7,8-14,15-21,22-31", m.rows.map((r) => `${r.from.getDate()}-${r.to.getDate()}`).join());
check("the month counts its own attempts only", m.approaches === 4 && m.words === 1, `${m.approaches} ${m.words}`);
const f = attemptReport([], { period: "month", now: new Date(2027, 1, 10) });
check("February has four weeks ending on the 28th", f.rows.length === 4 && f.rows[3].to.getDate() === 28, JSON.stringify(f.rows.map((r) => r.to.getDate())));
console.log(`\n==== Attempt report (J196): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
