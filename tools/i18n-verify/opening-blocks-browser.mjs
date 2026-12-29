// The Owner, 30 Nov 2026 (QR Lead 47L): Aʿūdhu billāh and the Basmalah as blocks at the start of every sūrah, in the Reading view (one āyah and a whole
// sūrah) and in the Mushaf. Real pages, the real renderer, the real Mushaf layout and fonts. Run from the repository root with the dev server up.
//   node tools/i18n-verify/opening-blocks-browser.mjs [--mutate=NAME]
//   --mutate=noblocks    the Reading view draws no opening blocks                           -> "2:1 has both blocks" FAILS
//   --mutate=tawbah      At-Tawbah is given the Basmalah block                              -> "9:1 has Aʿūdhu alone" FAILS
//   --mutate=fatiha      Al-Fātiḥah is given a second Basmalah block                        -> "1:1 ... not twice" FAILS
//   --mutate=notr        the blocks ignore the translation choice                           -> "the blocks follow the translation choice" FAILS
//   --mutate=nowbw       the blocks never draw word tiles                                   -> "the blocks draw word tiles and roots" FAILS
//   --mutate=later       the blocks are drawn before every āyah, not only āyah 1             -> "an āyah after the first has no blocks" FAILS
//   --mutate=endmarker   the Basmalah block shows 1:1's āyah-end number with Tajweed on  -> "with Tajweed on the Basmalah block carries no āyah-end number" FAILS
//   --mutate=mushaf      the Mushaf draws no opening line                                   -> "the Mushaf's opening line" FAILS
//   --mutate=column      the opening band stacks its lines (one above the other)            -> "side by side ... Aʿūdhu on the right" FAILS
//   --mutate=tight       the band's lines go back to 1em tall (harakāt cut by the border)  -> "room for its harakāt" FAILS
//   --mutate=noframe     the opening band loses its gold border                             -> "one framed band inside its line" FAILS
//   --mutate=noorn       the Mushaf draws no ۞ between Aʿūdhu and the Basmalah              -> "one framed band inside its line" FAILS
import { chromium, newContext, openPage, goReadOn } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  noblocks: ["app/quranrevival.html", "      const blocks = view ? openingBlocksHtml(surahNum, view) : \"\";", "      const blocks = \"\";"],
  tawbah: ["app/js/opening-blocks.js", "return n === 1 || n === 9 ?", "return n === 1 ?"],
  fatiha: ["app/js/opening-blocks.js", "return n === 1 || n === 9 ?", "return n === 9 ?"],
  notr: ["app/quranrevival.html", "{ tajweedOn: view.tajweedOn, langs: view.langs, wbwLangs", "{ tajweedOn: view.tajweedOn, langs: [], wbwLangs"],
  nowbw: ["app/quranrevival.html", "...(view.panels.includes(\"wordByWord\") ? [\"wordByWord\"] : [])", "...[]"],
  later: ["app/quranrevival.html", "      if (ayahNum !== 1) return \"\";\n      const blocks", "      const blocks"],
  endmarker: ["app/js/opening-blocks.js", "مِ\",\n \"translations\"", "مِ <span class=end>١</span>\",\n \"translations\""],
  mushaf: ["app/js/opening-blocks.js", "export function withOpeningMushafLines(lines) {", "export function withOpeningMushafLines(lines) {\n  return lines;"],
  column: ["app/quranrevival.html", "display: inline-flex; flex-direction: row; justify-content: center; align-items: center; gap: 2.2cqw;", "display: inline-flex; flex-direction: column; justify-content: center; align-items: center; gap: 2.2cqw;"],
  tight: ["app/quranrevival.html", "white-space: nowrap; line-height: 2.1; }", "white-space: nowrap; line-height: 1; }"],
  noframe: ["app/quranrevival.html", "border: 1px solid #c9a24b; border-radius: 12px;", "border: 0; border-radius: 12px;"],
  noorn: ["app/js/hifz-renderer.js", "        band.appendChild(orn);\n", ""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const sleep = (p, ms) => p.waitForTimeout(ms);
const REAL = fs.readFileSync("mushaf/mushaf-madani-v2.json");
const MUSHAF_JSON_URL = "https://raw.githubusercontent.com/Madrasatul-Muslimeen/Madrasatul-Muslimeen.github.io/main/mushaf/mushaf-madani-v2.json";
const MUSHAF_FONT_BASE = "https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/";
const SURAH_HEADER_FONT_URL = "https://raw.githubusercontent.com/Madrasatul-Muslimeen/Madrasatul-Muslimeen.github.io/main/mushaf/QCF_SurahHeader_COLOR-Regular.woff2";
const setSel = (page, id, v) => page.evaluate(([i, val]) => { const s = document.getElementById(i); s.value = val; s.dispatchEvent(new Event("change", { bubbles: true })); }, [id, v]);
const setTick = (page, id, on) => page.evaluate(([i, v]) => { const c = document.getElementById(i); if (c.checked !== v) { c.checked = v; c.dispatchEvent(new Event("change", { bubbles: true })); } }, [id, on]);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function open(width, withMushaf = false) {
  const ctx = await newContext(browser, { banner: false, viewport: { width, height: 1000 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (withMushaf) {
    await ctx.route(MUSHAF_JSON_URL, (r) => r.fulfill({ status: 200, contentType: "application/json", body: REAL }));
    await ctx.route(`${MUSHAF_FONT_BASE}**`, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ status: 200, contentType: "font/woff2", body: fs.readFileSync("mushaf/fonts/" + f) }); });
    await ctx.route(SURAH_HEADER_FONT_URL, (r) => r.fulfill({ status: 200, contentType: "font/woff2", body: fs.readFileSync("mushaf/QCF_SurahHeader_COLOR-Regular.woff2") }));
  }
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html" : "application/javascript", body: src.split(a).join(b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await sleep(page, 500);
  if (!(await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await sleep(page, 150); }
  await page.click("#tabReadBtn"); await sleep(page, 500);
  return { ctx, page, errs };
}
const goAyah = async (page, s, a) => { await setSel(page, "surahSelect", String(s)); await sleep(page, 1200); await setSel(page, "unitTypeSelect", "ayah"); await sleep(page, 600); await setSel(page, "ayahSelect", String(a)); await sleep(page, 900); };
const blocks = (page) => page.evaluate(() => [...document.querySelectorAll("#readView [data-opening-block], #ayahPanels [data-opening-block]")].map((b) => ({
  id: b.dataset.openingBlock, title: b.querySelector(".opening-block-title")?.textContent.trim(), arabic: b.querySelector(".ayah-arabic")?.textContent.trim(),
  en: !!b.querySelector(".ayah-translation:not(.ayah-translation-bn)"), bn: !!b.querySelector(".ayah-translation-bn"), tiles: b.querySelectorAll(".wbw-word").length, roots: b.querySelectorAll(".root-row").length,
  before: !!(b.compareDocumentPosition(document.querySelector("#readView .ayah-arabic:not([data-opening-block] .ayah-arabic), #ayahPanels .ayah-arabic:not([data-opening-block] .ayah-arabic)")) & Node.DOCUMENT_POSITION_FOLLOWING),
})));

for (const width of [390, 1280]) {
  const tag = `[${width}]`;
  const { ctx, page, errs } = await open(width);
  await setTick(page, "trEnToggle", true); await setTick(page, "trBnToggle", true); await setTick(page, "wbwShowToggle", true); await setTick(page, "rootsToggle", true);
  await goAyah(page, 2, 1);
  let b = await blocks(page);
  check(`${tag} 2:1 has both blocks, Aʿūdhu first, before the āyah`, b.length === 2 && b[0].id === "taawwudh" && b[1].id === "basmalah" && b.every((x) => x.before), JSON.stringify(b.map((x) => [x.id, x.before])));
  check(`${tag} each block has its Arabic and its title`, b.length === 2 && b[0].arabic.includes("أَعُوذُ") && b[1].arabic.includes("بِسْمِ") && /Aʿūdhu/.test(b[0].title) && /Bismillah/.test(b[1].title), JSON.stringify(b.map((x) => [x.title, x.arabic?.slice(0, 12)])));
  check(`${tag} the blocks follow the translation choice: both on`, b.length === 2 && b.every((x) => x.en && x.bn), JSON.stringify(b.map((x) => [x.en, x.bn])));
  check(`${tag} the blocks draw word tiles and roots`, b.length === 2 && b[0].tiles === 5 && b[1].tiles === 4 && b[0].roots === 4 && b[1].roots === 4, JSON.stringify(b.map((x) => [x.tiles, x.roots])));
  await setTick(page, "trBnToggle", false); await sleep(page, 500);
  b = await blocks(page);
  check(`${tag} the blocks follow the translation choice: English only`, b.length === 2 && b.every((x) => x.en && !x.bn), JSON.stringify(b.map((x) => [x.en, x.bn])));
  await setTick(page, "trEnToggle", false); await setTick(page, "trBnToggle", true); await sleep(page, 500);
  b = await blocks(page);
  check(`${tag} the blocks follow the translation choice: Bangla only`, b.length === 2 && b.every((x) => !x.en && x.bn), JSON.stringify(b.map((x) => [x.en, x.bn])));
  await setTick(page, "trEnToggle", true);
  const word = await page.evaluate(() => { const t = document.querySelector("[data-opening-block=taawwudh] .wbw-word"); return t ? { clickable: t.classList.contains("wbw-word-clickable"), tag: t.tagName, occ: t.dataset.wordOccurrence } : null; });
  // UPDATED IN PLACE (the Owner, 3 and 4 Dec 2026: "Both Auju n Bism should get the standard word card", Choice A): the words are no longer plain. The Bismillah block's words open 1:1's Word card; Aʿūdhu's
  // each open the Word card at their first place in the Qur'an (AUDHU_WORD_PLACES). No new key is made: each tile names an existing occurrence. See opening-block-wordcard-browser.mjs.
  check(`${tag} a block's word tiles open a Word card on an EXISTING occurrence (no new key), not a made-up one`, !!word && word.clickable === true && word.tag === "BUTTON" && /^quran-word-occurrence:v1:\d+:\d+:\d+$/.test(word.occ ?? ""), JSON.stringify(word));
  // with Tajweed on, the unnumbered Basmalah block must not carry 1:1's āyah-end number (Codex P2 on #1823)
  await setTick(page, "tajweedToggle", true); await sleep(page, 600);
  const taj = await page.evaluate(() => { const bl = document.querySelector("#ayahPanels [data-opening-block=basmalah]"); const own = document.querySelector("#ayahPanels .ayah-arabic:not([data-opening-block] .ayah-arabic)");
    return { blockEnd: bl ? bl.querySelectorAll(".tajweed-end").length : -1, blockDigits: bl ? /[\u0660-\u0669]/.test(bl.querySelector(".ayah-arabic")?.textContent ?? "") : null, ownEnd: own ? own.querySelectorAll(".tajweed-end").length : -1, coloured: !!bl?.querySelector(".ayah-arabic [class*=tajweed], .ayah-arabic [class*=ham_wasl], .ayah-arabic span[class]") }; });
  check(`${tag} with Tajweed on the Basmalah block carries no āyah-end number (and the āyah itself still does: positive control)`, taj.blockEnd === 0 && taj.blockDigits === false && taj.ownEnd >= 1, JSON.stringify(taj));
  await setTick(page, "tajweedToggle", false); await sleep(page, 300);
  await goAyah(page, 2, 2);
  b = await blocks(page);
  check(`${tag} an āyah after the first has no blocks`, b.length === 0, JSON.stringify(b.map((x) => x.id)));
  await goAyah(page, 9, 1);
  b = await blocks(page);
  check(`${tag} 9:1 has Aʿūdhu alone (At-Tawbah has no Basmalah)`, b.length === 1 && b[0].id === "taawwudh", JSON.stringify(b.map((x) => x.id)));
  await goAyah(page, 1, 1);
  b = await blocks(page);
  const fat = await page.evaluate(() => { const t = document.querySelector("#readView, #ayahPanels")?.textContent ?? ""; return { band: !!document.querySelector("[data-opening-band]"), bismillahWords: (t.match(/In the name of Allah/g) ?? []).length }; });
  check(`${tag} 1:1: the study-items band, Aʿūdhu as a block, and the Basmalah once (its own āyah), not twice`, b.length === 1 && b[0].id === "taawwudh" && fat.band && fat.bismillahWords === 1, JSON.stringify({ ids: b.map((x) => x.id), ...fat }));
  // a whole sūrah, drawn as a flow. UPDATED IN PLACE, 29 Dec 2026: in Read on; since 14 Dec 2026 the ONE Ayah view turns any longer unit back into its one āyah (the Owner's lock).
  await goReadOn(page); await sleep(page, 1200);
  await setSel(page, "surahSelect", "2"); await sleep(page, 1200); await setSel(page, "unitTypeSelect", "surah"); await sleep(page, 1500);
  const fl = await page.evaluate(() => ({ n: document.querySelectorAll("#pageViewContainer [data-opening-block]").length, ids: [...document.querySelectorAll("#pageViewContainer [data-opening-block]")].map((x) => x.dataset.openingBlock), firstAyahAfter: (() => { const blk = document.querySelector("#pageViewContainer [data-opening-block]"); const a = document.querySelector("#readView .page-flow-ayah[data-ayah='1'] .ayah-arabic:not([data-opening-block] .ayah-arabic), #readView .meaning-ayah[data-meaning-key='2:1'] .ayah-arabic:not([data-opening-block] .ayah-arabic)"); return !!(blk && a && (blk.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING)); })() }));
  check(`${tag} a whole sūrah drawn as a flow: the two blocks once, before āyah 1`, fl.n === 2 && fl.ids.join() === "taawwudh,basmalah" && fl.firstAyahAfter, JSON.stringify(fl));
  check(`${tag} no page errors in the Reading view`, errs.length === 0, errs.join(" | "));
  await ctx.close();
}

// the Mushaf
for (const [width, wide] of [[430, false], [1100, true]]) {
  const tag = `[mushaf ${width}]`;
  const { ctx, page, errs } = await open(width, true);
  const state = {};
  for (const s of [2, 9, 1]) {
    await setSel(page, "surahSelect", String(s)); await sleep(page, 1200); await setSel(page, "unitTypeSelect", "surah"); await sleep(page, 400);
    await page.evaluate(() => { const m = document.getElementById("mushafToggle"); if (m && !m.checked) { m.checked = true; m.dispatchEvent(new Event("change", { bubbles: true })); } });
    await page.waitForFunction(() => !!document.querySelector("#pageViewContainer .hifz-page .hifz-opening"), null, { timeout: 8000 }).catch(() => {});
    await sleep(page, 1200);
    state[s] = await page.evaluate(() => { const o = document.querySelector("#pageViewContainer .hifz-opening"); if (!o) return null;
      const spans = [...o.querySelectorAll("span")].map((x) => ({ k: x.dataset.openingLine, l: Math.round(x.getBoundingClientRect().left), r: Math.round(x.getBoundingClientRect().right), t: Math.round(x.getBoundingClientRect().top), lh: parseFloat(getComputedStyle(x).lineHeight) / parseFloat(getComputedStyle(x).fontSize) }));
      const prev = o.previousElementSibling, next = o.nextElementSibling;
      return { cls: o.className, spans, dir: getComputedStyle(o.querySelector(".hifz-opening-band") || o).flexDirection, band: (() => { const b = o.querySelector(".hifz-opening-band"); if (!b) return null; const cs = getComputedStyle(b), r = b.getBoundingClientRect(), orn = b.querySelector(".hifz-opening-orn"), or = orn && orn.getBoundingClientRect(); return { bw: parseFloat(cs.borderTopWidth), rad: parseFloat(cs.borderTopLeftRadius), inLine: r.top >= o.getBoundingClientRect().top - 1 && r.bottom <= o.getBoundingClientRect().bottom + 1, orn: !!orn, ornX: or ? Math.round(or.left + or.width / 2) : null, ornY: or ? Math.round(or.top + or.height / 2) : null }; })(), within: spans.every((x) => x.l >= o.getBoundingClientRect().left - 1 && x.r <= o.getBoundingClientRect().right + 1), afterBanner: !!prev?.classList.contains("hifz-surah-header"), hasPlainBasmalah: !!document.querySelector("#pageViewContainer .hifz-basmallah"), nextIsText: !!next && !next.classList.contains("hifz-opening") }; });
  }
  check(`${tag} the Mushaf's opening line: sūrah 2 has Aʿūdhu and the Basmalah in one line, right after the banner, and no separate Basmalah line`, !!state[2] && state[2].spans.map((x) => x.k).join() === "taawwudh,basmalah" && state[2].afterBanner && !state[2].hasPlainBasmalah, JSON.stringify(state[2]));
  check(`${tag} sūrah 9 and sūrah 1 get Aʿūdhu alone`, !!state[9] && !!state[1] && state[9].spans.length === 1 && state[1].spans.length === 1 && state[9].afterBanner && state[1].afterBanner, JSON.stringify([state[9], state[1]]));
  // The Owner, 13 Dec 2026 (style C): the line's words sit in one framed band (thin gold border, rounded corners) inside the line's own height; sūrah 2's band has a ۞ between Aʿūdhu and the Basmalah.
  check(`${tag} sūrah 2's opening is one framed band inside its line, with the ۞ ornament`, !!state[2]?.band && state[2].band.bw >= 1 && state[2].band.rad >= 8 && state[2].band.inLine && state[2].band.orn, JSON.stringify(state[2]?.band));
  check(`${tag} a lone Aʿūdhu (sūrah 9) is framed too, with no ornament`, !!state[9]?.band && state[9].band.bw >= 1 && !state[9].band.orn, JSON.stringify(state[9]?.band));
  // The Owner, 13 Dec 2026 ("the border should be little more wider so the Harakah don't get cut"): the Qur'an font's marks reach 1.37em above and
  // 0.69em below the baseline, so each line in the band is at least 2em tall and the band, border and all, still sits inside the line. One row at every width.
  check(`${tag} the band has room for its harakāt: each line at least 2em tall, the band inside its line (sūrahs 2 and 9)`, [2, 9].every((n) => !!state[n]?.band && state[n].band.inLine && state[n].spans.every((x) => x.lh >= 2)), JSON.stringify([state[2], state[9]]));
  check(`${tag} the ۞ sits between Aʿūdhu (right) and the Basmalah (left)`, !!state[2]?.band && state[2].band.ornX < state[2].spans[0].l && state[2].band.ornX > state[2].spans[1].r, JSON.stringify(state[2]));
  check(`${tag} side by side (${wide ? "wide" : "narrow"} page), Aʿūdhu on the right as Arabic reads, inside the line`, !!state[2] && state[2].dir === "row" && state[2].spans[0].l > state[2].spans[1].l && Math.abs(state[2].spans[0].t - state[2].spans[1].t) < 6 && state[2].within, JSON.stringify(state[2]));
  check(`${tag} no page errors in the Mushaf`, errs.length === 0, errs.join(" | "));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Aʿūdhu and Basmalah blocks (browser)${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
