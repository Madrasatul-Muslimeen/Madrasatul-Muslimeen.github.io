// J179: the Asma app's time is kept on the phone and added once to the signed-in person's Study time by the Study App's
// recorder. Run from the repo root with serve.js on :8080. Each --mutate=NAME must FAIL:
//   twice     what was sent is not marked         -> (c)
//   noabsorb  the recorder does not take it        -> (d)
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
};
const MUT = {
  twice: ["app/js/asma-time.js", "x.sent[date] = JSON.parse(JSON.stringify(day));", ""],
  noabsorb: ["app/js/study-time.js", "for (const [date, day] of takeAsmaTime()) addPending(uid, date, day);", ""],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await newContext(browser, { viewport: { width: 390, height: 844 } });
if (MUTATE) {
  const [file, a, b] = MUT[MUTATE];
  await ctx.route(`**/${file}*`, async (r) => { const s = fs.readFileSync(file, "utf8"); if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: s.split(a).join(b) }); });
}
try {
  const { page, errors } = await openPage(ctx, "/app/study-time.html");
  await page.waitForTimeout(1500);
  const r = await page.evaluate(async () => {
    const m = await import("./js/asma-time.js");
    localStorage.removeItem(m.ASMA_TIME_KEY);
    const now = new Date(), old = new Date(now - 90 * 864e5), week = new Date(now - 3 * 864e5);
    m.addAsmaTime(120, { now: old });
    m.addAsmaTime(60, { now: week });
    m.addAsmaTime(300, { now });
    m.addAsmaTime(30, { saver: true, now });
    const totals = m.asmaTimeTotals(now);
    const first = m.takeAsmaTime(), again = m.takeAsmaTime();
    m.addAsmaTime(15, { now });
    const more = m.takeAsmaTime();
    return { totals, first, again, more, key: m.ASMA_TIME_KEY };
  });
  check("(a) today, the last 7 days and all time, with a pruned old day still counted", r.totals.today === 330 && r.totals.week === 390 && r.totals.all === 510, JSON.stringify(r.totals));
  const today = r.first.at(-1)?.[1];
  check("(b) the first take has the Names time and the screen saver's, apart", r.first.length === 2 && today.sec.asma === 300 && today.sec.asmaSaver === 30, JSON.stringify(r.first));
  check("(c) nothing is taken twice; only new seconds are", r.again.length === 0 && r.more.length === 1 && r.more[0][1].sec.asma === 15 && !r.more[0][1].sec.asmaSaver, JSON.stringify([r.again, r.more]));
  await page.evaluate(async () => {
    const m = await import("./js/asma-time.js");
    localStorage.removeItem(m.ASMA_TIME_KEY);
    m.addAsmaTime(600);
    window.__stubWriteData = [];
    const s = await import("./js/study-time.js");
    await s.flushStudyTime();
    await s.flushStudyTime();
  });
  await page.waitForTimeout(800);
  const writes = await page.evaluate(() => (window.__stubWriteData || []).filter((x) => x.col === "studyTime"));
  check("(d) the Study App's recorder writes it to the person's day once, as Asma ul Husna", writes.filter((w) => JSON.stringify(w.data.sec || {}).includes("asma")).length === 1, JSON.stringify(writes));
  check("no page errors", errors.filter((e) => !/CERT/.test(e)).length === 0, errors.join("; "));
} catch (error) {
  check("run", false, error.stack || error.message);
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
