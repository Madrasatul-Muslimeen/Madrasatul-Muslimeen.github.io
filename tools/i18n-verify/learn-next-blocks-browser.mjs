// v16.74 (the Owner's 17 Dec phone screenshots): the four switches About, Vocabulary, Coverage, Word groups sit side by
// side in ONE row (.ln-blk-row), each open block's content below; every title word stays whole and the switches line up.
// QR B2 (the Owner's 5 Dec screenshots, via the MSA Architect): Learn next, WbW tab -- three blocks in this order:
// (1) the intro sentence "The words that occur most often come first…", moved to the top; (2) "You know N words = X% …
// First 10 … steps passed"; (3) the coverage grid. Each block has its own on/off switch. They start closed, except block 1,
// which starts open. The other tabs (Root, Family …) keep their open layout.
// Run from the repository root with serve.js on :8080. Every mutation (--mutate=NAME) must make the suite exit 1, by name:
//   allopen   every block starts open                         -> "starts with only About open" fails
//   swap      Vocabulary comes before About                   -> "four switches in order" fails
//   midword   the titles may break inside a word              -> "every title word is whole" fails
//   stacked   the switches stack in one column again          -> "one row, lined up" fails
//   smallrow  the block titles are 30px rows                  -> "a 44px row" fails
//   notoggle  the switch changes the switch but not the body  -> "a tap on Vocabulary opens it" fails
//   nokeep    a redraw (a step tapped) closes the grid again  -> "the grid stays open after a step is tapped" fails
//   noreset   reopening Learn next keeps the last choice      -> "reopened, it starts as before" fails
//   alltabs   the blocks also show on the Root tab            -> "the Root tab keeps its open layout" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const H = "app/quranrevival.html";
const MUT = {
  allopen: [H, "const LN_BLOCKS_START = { intro: true, badge: false, grid: false, groups: false };", "const LN_BLOCKS_START = { intro: true, badge: true, grid: true, groups: false };"],
  swap: [H, `["intro", t("About"), \`<p class="ln-note">\${escapeHtml(t("The words that occur most often come first. Learn these and you will meet them everywhere in the Qur'an."))}</p>\`],
                ["badge", t("Vocabulary"), vocabBadgeHtml()],`, `["badge", t("Vocabulary"), vocabBadgeHtml()],
                ["intro", t("About"), \`<p class="ln-note">\${escapeHtml(t("The words that occur most often come first. Learn these and you will meet them everywhere in the Qur'an."))}</p>\`],`],
  smallrow: [H, "width: 100%; min-width: 0; min-height: 44px; margin: 0;", "width: 100%; min-width: 0; min-height: 30px; height: 30px; margin: 0;"],
  midword: [H, "overflow-wrap: normal; word-break: keep-all; hyphens: manual; }", "overflow-wrap: anywhere; word-break: break-all; }"],
  stacked: [H, "grid-template-columns: repeat(4, minmax(0, 1fr)); align-items: stretch;", "grid-template-columns: 1fr; align-items: stretch;"],
  notoggle: [H, "const body = el.querySelector(`[data-ln-blk-body=\"${id}\"]`); if (body) body.hidden = !open;", "void 0;"],
  nokeep: [H, "const open = !!learnNextBlocks[id];\n        return `<button", "const open = !!LN_BLOCKS_START[id];\n        return `<button"],
  noreset: [H, "      learnNextBlocks = { ...LN_BLOCKS_START };\n", ""],
  alltabs: [H, "          ${isWbw\n            // QR B2", "          ${true\n            // QR B2"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const SHOTS = process.env.SHOTS || "";
const browser = await chromium.launch();

const openSheet = (P) => P.evaluate(() => document.getElementById("tabVocabularyBtn")?.click())
  .then(() => P.waitForFunction(() => { const s = document.getElementById("learnNextSheet"); return s && !s.hidden && s.querySelectorAll(".ln-row").length > 0; }, null, { timeout: 15000 }))
  .then(() => P.waitForTimeout(500));
const blocks = (P) => P.evaluate(() => {
  const sheet = document.getElementById("learnNextSheet"), sb = sheet.getBoundingClientRect();
  return [...sheet.querySelectorAll(".ln-blk-row [data-ln-blk-toggle]")].map((head) => {
    const id = head.dataset.lnBlkToggle, hb = head.getBoundingClientRect(), body = sheet.querySelector(`[data-ln-blk-body="${id}"]`), bb = body.getBoundingClientRect();
    const tEl = head.querySelector(".ln-blk-title"), cs = getComputedStyle(tEl), sw = head.querySelector(".ln-blk-switch").getBoundingClientRect();
    // A word is whole when it sits on one line: a Range over just that word gives one box per line it spans.
    const text = tEl.firstChild, words = [];
    if (text && text.nodeType === 3) for (const m of text.data.matchAll(/\S+/g)) {
      const r = document.createRange(); r.setStart(text, m.index); r.setEnd(text, m.index + m[0].length);
      const tops = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)));
      words.push({ w: m[0], lines: tops.size, fits: r.getBoundingClientRect().right <= hb.right + 1 && r.getBoundingClientRect().left >= hb.left - 1 });
    }
    return { id, open: bb.height > 0 && getComputedStyle(body).display !== "none", expanded: head.getAttribute("aria-expanded"), h: hb.height, top: hb.top, swTop: sw.top,
      inside: hb.left >= sb.left - 1 && hb.right <= sb.right + 1, title: tEl.textContent.trim(), words, face: [cs.fontSize, cs.fontWeight, cs.color].join("|") };
  });
});
const openIds = (l) => l.filter((b) => b.open).map((b) => b.id).join(",");
const tap = (P, id) => P.evaluate((i) => document.querySelector(`[data-ln-blk-toggle="${i}"]`).click(), id).then(() => P.waitForTimeout(150));

