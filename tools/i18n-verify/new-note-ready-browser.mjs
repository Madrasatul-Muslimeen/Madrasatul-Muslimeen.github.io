// The Owner, 1 Jan 2027: "It takes ages to open the note when clicking from the ONE AYAH View. Optimise it."
// A Note page is kept ready out of sight (js/note-opener.js warmNewNote, journey-map.html `warm`), and the other Notes are read only once the new one is open.
//   node tools/i18n-verify/new-note-ready-browser.mjs [--time] [--mutate=NAME]     --time: only print how long a press takes (QR_BASE: another copy)
//   --mutate=nowarm  no page is kept ready       -> "the press opens the page kept ready" FAILS
//   --mutate=stale   the kept page is used for another person -> "another person" FAILS
//   --mutate=greedy  the other Notes are read beside the new Note -> "the other Notes are read after" FAILS
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";
const TIME = process.argv.includes("--time"), MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = { nowarm: ["js/note-opener.js", "  keepWarm = true;\n", "  return;\n"], stale: ["journey-map.html", "      return !!activeTenantId && !!selectedPersonId && ctx", "      return true || ctx"],
  greedy: ["journey-map.html", "        if (!offlineNow()) { await Promise.race([making", "        if (false) { await Promise.race([making"] };
if (MUTATE && !MUT[MUTATE]) throw new Error("unknown mutation");
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`  ${ok ? "PASS" : "FAIL"}  ${n} ${ok ? "" : JSON.stringify(d)}`); };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function start({ lang = "en", w = 1440, h = 800, pc = true, latencyMs = 250 } = {}) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width: w, height: h }, pcBlocks: pc, latencyMs, extraSeedJs: "window.__stubApplyBatches = true; window.__stubRecordTxData = true;" });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [f, a, b] = MUT[MUTATE], src = fs.readFileSync(`app/${f}`, "utf8"); if (!src.includes(a)) throw new Error("anchor moved"); await ctx.route(`**/app/${f}*`, (r) => r.fulfill({ status: 200, contentType: f.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8", body: src.replace(a, b) })); }
  const { page } = await openPage(ctx, "/app/quranrevival.html"); page.setDefaultTimeout(20000);
  await page.waitForFunction(() => document.getElementById("dock")?.getBoundingClientRect().height > 0); await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById("tabReadBtn").click());
  await page.waitForSelector(".ayah-quick-wrap .ayah-quick-btn", { state: "attached" });
  return { ctx, page };
}
const noteFrame = (page) => page.frames().find((f) => /journey-map\.html\?.*new=1/.test(f.url()));
const src = (page) => page.evaluate(() => document.querySelector("#noteOpener .no-frame")?.getAttribute("src") ?? "");
/** From the press to an editor that holds the āyah. */
async function press(page, sel = "[data-qm-note]") {
  return page.evaluate((q) => new Promise((done) => {
    const t0 = performance.now(); document.querySelector(q).click();
    const go = () => { const d = document.querySelector("#noteOpener:not([hidden]) .no-frame")?.contentDocument; const e = d?.querySelector("#notePane [data-edit-body]"); if (e && e.querySelector("[data-mmsa-ref]")) done(Math.round(performance.now() - t0)); else if (performance.now() - t0 > 20000) done(null); else setTimeout(go, 15); };
    go();
  }), sel);
}
const openMenu = (page) => page.evaluate(() => document.querySelector(".ayah-quick-wrap .ayah-quick-btn").click());
if (TIME) {
  for (const wait of [4500, 300]) { const { ctx, page } = await start(); await page.waitForTimeout(wait === 300 ? 0 : 3200); await openMenu(page); await page.waitForTimeout(wait === 300 ? 300 : 1500); console.log(`${wait === 300 ? "pressed at once" : "after settling in Read"}: ${await press(page)} ms`); await ctx.close(); }
  await browser.close(); process.exit(0);
}
async function main(lang, w, pc) {
  const at = `${lang} ${w}`, { ctx, page } = await start({ lang, w, pc });
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  if (!pc) check(`${at}: on a phone or tablet nothing is got ready until an āyah's menu is opened`, !(await src(page)));
  await openMenu(page);
  const ready = await page.waitForFunction(() => document.querySelector("#noteOpener .no-frame")?.contentDocument?.querySelector("#app")?.style.display === "block", null, { timeout: 8000 }).then(() => true, () => false);
  await page.waitForTimeout(900);
  const kept = await src(page), log = () => noteFrame(page)?.evaluate(() => (window.__fsLog || []).map((x) => (typeof x === "string" ? x : JSON.stringify(x))));
  check(`${at}: a page is ready, out of sight`, ready && /warm=1/.test(kept) && await page.evaluate(() => document.getElementById("noteOpener").hidden), kept);
  const before = (await log()) ?? [];
  check(`${at}: it has read no Note and made nothing`, !before.some((x) => /notes|noteRevisions|notePlacements|noteFolders/.test(x)), before.filter((x) => /note/i.test(x)).slice(0, 4));
  const ms = await press(page);
  check(`${at}: the press opens the page kept ready, ready to type with its āyah (${ms} ms, each answer 250 ms)`, ms !== null && ms < 2000 && (await src(page)) === kept, { ms, src: await src(page) });
  await page.waitForTimeout(1500);
  const later = (await log()) ?? [], iMade = later.findIndex((x) => /"txCommit"/.test(x)), iRead = later.findIndex((x) => /noteFolders/.test(x));
  check(`${at}: the other Notes are read after the new one is open`, iMade >= 0 && iRead > iMade, { iMade, iRead, log: later.slice(0, 12) });
  const f = noteFrame(page);
  check(`${at}: its title, its āyah once, its way back`, await f.evaluate(() => ({ t: document.querySelector("#notePane [data-edit-title]")?.value ?? "", n: document.querySelectorAll("#notePane [data-edit-body] [data-mmsa-ref]").length })).then((x) => /1:|১:|Fa|ফা|Bis/i.test(x.t) && x.n === 1 ? true : console.log(x)));
  await page.evaluate(() => document.querySelector("#noteOpener .no-close").click());
  await page.waitForFunction(() => document.getElementById("noteOpener").hidden);
  await page.waitForTimeout(3500);
  check(`${at}: closed, the next page is ready`, /warm=1/.test(await src(page)));
  // a second Note is another Note
  await openMenu(page); await page.waitForTimeout(200);
  const ms2 = await press(page, "[data-qm-note-add], [data-qm-note]");
  check(`${at}: the next Note opens as quickly (${ms2} ms)`, ms2 !== null && ms2 < 2000, ms2);
  await page.evaluate(() => document.querySelector("#noteOpener .no-close").click());
  await page.waitForFunction(() => /warm=1/.test(document.querySelector("#noteOpener .no-frame")?.getAttribute("src") ?? "") && document.getElementById("noteOpener").hidden && document.querySelector("#noteOpener .no-frame").contentDocument?.querySelector("#app")?.style.display === "block"); await page.waitForTimeout(1200);
  // another person chosen meanwhile: the kept page is not used
  await page.evaluate(() => { const k = "qr.sessionContext", c = JSON.parse(localStorage.getItem(k)); c.tenantId = "another"; localStorage.setItem(k, JSON.stringify(c)); });
  await page.evaluate(() => document.querySelector("[data-qm-note-add], [data-qm-note]").click()); await page.waitForTimeout(1500);
  check(`${at}: another person or madrasah since: the page is loaded afresh`, !/warm=1/.test(await src(page)), await src(page));
  check(`${at}: no page error`, !errors.length, errors);
  await ctx.close();
}
/** The server refuses the new Note at first: what is typed stays, and both are saved once it answers, the Note before its text. */
async function refused() {
  const { ctx, page } = await start({ w: 1024, pc: false });
  await openMenu(page);
  await page.waitForFunction(() => document.querySelector("#noteOpener .no-frame")?.contentDocument?.querySelector("#app")?.style.display === "block"); await page.waitForTimeout(900);
  await noteFrame(page).evaluate(() => { window.__stubFailTx = true; });
  check("refused: the Note is still there to write in", (await press(page)) !== null);
  await noteFrame(page).evaluate(() => { document.execCommand("insertText", false, "kept words"); });
  await page.waitForTimeout(3200);
  const f = noteFrame(page), has = async () => ({ ...(await f.evaluate(() => ({ text: document.querySelector("#notePane [data-edit-body]")?.textContent.includes("kept words"),
    log: (window.__stubWriteData || []).filter((x) => x.col === "noteRevisions").map((x) => JSON.stringify(x.data)) }))), said: await page.evaluate(() => document.querySelector("[data-no-msg]").textContent) });
  let n = await has();
  check("refused: the words stay, the window says they are not saved yet, and nothing went up", n.text && n.said === "Not saved yet — will try again" && !n.log.length, n);
  await page.evaluate(() => document.querySelector("#noteOpener .no-close").click()); await page.waitForTimeout(800);
  check("refused: ✕ does not close it without a word", await page.evaluate(() => !document.getElementById("noteOpener").hidden && /not saved yet/i.test(document.querySelector("[data-no-msg]").textContent)));
  await f.evaluate(() => { window.__stubFailTx = false; });
  await f.waitForFunction(() => (window.__stubWriteData || []).filter((x) => x.col === "noteRevisions").length >= 2, null, { timeout: 40000 }).catch(() => {});
  n = await has();
  check("refused: once the server answers, the Note is made by itself and then its words are saved", n.text && n.log.length >= 2 && !n.log[0].includes("kept words") && n.log.slice(1).some((x) => x.includes("kept words")), n);
  check("refused: the versions line follows", await f.evaluate(() => /Version \d of \d/.test(document.getElementById("notePane").innerText)), await f.evaluate(() => document.getElementById("notePane").innerText.slice(0, 200)));
  await ctx.close();
}
await Promise.all([main("en", 1440, true), main("bn", 390, false), refused()]);
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
