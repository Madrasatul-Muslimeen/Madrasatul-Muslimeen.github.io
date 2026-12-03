// The Owner, 30 Nov 2026 (QR Lead 47L; demo ticks 1A 2A 3A): every run that starts a sūrah says Aʿūdhu billāh, then the Basmalah, before its first āyah.
// Real page, the real sequencer (playDrill), real media elements; the per-āyah files from archive.org are replaced by a 0.3 s silent clip (the sandbox cannot
// reach that site), the Aʿūdhu clip and the al-Wāqiʿah recording are the real files from this repository. Run from the repository root, dev server on :8080.
//   node tools/i18n-verify/opening-audio-browser.mjs [--mutate=NAME]
//   --mutate=noopening   no run gets an opening                                      -> A "Aʿūdhu, the reciter's Basmalah, then the āyāt" FAILS
//   --mutate=always      a run on one āyah, or one starting further in, gets one too -> D "no opening" FAILS
//   --mutate=tawbah      At-Tawbah is given a Basmalah too                           -> B FAILS
//   --mutate=repeat      a Loop's next pass says the opening again                   -> E FAILS
//   --mutate=nospan      the al-Wāqiʿah recording has no own Basmalah span           -> F FAILS
//   --mutate=nomark      the page never marks the sounding block                       -> H "the sounding block is marked" FAILS (needs the opening blocks on the tree)
//   --mutate=sorts      playDrill re-sorts the reciters Arabic-first, overriding the Owner's order  -> J "the order given is the order played" FAILS
//   --mutate=firstreciter  the Basmalah goes to whichever reciter is listed first, a translation included -> K "an Arabic reciter says the Basmalah" FAILS
//   --mutate=nosort    no Arabic-first default when the reader has chosen no order -> L FAILS
//   --mutate=sharedaudhu  the shared Aʿūdhu clip is used even on al-Wāqiʿah        -> F FAILS
//   --mutate=nokeep     the opening pauses the recording at its end instead of leaving it playing into āyah 1 -> M FAILS
//   --mutate=noclaim    āyah 1 seeks again instead of carrying on from where the opening stopped          -> M FAILS
//   --mutate=oldseam    the Basmalah ends at 8.57 s again, inside its own tail                            -> F FAILS
//   --mutate=startat03  Aʿūdhu starts at 0.3 s again                                                        -> M FAILS
//   --mutate=slowclock  boundaries are noticed only by timeupdate (every ~250 ms)                            -> N FAILS
//   --mutate=throws      a clip that cannot play ends the run                        -> I FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const FILE = "app/js/audio-player.js";
const MUT = {
  noopening: [FILE, "  if (Number(fromAyah) !== 1 || !(Number(toAyah) > 1)) return [];", "  return [];"],
  always: [FILE, "  if (Number(fromAyah) !== 1 || !(Number(toAyah) > 1)) return [];", "  if (false) return [];"],
  tawbah: [FILE, "  return n === 1 || n === 9 ? [\"taawwudh\"] : [\"taawwudh\", \"basmalah\"];", "  return n === 1 ? [\"taawwudh\"] : [\"taawwudh\", \"basmalah\"];"],
  repeat: [FILE, "    const openingSteps = openingStepsFor(surahNum, fromAyah, toAyah);\n    if (openingSteps.length) await playOpening(surahNum, openingSteps, reciterIds, signal);\n    do {\n      covered.clear();", "    const openingSteps = openingStepsFor(surahNum, fromAyah, toAyah);\n    do {\n      if (openingSteps.length) await playOpening(surahNum, openingSteps, reciterIds, signal);\n      covered.clear();"],
  nospan: [FILE, "    openingSpan: { fromMs: 3440, toMs: 9200 },\n", ""],
  nokeep: [FILE, "if (keepPlaying) leaveRecordingPlaying(el, url, spans[k].toMs); else el.pause();", "el.pause();"],
  noclaim: [FILE, "const carryOn = continuesFrom(handedOver, el, reciter.surahUrl(surahNum), startMs);", "const carryOn = false;"],
  oldseam: [FILE, "    openingSpan: { fromMs: 3440, toMs: 9200 },\n", "    openingSpan: { fromMs: 3440, toMs: 8570 },\n"],
  startat03: [FILE, "    audhuSpan: { fromMs: 0, toMs: 3440 },", "    audhuSpan: { fromMs: 300, toMs: 3440 },"],
  slowclock: [FILE, "boundaryClock = setInterval(handler, 20);", "boundaryClock = null;"],
  nomark: ["app/quranrevival.html", "if (el) { el.classList.add(\"opening-now-playing\");", "if (el) { void 0;"],
  sorts: [FILE, "export async function playDrill({ surahNum, fromAyah, toAyah, reciterIds, repeatCount, mode }) {\n", "export async function playDrill({ surahNum, fromAyah, toAyah, reciterIds, repeatCount, mode }) {\n  reciterIds = [...(reciterIds ?? [])].sort((a, b) => (RECITERS[a]?.lang === \"ar\" ? 0 : 1) - (RECITERS[b]?.lang === \"ar\" ? 0 : 1));\n"],
  firstreciter: [FILE, "    ?? (reciterIds ?? []).find((id) => RECITERS[id]?.lang === \"ar\" && reciterOffersSurah(id, 1) && reciterSupportsSingleAyah(id))\n", "\n"],
  nosort: [FILE, "  if (!reciterOrderTouched && reciterIds?.length > 1) reciterIds", "  if (false) reciterIds"],
  sharedaudhu: [FILE, "if (ar?.audhuSpan && ar.openingSpan)", "if (false)"],
  throws: [FILE, "        if (err?.name === \"AbortError\") throw err;\n      }\n    }\n  } finally {", "        throw err;\n      }\n    }\n  } finally {"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const sleep = (p, ms) => p.waitForTimeout(ms);
const hasBlocks = fs.existsSync("app/js/opening-blocks.js"); // the display half (the blocks to mark) may not be on this tree yet

// a 0.3 s silent 8 kHz mono WAV
const silent = (() => { const n = 2400, b = Buffer.alloc(44 + n * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40); return b; })();

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function open({ failAudhu = false } = {}) {
  const ctx = await newContext(browser, { banner: false, viewport: { width: 1280, height: 900 } });
  const requests = [], urls = [];
  ctx.on("request", (rq) => { const u = rq.url(); if (/archive\.org\/download/.test(u)) urls.push(u); const m = /archive\.org\/download\/[^/]+\/(\d{3})(\d{3})\.mp3/.exec(u); if (m) requests.push(`${Number(m[1])}:${Number(m[2])}`); else if (/audhu\.mp3/.test(u)) requests.push("audhu"); else if (/waqiah\.webm/.test(u) && !requests.includes("waqiah")) requests.push("waqiah"); });
  await ctx.route("**/archive.org/**", (r) => r.fulfill({ status: 200, contentType: "audio/wav", body: silent, headers: { "access-control-allow-origin": "*" } }));
  if (failAudhu) await ctx.route("**/audhu.mp3", (r) => r.abort("failed"));
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "application/javascript", body: src.split(a).join(b) }); }); }
  await ctx.addInitScript(() => { window.__aud = []; const pl = HTMLMediaElement.prototype.play; window.__mev = []; HTMLMediaElement.prototype.play = function () { if (!window.__aud.includes(this)) { window.__aud.push(this); for (const t of ["seeking", "pause"]) this.addEventListener(t, () => window.__mev.push({ t, ct: this.currentTime, src: this.currentSrc || this.src })); } return pl.apply(this, arguments); }; });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  page.on("dialog", (d) => d.dismiss().catch(() => {}));
  await sleep(page, 600);
  await page.mouse.click(5, 5); // a user gesture, so the media element may play
  return { ctx, page, requests, urls };
}
// run playDrill in the page and log, in ONE order, the opening steps and the āyāt it announces
const run = (page, args, { loop = false, stopAfterSecondFirstAyah = false } = {}) => page.evaluate(async ({ args, loop, stopAfterSecondFirstAyah }) => {
  const m = await import("/app/js/audio-player.js");
  window.__log = [];
  m.setOpeningStepHandler((s, id) => { window.__log.push(`open:${id}`); if (id === "basmalah") { const a = window.__aud[window.__aud.length - 1]; window.__atAudhuEnd = a ? { src: a.currentSrc || a.src, t: a.currentTime } : null; } if (id === null) { const a = window.__aud[window.__aud.length - 1]; window.__atEnd = a ? { src: a.currentSrc || a.src, t: a.currentTime } : null; } });
  m.setAyahChangeHandler((s, a) => { window.__log.push(`ayah:${s}:${a}`); });
  m.setLoop(loop);
  m.unlockAudio();
  const { chosen, ...drillArgs } = args;
  if (chosen) m.moveReciter(["x", "y"], "x", 1); // the reader has used ▲ ▼ : their order is now played exactly
  const p = m.playDrill({ repeatCount: 1, mode: "each", ...drillArgs });
  if (stopAfterSecondFirstAyah) {
    const t0 = Date.now();
    while (window.__log.filter((x) => x === `ayah:${args.surahNum}:1`).length < 2 && Date.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 40));
    m.setLoop(false); m.stopDrill();
    await p.catch(() => {});
  } else await p.catch((e) => { window.__err = String(e?.message ?? e); });
  m.setLoop(false);
  return window.__log;
}, { args, loop, stopAfterSecondFirstAyah });
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