for (const [width, height] of [[320, 640], [390, 844], [800, 1000], [1280, 900]]) {
  for (const lang of ["en", "bn"]) {
    const tag = `${width} ${lang}`;
    let ctx;
    try {
      ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height } });
      if (MUTATE) {
        const [file, a, b] = MUT[MUTATE]; const src = fs.readFileSync(file, "utf8"); const n = src.split(a).length - 1;
        if (n < 1) throw new Error(`mutation anchor missing: ${MUTATE}`);
        await ctx.route(`**/${file}*`, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) }));
      }
      const { page: P } = await openPage(ctx, "/app/quranrevival.html");
      const errors = []; P.on("pageerror", (e) => errors.push(e.message));
      await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
      await P.waitForTimeout(1200);
      await openSheet(P);
      let b = await blocks(P);
      const firstAfterLevels = await P.evaluate(() => { const lv = document.querySelector("#learnNextSheet [data-ln-levels]"); return lv?.nextElementSibling?.classList.contains("ln-blk-row") ?? false; });
      check(`${tag}: the WbW tab has four switches in order -- About, Vocabulary, Coverage, Word groups -- in a row right under the tabs`, b.map((x) => x.id).join(",") === "intro,badge,grid,groups" && firstAfterLevels, `${b.map((x) => x.id)} rowFirst=${firstAfterLevels}`);
      check(`${tag}: the four switches are one row, lined up (same top, same height, each switch at the same height)`, b.length === 4 && new Set(b.map((x) => Math.round(x.top))).size === 1 && new Set(b.map((x) => Math.round(x.h))).size === 1 && new Set(b.map((x) => Math.round(x.swTop))).size === 1, b.map((x) => `${x.id} top ${Math.round(x.top)} h ${Math.round(x.h)} sw ${Math.round(x.swTop)}`).join(" / "));
      check(`${tag}: every title word is whole, on one line and inside its switch`, b.every((x) => x.words.length > 0 && x.words.every((w) => w.lines === 1 && w.fits)), b.flatMap((x) => x.words.filter((w) => w.lines !== 1 || !w.fits).map((w) => `${w.w}:${w.lines}${w.fits ? "" : " overflows"}`)).join(" "));
      check(`${tag}: it starts with only About open`, openIds(b) === "intro" && b[0]?.expanded === "true" && b[1]?.expanded === "false" && b[2]?.expanded === "false" && b[3]?.expanded === "false", openIds(b));
      const what = await P.evaluate(() => ({
        intro: !!document.querySelector('[data-ln-blk-body="intro"] .ln-note'), badge: !!document.querySelector('[data-ln-blk-body="badge"] [data-vocab-badge]'), grid: document.querySelectorAll('[data-ln-blk-body="grid"] [data-ln-tile]').length,
      }));
      check(`${tag}: each block holds its part (the sentence, the "You know …" badge, the step tiles)`, what.intro && what.badge && what.grid >= 9, JSON.stringify(what));
      check(`${tag}: one title face, each a 44px row inside the sheet`, new Set(b.map((x) => x.face)).size === 1 && b.every((x) => x.h >= 44 && x.inside), b.map((x) => `${x.id} ${Math.round(x.h)} ${x.face}`).join(" / "));
      if (lang === "bn") check(`${tag}: the titles are in Bangla`, b.map((x) => x.title).join("|") === "পরিচিতি|শব্দভান্ডার|কভারেজ|শব্দের দল", b.map((x) => x.title).join("|"));
      if (SHOTS) await P.screenshot({ path: `${SHOTS}/b2-${width}-${lang}-start.png` });
      await tap(P, "badge"); b = await blocks(P);
      check(`${tag}: a tap on Vocabulary opens it (About stays open: each block has its own switch)`, openIds(b) === "intro,badge" && b[1].expanded === "true", openIds(b));
      await tap(P, "intro"); b = await blocks(P);
      check(`${tag}: a tap on About closes it`, openIds(b) === "badge", openIds(b));
      await tap(P, "badge"); await tap(P, "grid"); b = await blocks(P);
      check(`${tag}: Vocabulary closes again and Coverage opens`, openIds(b) === "grid", openIds(b));
      await P.evaluate(() => document.querySelector('#learnNextSheet [data-ln-tile="25"]').click()); await P.waitForTimeout(600);
      b = await blocks(P);
      const pressed = await P.evaluate(() => document.querySelector('#learnNextSheet [data-ln-tile="25"]')?.getAttribute("aria-pressed"));
      check(`${tag}: the grid stays open after a step is tapped (the sheet redraws), and its switch still shows on`, openIds(b) === "grid" && b[2]?.expanded === "true" && pressed === "true", `${openIds(b)} switch=${b[2]?.expanded} pressed=${pressed}`);
      if (SHOTS) await P.screenshot({ path: `${SHOTS}/b2-${width}-${lang}-grid.png` });
      await P.evaluate(() => document.querySelector("#learnNextSheet [data-ln-back]").click()); await P.waitForTimeout(400);
      await openSheet(P); b = await blocks(P);
      check(`${tag}: reopened, it starts as before (only About open)`, openIds(b) === "intro", openIds(b));
      const root = await P.evaluate(async () => {
        const btn = document.querySelectorAll("#learnNextSheet [data-ln-level]")[1]; if (!btn) return null; // the tab after WbW (Root)
        btn.click(); await new Promise((r) => setTimeout(r, 800));
        const s = document.getElementById("learnNextSheet");
        return { blocks: s.querySelectorAll("[data-ln-blk], .ln-blk-row").length, note: s.querySelector(".ln-note")?.getBoundingClientRect().height > 0, tiles: s.querySelector(".ln-tiles")?.getBoundingClientRect().height > 0 };
      });
      check(`${tag}: the Root tab keeps its open layout (no blocks; the sentence and tiles show)`, !!root && root.blocks === 0 && root.note && root.tiles, JSON.stringify(root));
      check(`${tag}: no page errors`, errors.length === 0, errors.join(" | "));
    } catch (e) {
      check(`${tag}: the run finished`, false, e.message.split("\n")[0]);
    } finally { await ctx?.close().catch(() => {}); }
  }
}
await browser.close();
console.log(`\n==== QR B2, Learn next's WbW blocks: ${pass} passed, ${fail} failed${MUTATE ? ` (mutation ${MUTATE})` : ""} ====`);
process.exit(fail ? 1 : 0);
