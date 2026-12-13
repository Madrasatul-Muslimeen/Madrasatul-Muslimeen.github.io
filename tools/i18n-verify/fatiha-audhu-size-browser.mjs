// QR B1 (the Owner, 5 Dec 2026; the Architect OKed it 11 Dec 2026): on the Mushaf's page 1 (Al-Fātiḥah) the Aʿūdhu line between the sūrah banner and
// the Basmalah is AT MOST HALF its old size (5.6cqw -> 2.8cqw) and in the app's Qur'an font (var(--quran-font), the āyāt's font where the page's print
// glyphs have no Aʿūdhu letters). The line keeps its height, so the page keeps its 15 even lines.
//   paired allow (ONE fact different, the sūrah): At-Tawbah's lone Aʿūdhu line keeps 5.6cqw. Since v16.27 (the Owner, 13 Dec 2026)
//   every sūrah's opening line is in the Qur'an font, so At-Tawbah's is too.
// Widths 390, 800 (tablet), 1280; en and bn. Run from the repository root with serve.js on :8080.
//
// Mutations (each makes named checks FAIL):
//   --mutate=nosize     the half-size rule is gone
//   --mutate=nofont     the line goes back to Amiri
//   --mutate=allsurahs  the half-size rule forgets the sūrah (At-Tawbah shrinks too)
//   --mutate=squash     the half-size rule also halves the line's height
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SHOT = process.env.SHOT_DIR || "";
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name}${detail ? `\n        ${detail}` : ""}`); }
}
const RULE = '  .hifz-opening.solo[data-opening-surah="1"] { font-size: 2.8cqw; }';
const MUTATIONS = {
  nosize: ["app/quranrevival.html", RULE, ""],
  nofont: ["app/js/hifz-renderer.js", `lineEl.style.fontFamily = "var(--quran-font, 'QR Scheherazade', serif)";\n      lineEl.dataset.openingSurah`, `lineEl.style.fontFamily = "'Amiri','Traditional Arabic',serif";\n      lineEl.dataset.openingSurah`],
  allsurahs: ["app/quranrevival.html", RULE, "  .hifz-opening.solo { font-size: 2.8cqw; }"],
  squash: ["app/quranrevival.html", RULE, '  .hifz-opening.solo[data-opening-surah="1"] { font-size: 2.8cqw; height: 7.13cqw; }'],
};
if (MUTATE && !MUTATIONS[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function start({ lang, width }) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height: width >= 768 ? 1100 : 844 } });
  await ctx.route("**/gtaf_bangla_timestamps.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUTATIONS[MUTATE];
    const body = fs.readFileSync(file, "utf8");
    const n = body.split(a).length - 1;
    if (n !== 1) throw new Error(`mutation anchor found ${n} times (want 1): ${a}`);
    const glob = file.endsWith(".js") ? "**/app/js/hifz-renderer.js*" : "**/app/quranrevival.html*";
    await ctx.route(glob, (r) => r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8", body: body.replace(a, b) }));
  }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  return { ctx, page, errors };
}
const setSelect = (page, id, v) => page.evaluate(([i, val]) => { const s = document.getElementById(i); s.value = String(val); s.dispatchEvent(new Event("change", { bubbles: true })); }, [id, v]);
async function enterRead(page) {
  const reading = await page.evaluate(() => !document.getElementById("readView").hidden && getComputedStyle(document.getElementById("readView")).display !== "none");
  if (reading) return;
  const reachable = await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; });
  if (!reachable) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(500);
}
async function openMushaf(page, surah) {
  await enterRead(page);
  await setSelect(page, "surahSelect", surah); await page.waitForTimeout(1200);
  await setSelect(page, "unitTypeSelect", "surah"); await page.waitForTimeout(400);
  await page.evaluate(() => { const m = document.getElementById("mushafToggle"); if (m && !m.checked) { m.checked = true; m.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForFunction((s) => !!document.querySelector(`#pageViewContainer .hifz-page .hifz-opening[data-opening-surah="${s}"]`), surah, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}