{
  const { ctx, page, requests } = await open();
  let log = await run(page, { surahNum: 2, fromAyah: 1, toAyah: 3, reciterIds: ["ar"] });
  check("A: a run from āyah 1 of Al-Baqarah says Aʿūdhu, the reciter's own Basmalah (1:1), then the āyāt", eq(requests, ["audhu", "1:1", "2:1", "2:2", "2:3"]), JSON.stringify(requests));
  check("A: the page is told the steps in order, before the first āyah, and is never told the Basmalah's 1:1 as an āyah of the sūrah", eq(log.slice(0, 4), ["open:taawwudh", "open:basmalah", "open:null", "ayah:2:1"]) && !log.includes("ayah:1:1"), JSON.stringify(log));
  requests.length = 0;
  log = await run(page, { surahNum: 9, fromAyah: 1, toAyah: 3, reciterIds: ["ar"] });
  check("B: At-Tawbah says Aʿūdhu alone (no Basmalah), then the āyāt", eq(requests, ["audhu", "9:1", "9:2", "9:3"]) && eq(log.slice(0, 2), ["open:taawwudh", "open:null"]), JSON.stringify({ requests, log }));
  requests.length = 0;
  log = await run(page, { surahNum: 1, fromAyah: 1, toAyah: 3, reciterIds: ["ar"] });
  check("C: Al-Fātiḥah says Aʿūdhu, then its own āyah 1 (the Basmalah) once, not a second Basmalah", eq(requests, ["audhu", "1:1", "1:2", "1:3"]), JSON.stringify(requests));
  requests.length = 0;
  await run(page, { surahNum: 2, fromAyah: 1, toAyah: 1, reciterIds: ["ar"] });
  const single = [...requests]; requests.length = 0;
  await run(page, { surahNum: 2, fromAyah: 2, toAyah: 3, reciterIds: ["ar"] });
  check("D: no opening for a run on one āyah, or one that starts further in", eq(single, ["2:1"]) && eq(requests, ["2:2", "2:3"]), JSON.stringify({ single, further: requests }));
  requests.length = 0;
  await run(page, { surahNum: 2, fromAyah: 1, toAyah: 2, reciterIds: ["ar"] }, { loop: true, stopAfterSecondFirstAyah: true });
  const opens = requests.filter((x) => x === "audhu").length, firsts = requests.filter((x) => x === "2:1").length;
  check("E: a Loop's second pass does not say the opening again (Aʿūdhu once, āyah 1 twice)", opens === 1 && firsts >= 2, JSON.stringify(requests));
  await ctx.close();
}
{
  const { ctx, page, requests } = await open();
  const log = await run(page, { surahNum: 56, fromAyah: 1, toAyah: 2, reciterIds: ["waqiah"] });
  const atEnd = await page.evaluate(() => window.__atEnd);
  const atAudhu = await page.evaluate(() => window.__atAudhuEnd);
  // UPDATED IN PLACE (the Owner, 2 Dec 2026: "Auju n Bismillah would be from Waqia"): the recording now says Aʿūdhu too (0.3 s to 3.44 s), so the shared clip is NOT requested.
  check("F: the al-Wāqiʿah recording says Aʿūdhu (to 3.44 s), then ITS OWN Basmalah (to 9.2 s), from its file: no shared Aʿūdhu clip, no 1:1 from another reciter, then the āyāt", !requests.includes("audhu") && requests[0] === "waqiah" && !requests.includes("1:1") && eq(log.slice(0, 3), ["open:taawwudh", "open:basmalah", "open:null"]) && !!atEnd && /waqiah/.test(atEnd.src) && atEnd.t >= 9.15 && atEnd.t <= 9.6 && !!atAudhu && /waqiah/.test(atAudhu.src) && atAudhu.t >= 3.4 && atAudhu.t <= 3.9, JSON.stringify({ requests, log, atEnd, atAudhu }));
  await ctx.close();
}
{
  // M, N (the Owner, 3 Dec 2026, on the live al-Wāqiʿah opening: "Aʿūdhu gets cut", "Aʿūdhu and the Basmalah are both lit while Aʿūdhu still sounds", "āyah 1 is lit while the Basmalah plays").
  // Aʿūdhu, the Basmalah and āyah 1 are one unbroken stretch of the recording: it is sought ONCE (to the very start), never paused between them and never sought again before āyah 1 ends,
  // and the page is told each step within a few milliseconds of the clock reaching it (timeupdate alone is up to a quarter of a second late).
  const { ctx, page } = await open();
  const log = await run(page, { surahNum: 56, fromAyah: 1, toAyah: 2, reciterIds: ["waqiah"] });
  const atEnd = await page.evaluate(() => window.__atEnd), atAudhu = await page.evaluate(() => window.__atAudhuEnd);
  const mev = (await page.evaluate(() => window.__mev)).filter((e) => /waqiah/.test(e.src));
  const seeks = mev.filter((e) => e.t === "seeking"), midPauses = mev.filter((e) => e.t === "pause" && e.ct < 16.3);
  check("M: the opening and āyah 1 are one unbroken play: ONE seek (to the very start, 0 s), no pause before āyah 1 ends", seeks.length >= 1 && seeks[0].ct === 0 && seeks.filter((e) => e.ct < 16.3).length === 1 && midPauses.length === 0, JSON.stringify({ seeks, midPauses }));
  check("N: the page is told 'Basmalah' as the clock passes 3.44 s and the opening's end as it passes 9.2 s, within 90 ms", !!atAudhu && atAudhu.t >= 3.44 && atAudhu.t <= 3.53 && !!atEnd && atEnd.t >= 9.2 && atEnd.t <= 9.29, JSON.stringify({ atAudhu, atEnd }));
  check("M: and āyah 1, then āyah 2, still follow", log.includes("ayah:56:1") && log.includes("ayah:56:2"), JSON.stringify(log));
  await ctx.close();
}
{
  // J (the Owner, 2 Dec 2026: "How to set the order of play?"). UPDATED IN PLACE: v15.39 sorted the Arabic reciters first INSIDE playDrill, which would override an order the
  // Owner sets with ▲ ▼. playDrill now plays exactly the order it is given (the default Arabic-first order is made when a reciter is ticked, and is proven in
  // waqiah-reciter.mjs and reciter-order-browser.mjs). The real playDrill is driven with the order each way round and the order of what is requested is read.
  const first = async (ids, chosen = true) => { const { ctx, page, requests } = await open(); await run(page, { surahNum: 56, fromAyah: 2, toAyah: 3, reciterIds: ids, chosen }); await ctx.close(); return requests; };
  const wFirst = await first(["waqiah", "en_ibraheemwalk"]);
  check("J: the order given is the order played: Waqiah listed first is requested BEFORE the English of the same āyah", wFirst.indexOf("waqiah") >= 0 && wFirst.indexOf("waqiah") < wFirst.indexOf("56:2"), JSON.stringify(wFirst));
  const eFirst = await first(["en_ibraheemwalk", "waqiah"]);
  check("J: ...and the English listed first plays BEFORE Waqiah (an order the Owner set is respected, not re-sorted)", eFirst.indexOf("56:2") >= 0 && eFirst.indexOf("56:2") < eFirst.indexOf("waqiah"), JSON.stringify(eFirst));
}
{
  // L (the Owner, 2 Dec 2026: "Waqia 1st Ayah in Arabic, then the chosen translations will follow"): with NO order chosen by the reader, an Arabic reciter comes first even when the
  // English was listed before it, and an order chosen with ▲ ▼ (J above) is still respected.
  const { ctx, page, requests } = await open();
  await run(page, { surahNum: 56, fromAyah: 2, toAyah: 3, reciterIds: ["en_ibraheemwalk", "waqiah"], chosen: false }); // from āyah 2: no opening, so the first request is the first reciter played
  const iE = requests.indexOf("56:2");
  check("L: with no order chosen, an āyah is the ARABIC recitation first, then the translation (an English one listed first does not open it)", iE >= 0 && requests.indexOf("waqiah") >= 0 && requests.indexOf("waqiah") < iE, JSON.stringify(requests));
  await ctx.close();
}
{
  // K (the Owner, 2 Dec 2026): with an English reciter listed BEFORE the Arabic one, the Basmalah is still the ARABIC reciter's, never the English "In the name of Allah".
  const { ctx, page, requests, urls } = await open();
  await run(page, { surahNum: 2, fromAyah: 1, toAyah: 2, reciterIds: ["en_ibraheemwalk", "ar"] });
  const firstArchive = urls.find((u) => /\/001001\.mp3/.test(u)) ?? "";
  check("K: an Arabic reciter says the Basmalah even when a translation is listed first (not the English one)", requests[0] === "audhu" && /abdullah-ali-basfar/.test(firstArchive) && !/ibraheem-walk/.test(firstArchive), JSON.stringify({ requests, firstArchive }));
  await ctx.close();
}
{
  const { ctx, page, requests } = await open({ failAudhu: true });
  const log = await run(page, { surahNum: 2, fromAyah: 1, toAyah: 2, reciterIds: ["ar"] });
  check("I: an Aʿūdhu clip that cannot load never ends the run: the Basmalah and the āyāt still play", requests.includes("1:1") && requests.includes("2:1") && requests.includes("2:2") && log.includes("ayah:2:2"), JSON.stringify({ requests, log }));
  await ctx.close();
}
if (hasBlocks) {
  // the display half is on this tree: the block that is sounding is marked
  const { ctx, page } = await open();
  await page.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(page, 1200);
  await page.evaluate(() => { const s = document.getElementById("ayahSelect"); s.value = "5"; s.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(page, 600);
  await page.evaluate(async () => { const m = await import("/app/js/audio-player.js"); window.__seen = []; m.unlockAudio(); const mark = () => { const e = document.querySelector(".opening-now-playing"); window.__seen.push(e ? e.dataset.openingBlock : null); }; const iv = setInterval(mark, 60); window.__iv = iv; m.playDrill({ surahNum: 2, fromAyah: 1, toAyah: 2, reciterIds: ["ar"], repeatCount: 1, mode: "each" }).catch(() => {}); });
  await sleep(page, 6500);
  const seen = await page.evaluate(() => { clearInterval(window.__iv); return [...new Set(window.__seen.filter(Boolean))]; });
  check("H: the sounding block is marked, Aʿūdhu then Basmalah, even when the reader was further down the sūrah", eq(seen, ["taawwudh", "basmalah"]), JSON.stringify(seen));
  await ctx.close();
} else console.log("  (H skipped: the opening blocks are not on this tree yet)");
await browser.close();
console.log(`\n==== Aʿūdhu and Basmalah in the audio${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
