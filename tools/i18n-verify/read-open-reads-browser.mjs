// The Architect, 4 Dec 2026 (load-speed contract, "Records: one chunk per surah"): every Read shows the Aʿūdhu block, whose words belong to surahs 2 and 3.
// Opening Read of ANY sūrah must read exactly that sūrah's lane + approvals chunk and the four totals, and nothing for the opening block's other sūrahs.
//   node tools/i18n-verify/read-open-reads-browser.mjs [--mutate=extrareads]   (repo root, a server on QR_BASE)
//   extrareads  the opening block's sūrahs are read too (the v15.56 behaviour) -> the "exactly that surah" checks FAIL
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`));
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = { extrareads: ["app/quranrevival.html", "if (!onPage.has(surahNum)) {", "if (false) {"] };
if (MUTATE && !MUT[MUTATE]) throw new Error("unknown mutation " + MUTATE);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const surah of [1, 2, 83]) {
  const ctx = await newContext(browser, { appLang: "en", viewport: { width: 390, height: 844 } });
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE]; const text = fs.readFileSync(file, "utf8");
    if (!text.includes(a)) throw new Error("mutation target missing: " + MUTATE);
    await ctx.route("**/app/quranrevival.html", (r) => r.fulfill({ status: 200, contentType: "text/html", body: text.split(a).join(b) }));
  }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForTimeout(800);
  if (!(await page.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) await page.click("#tabStudyBtn");
  await page.evaluate(() => { window.__fsLog = []; });
  // choose the sūrah first (Study tab's select), then open Read
  await page.evaluate((n) => { const sel = document.getElementById("surahSelect"); if (sel) { sel.value = String(n); sel.dispatchEvent(new Event("change", { bubbles: true })); } }, surah);
  await page.waitForTimeout(600);
  await page.evaluate(() => { window.__fsLog = []; });
  await page.click("#tabReadBtn");
  await page.waitForFunction(() => document.querySelector("#readView [data-word-occurrence]"), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const log = await page.evaluate(() => (window.__fsLog || []).filter((r) => /quranWord/.test(r.col || "")).map((r) => r.col));
  const lanes = log.filter((c) => /^quranWord(Progress|Approvals)$/.test(c));
  const totals = log.filter((c) => c === "quranWordTotals");
  check(`[surah ${surah}] opening Read reads exactly ONE sūrah's lane + approvals chunk (2 queries), nothing for the Aʿūdhu block's sūrahs 2 and 3`, lanes.length === 2 && lanes.includes("quranWordProgress") && lanes.includes("quranWordApprovals"), JSON.stringify(log));
  check(`[surah ${surah}] ...plus the level totals only (no other word-progress read)`, log.length === lanes.length + totals.length, JSON.stringify(log));
  const opening = await page.evaluate(() => document.querySelectorAll("[data-opening-block] [data-word-occurrence]").length);
  check(`[surah ${surah}] positive control: the Aʿūdhu block's words are on the page (so a skipped read is a real skip)`, opening > 0, String(opening));
  await ctx.close();
}
console.log(`\n==== Read open reads: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
await browser.close();
process.exit(fail ? 1 : 0);