const facts = (page, surah) => page.evaluate((s) => {
  const o = document.querySelector(`#pageViewContainer .hifz-opening[data-opening-surah="${s}"]`);
  if (!o) return null;
  const pg = o.closest(".hifz-page");
  const a = o.querySelector(".hifz-opening-audhu");
  const lines = [...pg.querySelectorAll(".hifz-line")];
  const text = lines.filter((l) => !l.classList.contains("hifz-surah-header") && !l.classList.contains("hifz-opening") && !l.classList.contains("hifz-basmallah"));
  const ob = o.getBoundingClientRect(), ab = a.getBoundingClientRect();
  return {
    fs: parseFloat(getComputedStyle(o).fontSize), ff: getComputedStyle(o).fontFamily, aff: getComputedStyle(a).fontFamily,
    cq: o.parentElement ? null : null, pageW: pg.getBoundingClientRect().width, containerW: parseFloat(getComputedStyle(o).fontSize) / 0.028,
    h: ob.height, textH: text.length ? text[0].getBoundingClientRect().height : 0, lines: lines.length,
    inside: ab.left >= ob.left - 1 && ab.right <= ob.right + 1 && ab.top >= ob.top - 1 && ab.bottom <= ob.bottom + 1, aw: ab.width,
    fontOk: document.fonts.check(`16px "QR Scheherazade"`, "أعوذ"),
  };
}, surah);

for (const width of [390, 800, 1280]) {
  for (const lang of ["en", "bn"]) {
    const tag = `[${lang} ${width}]`;
    const { ctx, page, errors } = await start({ lang, width });
    await openMushaf(page, 9);
    const t9 = await facts(page, 9);
    await openMushaf(page, 1);
    const f = await facts(page, 1);
    check(`${tag} precondition: Al-Fātiḥah's page drew its Aʿūdhu line`, !!f, String(f));
    // the paired allow tells the old size: At-Tawbah's line is the same .hifz-opening.solo at 5.6cqw
    check(`${tag} paired allow: At-Tawbah's lone Aʿūdhu line keeps its size, in the Qur'an font too`, !!t9 && /QR Scheherazade/.test(t9.ff) && !!f && t9.fs > 1.9 * f.fs, JSON.stringify({ t9: t9 && { fs: t9.fs, ff: t9.ff }, f1: f && f.fs }));
    check(`${tag} Al-Fātiḥah's Aʿūdhu is at most HALF its old size (At-Tawbah's, same page width)`, !!f && !!t9 && f.fs <= t9.fs / 2 + 0.05, JSON.stringify({ f1: f?.fs, t9: t9?.fs }));
    check(`${tag} Al-Fātiḥah's Aʿūdhu is in the app's Qur'an font (QR Scheherazade), not Amiri`, !!f && /QR Scheherazade/.test(f.aff) && !/Amiri/.test(f.aff.split(",")[0]), f?.aff);
    check(`${tag} the line keeps a text line's height (the page keeps its even lines)`, !!f && f.textH > 0 && Math.abs(f.h - f.textH) <= 1, JSON.stringify({ h: f?.h, textH: f?.textH }));
    check(`${tag} the Aʿūdhu words sit wholly inside their line`, !!f && f.inside && f.aw > 20, JSON.stringify(f));
    if (SHOT) { const pg = await page.$("#pageViewContainer .hifz-page"); if (pg) await pg.screenshot({ path: `${SHOT}/b1-${lang}-${width}.png` }); }
    const sw = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    check(`${tag} no sideways scroll`, sw.sw <= sw.iw + 1, JSON.stringify(sw));
    const real = errors.filter((e) => !/Failed to load resource|ERR_(TUNNEL_CONNECTION_FAILED|CERT_AUTHORITY_INVALID|FAILED)/.test(e));
    check(`${tag} no page errors`, real.length === 0, real.join("; "));
    await ctx.close();
  }
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
