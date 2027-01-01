// PCF MSA J198 stage 1b -- the Listening, Word by Word and Hifz tools on the ONE Approach Card (app/js/approach-card.js), demo docs/demos/approach-card-demo.html.
// The fixture's Approach "memorise" answers as the family each block asks for. The recitation files are served from the repo's own short clip.
// Run from the repository root with serve.js on :8080. Widths 360, 390, 768, 1100, 1366, 1920; English and Bangla.
//   --mutate=nomount    the live listening controls are never moved in   -> the listening checks fail
//   --mutate=norelease  they are not sent home before a redraw            -> "the controls survive a redraw" fails
//   --mutate=norate     the speed choice is ignored                       -> "the speed is set" fails
//   --mutate=noword     a long press opens nothing                        -> "a long press opens the Word card" fails
//   --mutate=nocover    the slider blurs nothing                          -> "the slider covers" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SHOT = process.env.SHOT_DIR || "";
const PG = "app/quranrevival.html", TOOLS = "app/js/approach-tools.js", CARD = "app/js/approach-card.js";
const MUT = {
  nomount: [CARD, "if (slot) host.mountListening(slot);", ""],
  norelease: [CARD, "    host.releaseListening(); // the live controls go home before this redraw, or it would destroy them\n", ""],
  norate: [CARD, "{ host.setRate(Number(e.target.value)); return; }", "return;"],
  noword: [CARD, 'pressTimer = setTimeout(() => openWord(w), 550);', ""],
  nocover: [CARD, 'sp.classList.toggle("ac-blur", k < s.coverN)', 'sp.classList.toggle("ac-blur", false)'],
  noyield: [PG, "home.appendChild(el); }\n      } else if", "void el; }\n      } else if"],
  replay: ["app/js/audio-player.js", "if (inGap && userPaused) { userPaused = false; return Promise.resolve(true); }", ""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const SEED = `
DATA.records.push({ _id: TENANT_ID + "__p1__surah_1", tenantId: TENANT_ID, personId: "p1", chunkKey: "surah_1", entries: {} });`;
const clip = fs.readFileSync("tools/quran-data-pull/output/audio/audhu.mp3");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--autoplay-policy=no-user-gesture-required"] });

async function open(fam, lang, width, pc = false) {
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: width < 600 ? 844 : 900 }, extraSeedJs: SEED, pcBlocks: pc });
  await ctx.route("**/*.mp3", (r) => r.fulfill({ status: 200, contentType: "audio/mpeg", body: clip }));
  const mutated = MUTATE ? MUT[MUTATE] : null;
  const serve = (path, type) => ctx.route(`**/${path}*`, async (r) => {
    let src = fs.readFileSync(path, "utf8");
    if (path === TOOLS) src = src.replace('approach_01: "recite",', `memorise: "${fam}", approach_01: "recite",`);
    if (mutated && mutated[0] === path) { const n = src.split(mutated[1]).length - 1; if (n !== 1) throw new Error(`mutation anchor found ${n} times: ${MUTATE}`); src = src.replace(mutated[1], mutated[2]); }
    await r.fulfill({ status: 200, contentType: type, body: src });
  });
  await serve(TOOLS, "application/javascript");
  if (mutated && mutated[0] !== TOOLS) await serve(mutated[0], mutated[0].endsWith(".html") ? "text/html" : "application/javascript");
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay, .mm-splash-overlay').forEach((e) => e.remove()));
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'), null, { timeout: 20000 });
  await page.waitForTimeout(500);
  await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await page.waitForTimeout(700); // the Owner, 1 Jan 2027: the tools are under Action
  await page.evaluate(() => document.querySelector('[data-approach-card] [data-ac-panel="action"][aria-expanded="false"]')?.click());
  await page.waitForTimeout(800);
  return { ctx, page, errors };
}
let card = '[data-approach-card="over"]';
const press = async (page, sel) => { await page.evaluate((s) => document.querySelector(s)?.click(), `${card} ${sel}`); await page.waitForTimeout(350); };
const measure = (page) => page.evaluate((card) => {
  const h = document.querySelector(card), c = h.querySelector(".ac"), rect = c.getBoundingClientRect();
  const q = (s) => h.querySelector(s);
  const vis = (e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== "hidden";
  const controls = [...c.querySelectorAll("[data-ac-toolpanel] button, [data-ac-toolpanel] select, [data-ac-toolpanel] label, [data-ac-toolpanel] input")].filter(vis);
  const inSlot = (sel) => !!q(`[data-ac-listen-slot] ${sel}`);
  return {
    sw: document.documentElement.scrollWidth, iw: innerWidth,
    over: controls.filter((e) => e.getBoundingClientRect().right > rect.right + 1).map((e) => e.textContent.trim().slice(0, 30)),
    small: [...c.querySelectorAll("[data-ac-toolpanel] button, [data-ac-toolpanel] select")].filter((e) => vis(e) && e.getBoundingClientRect().height < 39).map((e) => e.textContent.trim().slice(0, 20)),
    text: q("[data-ac-toolpanel]")?.textContent ?? "",
    reciters: inSlot("#drillReciterChecks input"), repeat: inSlot("#drillRepeatSelect"), mode: inSlot("#drillModeSelect"), loop: inSlot("#loopToggle"), offline: inSlot("#recitationOfflineBox"),
    ids: ["drillReciterChecks", "drillRepeatSelect", "drillModeSelect", "loopToggle", "recitationOfflineBox"].map((i) => document.querySelectorAll("#" + i).length).join(""),
    oldButtons: [...c.querySelectorAll("#drillReadBtn, #drillPlayBtn")].filter(vis).length,
    play: q('[data-ac-act="play"]')?.textContent ?? "", state: q("[data-ac-state]")?.textContent ?? "", ar: q(".ac-ar")?.textContent ?? "",
    words: [...h.querySelectorAll(".ac-words button")].map((b) => ({ hidden: b.dataset.hidden, meaning: b.querySelector("small").textContent, vis: getComputedStyle(b.querySelector("small")).visibility })),
    blurred: [...h.querySelectorAll(".ac-ar span")].filter((s) => getComputedStyle(s).filter.includes("blur")).length,
    spans: h.querySelectorAll(".ac-ar span").length, covered: !!q(".ac-ar.ac-covered"),
  };
}, card);
const home = (page) => page.evaluate(() => ["audioControls", "drillControls", "recitationOfflineBox"].every((i) => document.getElementById(i)?.parentElement?.id === "listeningCard"));

const WIDTHS = [360, 390, 768, 1100, 1366, 1920];
// --part=2/4 runs every 4th block from the 2nd, so copies run side by side finish in about a minute. Without it, everything runs.
const [PART, PARTS] = ((process.argv.find((x) => x.startsWith("--part=")) || "--part=1/1").slice(7)).split("/").map(Number);
if (!(PART >= 1 && PART <= PARTS)) throw new Error("--part=N/M needs 1 <= N <= M");
let blockNo = 0;
const mine = () => blockNo++ % PARTS === PART - 1;
for (const lang of ["en", "bn"]) {
  for (const width of WIDTHS) {
    if (!mine()) continue;
    for (const fam of ["listen", "listenm", "hifz", "wbw"]) {
      const tag = `[${fam} ${lang} ${width}]`;
      const deep = lang === "en" && width === 390;
      try {
        const { ctx, page, errors } = await open(fam, lang, width);
        let m = await measure(page);
        check(`${tag} no horizontal overflow and nothing past the card`, m.sw <= m.iw && m.over.length === 0, `${m.sw}>${m.iw} ${m.over.join("|")}`);
        check(`${tag} every button and list is a finger tall`, m.small.length === 0, m.small.join("|"));
        if (lang === "bn") check(`${tag} the tools are in Bangla`, !/\b(Play|Stop|Speed|Cover|Hide|Show|Listening|Ready)\b/.test(m.text.replace(/\([A-Za-z]+\)/g, "").replace(/(Abdullah Basfar|Ibraheem Walk|Kevan Brighting|Shareef Bayezid Mahmud|ZikrullahTV|MP3)[^\n]*?\)/g, "")), m.text.slice(0, 200));
        if (fam !== "wbw") {
          check(`${tag} one of each live control, in the card`, m.reciters && m.repeat && m.mode && m.loop && m.offline && m.ids === "11111", JSON.stringify([m.reciters, m.repeat, m.mode, m.loop, m.offline, m.ids]));
          check(`${tag} the Study options Read and Play buttons are not repeated`, m.oldButtons === 0, String(m.oldButtons));
          if (fam !== "hifz") check(`${tag} the Repeat choice is readable`, await page.evaluate((c) => document.querySelector(`${c} #drillRepeatSelect`).getBoundingClientRect().width >= 70, card));
          check(`${tag} the play bar starts ready`, m.play === "▶", m.play + m.state);
        }
        if (fam === "listen" || fam === "listenm") check(`${tag} the text is hidden until asked`, m.ar === "", m.ar);
        if (fam === "hifz") check(`${tag} the words are there to cover`, m.spans > 1 && m.blurred === 0, `${m.spans} ${m.blurred}`);
        if (fam === "wbw") check(`${tag} every word with its meaning`, m.words.length > 1 && m.words.every((w) => w.meaning.length > 0 && w.vis === "visible"), JSON.stringify(m.words.slice(0, 2)));
        if (SHOT && lang === "en" && (width === 390 || width === 1366)) await page.screenshot({ path: `${SHOT}/${fam}-${width}.png` });
        if (SHOT && lang === "bn" && width === 390) await page.screenshot({ path: `${SHOT}/${fam}-bn-390.png` });

        if (deep && (fam === "listen" || fam === "listenm")) {
          await press(page, '[data-ac-act="showtext"]');
          m = await measure(page);
          check(`${tag} Show the text shows the āyah`, m.ar.length > 0, m.ar);
          check(`${tag} the controls survive a redraw`, m.reciters && m.mode && m.ids === "11111", JSON.stringify([m.reciters, m.mode, m.ids]));
          await page.selectOption(`${card} [data-ac-speed]`, "1.25"); await page.waitForTimeout(200);
          const rate = await page.evaluate(async () => (await import("./js/audio-player.js")).getPlaybackRate());
          check(`${tag} the speed is set`, rate === 1.25, String(rate));
          await page.selectOption(`${card} [data-ac-gap]`, "2s");
          await press(page, '[data-ac-act="showtext"]');
          check(`${tag} Pause between stays chosen after a redraw`, await page.$eval(`${card} [data-ac-gap]`, (e) => e.value) === "2s");
          await press(page, '[data-ac-act="showtext"]');
          await page.selectOption(`${card} [data-ac-gap]`, "none");
          await press(page, '[data-ac-act="play"]'); await page.waitForTimeout(900);
          m = await measure(page);
          check(`${tag} Play sounds the unit and the button follows`, m.play === "⏸" || /Playing/.test(m.state), m.play + m.state);
          await press(page, '[data-ac-act="stopplay"]');
          m = await measure(page);
          check(`${tag} Stop ends it`, m.play === "▶", m.play + m.state);
          await press(page, '[data-ac-act="leave"]');
          check(`${tag} closing the card sends the controls home`, await home(page));
        }
        if (deep && fam === "hifz") {
          await page.evaluate((c) => { const r = document.querySelector(`${c} [data-ac-cover]`); r.value = "2"; r.dispatchEvent(new Event("input", { bubbles: true })); }, card);
          m = await measure(page);
          check(`${tag} the slider covers the first two words`, m.blurred === 2, String(m.blurred));
          await press(page, '[data-ac-act="uncover"]');
          m = await measure(page);
          check(`${tag} Show the text clears the slider`, m.blurred === 0 && !m.covered, `${m.blurred} ${m.covered}`);
          await press(page, '[data-ac-act="uncover"]');
          m = await measure(page);
          check(`${tag} Cover the text covers all`, m.covered, String(m.covered));
          await press(page, '[data-ac-listenopts] summary');
          m = await measure(page);
          check(`${tag} the listening options open with the controls inside`, m.reciters && m.repeat, "");
          await press(page, '[data-ac-act="leave"]');
          check(`${tag} closing the card sends the controls home`, await home(page));
        }
        if (deep && fam === "wbw") {
          await press(page, '.ac-words button');
          m = await measure(page);
          check(`${tag} a tap hides that word's meaning`, m.words[0].vis === "hidden" && m.words[1].vis === "visible", JSON.stringify(m.words.slice(0, 2)));
          await press(page, '[data-ac-act="hidewords"]');
          m = await measure(page);
          check(`${tag} Hide the meanings hides all`, m.words.every((w) => w.vis === "hidden"));
          await press(page, '[data-ac-act="hidewords"]');
          const second = `${card} .ac-words button:nth-child(2)`;
          await page.locator(second).scrollIntoViewIfNeeded();
          const box = await page.locator(second).boundingBox();
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up(); await page.waitForTimeout(900);
          const opened = await page.evaluate((c) => ({ word: !!document.querySelector("#quranWordCardMount .wc-card, [data-word-card], .word-card"), hidden: document.querySelector(c)?.style.display === "none", pill: document.querySelector("#ayahCardBackPill")?.textContent ?? "" }), card);
          check(`${tag} a long press opens the Word card`, opened.hidden && /Approach Card/.test(opened.pill), JSON.stringify(opened));
        }
        check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|archive\.org/.test(e)).length === 0, errors.join(" | ").slice(0, 300));
        await ctx.close();
      } catch (e) { check(`${tag} ran`, false, String(e).slice(0, 300)); }
    }
  }
}
// Pause between: two āyāt of Al-Faatiha, timed from the first one ending to the second one starting.
{
  const { ctx, page, errors } = await open("listen", "en", 390);
  const times = await page.evaluate(async () => {
    const m = await import("./js/audio-player.js");
    const ids = Object.keys(m.RECITERS).filter((id) => m.RECITERS[id].lang === "ar" && m.reciterSupportsSingleAyah(id));
    const orig = HTMLMediaElement.prototype.play, ev = [];
    HTMLMediaElement.prototype.play = function () { if (!this.__h) { this.__h = 1; for (const n of ["playing", "ended"]) this.addEventListener(n, () => ev.push([n, Date.now()])); } return orig.call(this); };
    const run = async (pauseBetween) => { ev.length = 0; await m.playDrill({ surahNum: 1, fromAyah: 2, toAyah: 3, reciterIds: [ids[0]], repeatCount: 1, mode: "each", pauseBetween }); const end = ev.find((e) => e[0] === "ended")[1], next = ev.find((e) => e[0] === "playing" && e[1] >= end)[1]; return next - end; };
    return { none: await run("none"), two: await run("2s"), ayah: await run("ayah") };
  });
  check("Pause between: none starts the next āyah at once, 2 seconds waits, the āyah's length waits", times.none < 700 && times.two >= 1900 && times.ayah >= 300 && times.ayah < 1900 + 8000, JSON.stringify(times));
  check("Pause between: no page errors", errors.filter((e) => !/ERR_CERT|archive\.org/.test(e)).length === 0, errors.join(" | ").slice(0, 300));
  await ctx.close();
}
// A Play / Pause press during a "Pause between" silence pauses the run and resumes it, without repeating the āyah just heard.
{
  const { ctx, page, errors } = await open("listen", "en", 390);
  const r = await page.evaluate(async () => {
    const m = await import("./js/audio-player.js");
    const ids = Object.keys(m.RECITERS).filter((id) => m.RECITERS[id].lang === "ar" && m.reciterSupportsSingleAyah(id));
    const orig = HTMLMediaElement.prototype.play, ev = [];
    HTMLMediaElement.prototype.play = function () { if (!this.__h) { this.__h = 1; for (const n of ["playing", "ended"]) this.addEventListener(n, () => ev.push([n, Date.now(), this.currentSrc])); } return orig.call(this); };
    const wait = (ms) => new Promise((f) => setTimeout(f, ms));
    const run = m.playDrill({ surahNum: 1, fromAyah: 2, toAyah: 3, reciterIds: [ids[0]], repeatCount: 1, mode: "each", pauseBetween: "2s" });
    while (!ev.some((e) => e[0] === "ended")) await wait(20);
    await wait(300);
    const continuing = m.isRunContinuing();
    m.pause();
    const paused = { paused: m.isPaused(), playing: m.isPlaying(), continuing: m.isRunContinuing() };
    await wait(3000);
    const heldPlays = ev.filter((e) => e[0] === "playing").length;
    const resumedAt = Date.now();
    await m.resume();
    await run;
    const playing = ev.filter((e) => e[0] === "playing");
    // The same, but ▶ comes back while the silence is still running.
    ev.length = 0;
    const run2 = m.playDrill({ surahNum: 1, fromAyah: 2, toAyah: 3, reciterIds: [ids[0]], repeatCount: 1, mode: "each", pauseBetween: "2s" });
    while (!ev.some((e) => e[0] === "ended")) await wait(20);
    await wait(200); m.pause(); await wait(300); await m.resume();
    await run2;
    const quick = ev.filter((e) => e[0] === "playing").map((e) => e[2].slice(-10));
    return { quick, continuing, paused, heldPlays, plays: playing.map((e) => e[2].slice(-10)), secondAfter: playing[1] ? playing[1][1] - resumedAt : -1 };
  });
  check("Pause between: the silence counts as playing, so the button means Pause", r.continuing === true, JSON.stringify(r));
  check("Pause between: ⏸ in the silence pauses the run", r.paused.paused && !r.paused.playing && !r.paused.continuing, JSON.stringify(r));
  check("Pause between: while paused the next āyah does not start", r.heldPlays === 1, JSON.stringify(r));
  check("Pause between: ▶ plays the next āyah, not the same one again", r.plays.length === 2 && r.plays[0] !== r.plays[1] && r.secondAfter >= 0 && r.secondAfter < 800, JSON.stringify(r));
  check("Pause between: ▶ inside the silence does not repeat the āyah just heard", r.quick.length === 2 && r.quick[0] !== r.quick[1], JSON.stringify(r.quick));
  check("Pause between (pause): no page errors", errors.filter((e) => !/ERR_CERT|archive\\.org/.test(e)).length === 0, errors.join(" | ").slice(0, 300));
  await ctx.close();
}
// PC, the card mounted in block 3: Study options takes the live controls back, and gives them to the card again when it closes.
{
  card = '[data-pcb="wheel"] [data-approach-card]';
  const { ctx, page, errors } = await open("listen", "en", 1366, true);
  const where = () => page.evaluate((c) => ["drillReciterChecks", "drillRepeatSelect", "loopToggle", "recitationOfflineBox"].map((i) => { const e = document.getElementById(i); return e.closest("#listeningCard") ? "options" : e.closest(c) ? "card" : "?"; }).join(","), card);
  const before = await where();
  await page.evaluate(() => document.querySelector('#dock [data-panel="panelStudyOptions"]').click());
  await page.waitForTimeout(600);
  const open1 = await where(), shown = await page.evaluate(() => !document.getElementById("panelStudyOptions").hidden);
  await page.evaluate(() => document.querySelector('#dock [data-panel="panelStudyOptions"]').click());
  await page.waitForTimeout(600);
  const after = await where();
  check("block 3: the card holds the controls", before === "card,card,card,card", before);
  check("block 3: Study options has its reciter controls back while it is open", shown && open1 === "options,options,options,options", `${shown} ${open1}`);
  check("block 3: closing Study options gives them to the card again", after === "card,card,card,card", after);
  check("block 3 (options): no page errors", errors.filter((e) => !/ERR_CERT|archive\\.org/.test(e)).length === 0, errors.join(" | ").slice(0, 300));
  await ctx.close();
  card = '[data-approach-card="over"]';
}
// J199: on a PC with the three blocks the same tools open in the third block, not over the page.
card = '[data-pcb="wheel"] [data-approach-card]';
for (const [lang, width] of [["en", 1100], ["en", 1366], ["bn", 1920]]) {
  if (!mine()) continue;
  for (const fam of ["listen", "hifz", "wbw"]) {
    const tag = `[block 3: ${fam} ${lang} ${width}]`;
    try {
      const { ctx, page, errors } = await open(fam, lang, width, true);
      const m = await measure(page);
      if (SHOT) await page.screenshot({ path: `${SHOT}/block3-${fam}-${width}.png` });
      check(`${tag} no horizontal overflow and nothing past the card`, m.sw <= m.iw && m.over.length === 0, `${m.sw}>${m.iw} ${m.over.join("|")}`);
      check(`${tag} every button and list is a finger tall`, m.small.length === 0, m.small.join("|"));
      if (fam === "wbw") check(`${tag} every word with its meaning`, m.words.length > 1 && m.words.every((w) => w.meaning.length > 0), String(m.words.length));
      else check(`${tag} one of each live control, in the card`, m.reciters && m.repeat && m.mode && m.loop && m.offline && m.ids === "11111", JSON.stringify([m.reciters, m.repeat, m.mode, m.loop, m.offline, m.ids]));
      if (fam !== "wbw") { await press(page, '[data-ac-act="leave"]'); check(`${tag} ← Back sends the controls home and gives the wheel back`, await home(page) && await page.evaluate(() => !!document.querySelector('[data-pcb="wheel"] #wheelContainer svg')?.getBoundingClientRect().width)); }
      check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|archive\.org/.test(e)).length === 0, errors.join(" | ").slice(0, 300));
      await ctx.close();
    } catch (e) { check(`${tag} ran`, false, String(e).slice(0, 300)); }
  }
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
