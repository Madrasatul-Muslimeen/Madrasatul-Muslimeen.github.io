// THE SOUND / HIGHLIGHT / SCROLL AUDITOR (the Owner, 3 Dec 2026: "this took me 30 minutes to explain; find a way to check these issues yourself").
// It plays Sūrah al-Wāqiʿah from the REAL page, the way a reader does (Study options ▸ Listening ▸ ▶), with the REAL 13 MB recording, and every 50 ms writes down
//   (1) what is SOUNDING: which file is playing and where its clock is, turned into a block by the recording's own times (Aʿūdhu, Basmalah, āyah N);
//   (2) what the PAGE SHOWS: the lit opening block, the lit āyah row, the current āyah, and which block sits in the middle of the screen;
// and fails when the two disagree for more than a short, named tolerance (LAG_MS around each change), or when the order of what sounds is wrong.
// Run from the repository root against a Range-capable server:  QR_BASE=http://localhost:8081 node tools/i18n-verify/sync-audit-browser.mjs [--mutate=NAME] [--dump]
//   --dump   print the whole timeline (what the Owner would otherwise have to write down)
//   --mutate=firstcopy  the first copy of an opening block in the page is lit (a hidden one: the Owner's bug) -> "on screen" FAILS
//   --mutate=noscroll   the opening blocks are lit but the page never scrolls to them                         -> "on screen" FAILS
//   --mutate=litearly   the Basmalah is lit 1.2 s before Aʿūdhu ends                                          -> "lit opening block follows the sound" FAILS
//   --only=N            run only the Nth reader set-up (0, 1, 2)
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const DUMP = process.argv.includes("--dump");
const LAG_MS = 450; // how far a visible change may trail or lead the sound's own change (the speaker's output delay, the scroll, a 50 ms sample)
const FILE = "app/quranrevival.html", AP = "app/js/audio-player.js";
const MUT = {
  firstcopy: [FILE, ".filter((e) => e.getClientRects().length > 0);\n      return all.find((e) => e.closest(", ";\n      return all[0] ?? all.find((e) => e.closest("], // the first copy in the page (a hidden one), the Owner's bug
  noscroll: [FILE, "if (el) { el.classList.add(\"opening-now-playing\"); el.scrollIntoView?.({ block: \"center\", behavior: \"smooth\" }); }", "if (el) { el.classList.add(\"opening-now-playing\"); }"],
  litearly: [AP, "{ fromMs: own.audhuSpan.fromMs, toMs: own.audhuSpan.toMs, onStart:", "{ fromMs: own.audhuSpan.fromMs, toMs: 2200, onStart:"], // the Basmalah is lit while Aʿūdhu still sounds
};
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const silent = (() => { const n = 24000, b = Buffer.alloc(44 + n * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40); return b; })(); // 3 s of silence stands in for a translation's per-āyah clip (the sandbox cannot reach archive.org)
const ts = JSON.parse(fs.readFileSync("tools/quran-data-pull/output/waqiah-timestamps.json", "utf8"))["56"]; // the recording's own āyah times
const WAQ = { audhu: [0, 3440], basmalah: [3440, 9200] };
/** The block that is SOUNDING, from the file and the clock. */
function soundingBlock(src, t) {
  if (/waqiah\\.webm/.test(src) || /waqiah\.webm/.test(src)) {
    const ms = t * 1000;
    if (ms < WAQ.audhu[1]) return "opening:taawwudh";
    if (ms < WAQ.basmalah[1]) return "opening:basmalah";
    const e = ts.find((x) => ms >= x.timestamp_from && ms < x.timestamp_to);
    return e ? `ayah:${e.verse_key.split(":")[1]}` : null;
  }
  const m = /\/056(\d{3})\.mp3/.exec(src) || /\/(\d{3})(\d{3})\.mp3/.exec(src);
  if (m) return `ayah:${Number(m[m.length - 1])}`;
  return null;
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function runConfig(name, { order, ayahs = 3, view = "options" }) {
  const ctx = await newContext(browser, { banner: false, viewport: { width: 390, height: 844 } });
  await ctx.route("**/archive.org/**", (r) => r.fulfill({ status: 200, contentType: "audio/wav", body: silent, headers: { "access-control-allow-origin": "*" } }));
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "application/javascript", body: src.split(a).join(b) }); }); }
  await ctx.addInitScript(() => { window.__aud = []; const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (!window.__aud.includes(this)) window.__aud.push(this); return pl.apply(this, arguments); }; });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  page.on("dialog", (d) => d.dismiss().catch(() => {}));
  await page.waitForTimeout(700);
  if (!(await page.evaluate(() => (document.getElementById("tabStudyOptionsBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabStudyOptionsBtn"); await page.waitForTimeout(200);
  await page.selectOption("#surahSelect", "56"); await page.waitForTimeout(800);
  for (const id of ["ar", "bn", "en_ibraheemwalk", "en_kevanbrighting", "waqiah"]) { const b = `.drill-reciter-check[value="${id}"]`; if (await page.$(b) && await page.isChecked(b)) await page.uncheck(b); }
  for (const id of order) await page.check(`.drill-reciter-check[value="${id}"]`); // ticked in this order, the way a reader ticks them
  await page.selectOption("#unitTypeSelect", "surah").catch(() => {});
  await page.evaluate((n) => { const f = document.getElementById("rangeFromSelect") || document.getElementById("rangeFrom"), t = document.getElementById("rangeToSelect") || document.getElementById("rangeTo"); if (f) { f.value = "1"; f.dispatchEvent(new Event("change", { bubbles: true })); } if (t) { t.value = String(n); t.dispatchEvent(new Event("change", { bubbles: true })); } }, ayahs);
  await page.waitForTimeout(400);
  // the page's own trace, written every 50 ms in the page itself
  await page.evaluate(() => {
    window.__tr = []; const t0 = performance.now();
    const keyOf = (el) => el?.dataset?.openingBlock ? `opening:${el.dataset.openingBlock}` : el?.dataset?.meaningKey ? `ayah:${el.dataset.meaningKey.split(":")[1]}` : el?.dataset?.ayah ? `ayah:${el.dataset.ayah}` : null;
    const shown = (list) => [...list].find((e) => e.getClientRects().length > 0) ?? null; // the copy a reader can SEE (the page keeps hidden copies too)
    window.__iv = setInterval(() => {
      const a = window.__aud.find((x) => !x.paused && x.currentSrc && !/^data:/.test(x.currentSrc)) ?? window.__aud.find((x) => !x.paused);
      const lits = [...document.querySelectorAll(".opening-now-playing")], lit = shown(lits) ?? lits[0] ?? null, row = shown(document.querySelectorAll(".meaning-ayah.now-playing, .page-flow-ayah.now-playing"));
      const mid = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest?.("[data-opening-block], .meaning-ayah, .page-flow-ayah");
      const area = (document.getElementById("pageViewContainer") ?? document.body).getBoundingClientRect();
      const top = Math.max(area.top, 0), bottom = Math.min(area.bottom, innerHeight - 90); // the text area: below the bars, above the bottom tabs
      const vis = (el) => { if (!el || !el.getClientRects().length) return 0; const r = el.getBoundingClientRect(); const h = Math.max(0, Math.min(r.bottom, bottom) - Math.max(r.top, top)); return Math.round(100 * h / Math.max(1, Math.min(r.height, bottom - top))); };

      window.__tr.push({ t: Math.round(performance.now() - t0), src: a ? a.currentSrc : "", ct: a ? a.currentTime : -1, lit: keyOf(lit), row: keyOf(row), cur: document.getElementById("ayahSelect")?.value ?? null, mid: keyOf(mid), litVis: vis(lit), rowVis: vis(row), sy: Math.round(document.scrollingElement.scrollTop), pv: Math.round(document.getElementById("pageViewContainer")?.scrollTop ?? 0) });
    }, 50);
  });
  if (view === "read") {
    await page.evaluate(() => document.getElementById("tabReadBtn")?.click()); await page.waitForTimeout(900); // the Read view, with the Read bar
    await page.evaluate(() => { const b = document.getElementById("readOnCheck"); if (b && !b.checked) b.click(); }); await page.waitForTimeout(700);
    await page.evaluate(() => document.getElementById("readPlayBtn").click());
  } else await page.click("#drillPlayBtn");
  await page.waitForFunction((n) => window.__tr.some((x) => /056003|056002/.test(x.src) || x.ct > 20), null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(ayahs > 2 ? 9000 : 2000);
  const tr = await page.evaluate(() => { clearInterval(window.__iv); return window.__tr; });
  await ctx.close();
  return tr;
}
/** Compares what sounds with what is lit, sample by sample; a mismatch is allowed only within LAG_MS of a change in the sound. */
function judge(name, tr) {
  const rows = tr.filter((x) => x.src).map((x) => ({ ...x, snd: soundingBlock(x.src, x.ct) }));
  const changes = []; for (let i = 1; i < rows.length; i++) if (rows[i].snd !== rows[i - 1].snd) changes.push(rows[i].t);
  const near = (t) => changes.some((c) => Math.abs(t - c) <= LAG_MS);
  const lit = rows.filter((x) => x.snd?.startsWith("opening:") && x.lit !== x.snd && !near(x.t));
  const ayahRow = rows.filter((x) => x.snd?.startsWith("ayah:") && x.row && x.row !== x.snd && !near(x.t));
  const openingStillLit = rows.filter((x) => x.snd?.startsWith("ayah:") && x.lit && !near(x.t));
  // the sounding block must be ON SCREEN (at least a quarter of it in the text area), whichever of the lit opening block / lit āyah row stands for it
  const mid = rows.filter((x) => x.snd && !near(x.t) && (x.snd.startsWith("opening:") ? (x.litVis ?? 0) < 25 : (x.rowVis ?? 0) < 25));
  // order of what sounds: the Arabic recording first, in every āyah, before any translation clip of that āyah
  const seq = []; for (const x of rows) if (x.snd && seq[seq.length - 1] !== (/waqiah/.test(x.src) ? `W:${x.snd}` : `T:${x.snd}`)) seq.push(/waqiah/.test(x.src) ? `W:${x.snd}` : `T:${x.snd}`);
  return { rows, lit, ayahRow, openingStillLit, mid, seq };
}
const CONFIGS = [
  ["Read bar: Waqiah only", { order: ["waqiah"], view: "read" }],
  ["Read bar: Waqiah + English (Waqiah ticked last)", { order: ["en_ibraheemwalk", "waqiah"], view: "read" }],
  ["Read bar: Waqiah + English + Bangla", { order: ["waqiah", "en_ibraheemwalk", "bn"], view: "read" }],
];
const ONLY = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7);
for (const [name, cfg] of CONFIGS.filter((_, i) => ONLY === "" || Number(ONLY) === i)) {
  const tr = await runConfig(name, cfg);
  const j = judge(name, tr);
  if (DUMP) { let last = ""; for (const x of j.rows) { const k = `${x.snd}|${x.lit}|${x.row}|${Math.round((x.litVis ?? -1) / 25)}|${Math.round((x.rowVis ?? -1) / 25)}`; if (k !== last) { console.log(`   ${String(x.t).padStart(6)}ms  ${(/waqiah/.test(x.src) ? "W" : "T")}@${x.ct.toFixed(2).padStart(5)}  sounding=${x.snd}  openingLit=${x.lit}(${x.litVis}%)  ayahLit=${x.row}(${x.rowVis}%)  scrollY=${x.sy}/${x.pv}`); last = k; } } }
  const sample = (a) => a.slice(0, 3).map((x) => `${x.t}ms ${x.snd} but lit=${x.lit} row=${x.row} visible=${x.litVis}/${x.rowVis}%`).join(" | ");
  check(`${name}: the page was heard and traced (${j.rows.length} samples)`, j.rows.length > 20);
  check(`${name}: the lit opening block follows the sound (Aʿūdhu while Aʿūdhu, Basmalah while the Basmalah)`, j.lit.length === 0, `${j.lit.length} samples, first: ${sample(j.lit)}`);
  check(`${name}: no opening block stays lit once āyah 1 has begun`, j.openingStillLit.length === 0, `${j.openingStillLit.length} samples, first: ${sample(j.openingStillLit)}`);
  check(`${name}: the lit āyah row is the āyah that sounds`, j.ayahRow.length === 0, `${j.ayahRow.length} samples, first: ${sample(j.ayahRow)}`);
  check(`${name}: the block that sounds is on screen (at least a quarter of it visible)`, j.mid.length === 0, `${j.mid.length} samples, first: ${sample(j.mid)}`);
  const firstAyah1 = j.seq.findIndex((s) => /ayah:1$/.test(s));
  check(`${name}: āyah 1's Arabic (the recording) sounds BEFORE any translation of āyah 1`, firstAyah1 >= 0 && j.seq[firstAyah1].startsWith("W:"), `sequence: ${j.seq.slice(0, 8).join(" > ")}`);
}
await browser.close();
console.log(`\n==== Sound / highlight / scroll audit (3 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
