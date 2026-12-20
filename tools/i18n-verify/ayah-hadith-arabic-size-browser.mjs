// MSA · QR J151 point 5 (the Owner, 20 Dec 2026, the 3:2 Āyah card: "Enlarge Arabic text by 10%", circling the Related hadith's Arabic).
// The hadith's first Arabic line goes from 1.365rem to 1.5rem (x1.1). Only that line: the card's other Arabic was enlarged x1.3 on 14 Dec.
// At 320 / 390 / 768 / 1280px, English and Bangla, on 36:38 (it quotes Bukhari 3199, 4802, Muslim 159):
//   (a) the hadith line is 1.5 x the root font (24px) -- 10% over the old 21.84px;
//   (b) the allow, one fact changed (another text in the SAME row): the book label keeps its size (0.92rem);
//   (c) the larger line stays inside its row and the card (no sideways overflow), and each row is at least 40px tall.
// Run from the repo root, serve.js on :8080. --mutate=old (the old 1.365rem) must FAIL (a) by name.
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
};
const HTML = "app/quranrevival.html";
const MUT = { old: [".ayah-hadith-line { font-family: var(--quran-font, serif); font-size: 1.5rem;", ".ayah-hadith-line { font-family: var(--quran-font, serif); font-size: 1.365rem;"] };
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const width of [320, 390, 768, 1280]) for (const lang of ["en", "bn"]) {
  const tag = `[${lang} ${width}px]`;
  const ctx = await newContext(browser, { appLang: lang, viewport: { width, height: 860 } });
  try {
    await ctx.route("**/archive.org/**", (r) => r.abort());
    if (MUTATE) {
      const [a, b] = MUT[MUTATE];
      await ctx.route(`**/${HTML}*`, async (r) => { const s = fs.readFileSync(HTML, "utf8"); if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: s.split(a).join(b) }); });
    }
    const { page } = await openPage(ctx, "/app/quranrevival.html");
    const ev = (f, a) => page.evaluate(f, a);
    await ev(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((el) => el.remove()));
    if (!(await ev(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
    await page.click("#tabReadBtn"); await page.waitForTimeout(700);
    await ev(() => { const el = document.getElementById("surahSelect"); el.value = "36"; el.dispatchEvent(new Event("change", { bubbles: true })); });
    await page.waitForTimeout(1500);
    await ev(() => { const u = document.getElementById("unitTypeSelect"); u.value = "ayah"; u.dispatchEvent(new Event("change", { bubbles: true })); const el = document.getElementById("ayahSelect"); el.value = "38"; el.dispatchEvent(new Event("change", { bubbles: true })); });
    await page.waitForTimeout(900);
    await ev(() => document.querySelector('#readView [data-ayah-num-badge="36:38"]')?.click());
    await page.waitForSelector("[data-ayah-hadith-open] .ayah-hadith-line", { timeout: 10000 });
    const m = await ev(() => {
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const sheet = document.querySelector("[data-ayah-sheet]").getBoundingClientRect();
      return [...document.querySelectorAll("[data-ayah-hadith-open]")].map((b) => {
        const line = b.querySelector(".ayah-hadith-line"), ref = b.querySelector(".ayah-related-ref"), br = b.getBoundingClientRect(), lr = line?.getBoundingClientRect();
        return { line: line ? parseFloat(getComputedStyle(line).fontSize) / root : null, ref: parseFloat(getComputedStyle(ref).fontSize) / root, h: br.height,
          inside: !!lr && lr.left >= br.left - 0.5 && lr.right <= br.right + 0.5 && br.left >= sheet.left - 0.5 && br.right <= sheet.right + 0.5, sw: b.scrollWidth - b.clientWidth };
      });
    });
    const lines = m.filter((x) => x.line != null);
    check(`${tag} (a) the hadith's Arabic line is 1.5rem (10% over 1.365rem)`, lines.length > 0 && lines.every((x) => Math.abs(x.line - 1.5) < 0.01), JSON.stringify(lines.map((x) => x.line)));
    check(`${tag} (b) the book label in the same row keeps its 0.92rem`, m.length > 0 && m.every((x) => Math.abs(x.ref - 0.92) < 0.01), JSON.stringify(m.map((x) => x.ref)));
    check(`${tag} (c) the larger line stays inside its row and the card, rows at least 40px`, m.length > 0 && m.every((x) => x.inside && x.sw <= 1 && x.h >= 40), JSON.stringify(m));
  } catch (e) { check(`${tag} the run finished`, false, e.message); }
  await ctx.close().catch(() => {});
}
await browser.close();
console.log(`\nayah-hadith-arabic-size-browser${MUTATE ? ` --mutate=${MUTATE}` : ""}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
