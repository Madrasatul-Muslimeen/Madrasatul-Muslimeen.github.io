// The Owner's marked screenshots of 1 Jan 2027, items 2 to 5 (item 1 is wheel-even-browser.mjs):
//   stumble  Stumble to Unlock is in the Study menu, not in Modules, opens, and has its way back
//   options  Study options: ⛶ full screen below 900px and back; a tablet's size on a computer
//   form     Word card: the Form block opens the Forms card with all ten forms unfolded; closing gives the focus back
//   note     a new Note's writing box fills the rest of its window
// Run from the repository root with `node serve.js` on :8080. --part=stumble|options|form|note, --lang=en|bn, SHOTS=dir
//   counter  Learn next: "N words = P%" in the top bar and beside "Hide words I know", the badge's own figures, moving with a marked word
//   surah    Stumble: another sūrah shows its own āyāt; a word opens its Word card and ← Back returns
//   guide    Stumble's guide is in Knowledge, and Stumble's "How to use" opens it
//   --mutate=NAME (any part's name): each makes that part's checks fail
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => (ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`)));
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const MUTATE = arg("mutate"), SHOTS = process.env.SHOTS || "";
const MUT = {
  stumble: ["quranrevival.html", 'id="tabStumbleLink" href="stumble.html?back=1"', 'id="tabStumbleLink" hidden href="stumble.html"'],
  options: ["quranrevival.html", "#panelStudyOptions.qr-panel-full { position: fixed; inset: 0; max-height: none;", "#panelStudyOptions.qr-panel-full {"],
  form: ["js/quran-word-card.js", 'data-word-card-allforms${context.formsAll ? " open" : ""}', "data-word-card-allforms"],
  counter: ["quranrevival.html", '${isWbw ? vocabCounterHtml("head") : ""}', ""],
  surah: ["js/stumble-page.js", "const chips = surah === SURAH", "const chips = true"],
  guide: ["js/features-data.js", 'id: "stumble",', 'id: "stumble-x",'],
  note: ["css/note-window.css", "[data-pane-body] > .ed-wrap > .pane-edit-body { flex: 1 0 auto;", "[data-pane-body] > .ed-wrap > .pane-edit-body { flex: 0 0 auto;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const PART = arg("part") || MUTATE, parts = PART ? PART.split(",").map((p) => (p === "stumble2" ? "surah" : p)) : ["stumble", "options", "form", "note", "counter", "surah", "guide"], LANGS = arg("lang") ? [arg("lang")] : ["en", "bn"];
const SIZES = [[360, 740], [600, 866], [820, 1180], [1366, 768]];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function setup(lang, [width, height]) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height }, extraSeedJs: "window.__stubApplyBatches = true; window.__stubRecordTxData = true;" });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [file, a, b] = MUT[MUTATE], src = fs.readFileSync(`app/${file}`, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor: ${MUTATE}`);
    await ctx.route(`**/app/${file}*`, (r) => r.fulfill({ status: 200, contentType: file.endsWith("css") ? "text/css" : file.endsWith("js") ? "text/javascript" : "text/html; charset=utf-8", body: src.replace(a, () => b) })); }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.waitForFunction(() => document.querySelectorAll("#wheelContainer .wheel-seg").length > 0, null, { timeout: 20000 });
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}
const studyMenu = async (page) => { if (await page.evaluate(() => document.getElementById("studyPillarMenu").hidden)) await page.click("#tabStudyBtn"); await page.waitForTimeout(150); };
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const RUN = {
  async stumble(page, tag, w, lang) {
    await page.waitForSelector(".app-nav a.nav-link[href^='hadith-study']", { state: "attached", timeout: 10000 });
    check(`${tag} Modules no longer lists it, and keeps the others`, await page.evaluate(() => !document.querySelector(".app-nav a[href^='stumble']") && !!document.querySelector(".app-nav a[href^='dua-study']") && !!document.querySelector(".app-nav a[href^='asma-study']")));
    await studyMenu(page);
    const m = await page.evaluate(() => { const all = [...document.querySelectorAll("#studyPillarMenu .study-pillar-action")].filter((e) => e.getClientRects().length), a = document.getElementById("tabStumbleLink"), b = document.getElementById("tabVocabularyBtn"), R = (e) => e.getBoundingClientRect(), C = getComputedStyle;
      return { ids: all.map((e) => e.id), text: a.textContent.trim(), h: R(a).height, sameFont: C(a).fontSize === C(b).fontSize && C(a).fontWeight === C(b).fontWeight && C(a).color === C(b).color && Math.abs(R(a).height - R(b).height) <= 22, inside: R(a).left >= 0 && R(a).right <= innerWidth && a.scrollWidth <= a.clientWidth + 1, top: R(document.getElementById("studyPillarMenu")).top }; });
    check(`${tag} it is in the Study menu, just above Options`, m.ids.at(-2) === "tabStumbleLink" && m.ids.at(-1) === "tabStudyOptionsBtn", JSON.stringify(m.ids));
    check(`${tag} its name is in the app's language and looks like its neighbours`, m.text === (lang === "bn" ? "হোঁচটে আনলক" : "Stumble to Unlock") && m.sameFont && m.inside && m.top >= 0, JSON.stringify(m));
    await shot(page, `stumble-${tag}`);
    if (!m.ids.includes("tabStumbleLink")) return;
    await page.click("#tabStumbleLink");
    if (w >= 1024) {
      await page.waitForSelector("iframe[src*='stumble.html']", { timeout: 8000 }).catch(() => {});
      const f = page.frames().find((x) => /stumble\.html/.test(x.url()));
      await f?.waitForSelector("[data-tab]", { timeout: 8000 }).catch(() => {});
      check(`${tag} on a computer it opens as a window with one ← Back, the window's own`, !!f && (await f.locator("[data-back]").count()) === 0 && (await page.locator("[data-pgw-back]").isVisible()) && await page.evaluate(() => document.getElementById("studyPillarMenu").hidden));
    } else {
      await page.waitForURL(/stumble\.html/, { timeout: 8000 }).catch(() => {});
      await page.waitForSelector("[data-back]", { timeout: 8000 }).catch(() => {});
      check(`${tag} it opens, with ← Back`, /stumble\.html\?back=1/.test(page.url()) && (await page.locator("[data-back]").count()) === 1, page.url());
      await page.click("[data-back]"); await page.waitForURL(/quranrevival\.html/, { timeout: 8000 }).catch(() => {});
      check(`${tag} ← Back returns to Quran Study`, /quranrevival\.html/.test(page.url()), page.url());
    }
  },
  async options(page, tag, w) {
    await studyMenu(page); await page.click("#tabStudyOptionsBtn"); await page.waitForTimeout(300);
    const read = () => page.evaluate(() => { const p = document.getElementById("panelStudyOptions"), r = p.getBoundingClientRect(), R = (id) => { const q = document.querySelector(id).getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, w: q.width, h: q.height }; };
      const f = R("#studyOptionsFullBtn"), x = R("#panelStudyOptions .qr-panel-x"), hit = (q, id) => document.elementFromPoint(q.l + q.w / 2, q.t + q.h / 2)?.closest(id) != null;
      return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), iw: innerWidth, ih: innerHeight, dock: Math.round(document.getElementById("tabRow").getBoundingClientRect().top), f, x, fHit: f.w > 0 && hit(f, "#studyOptionsFullBtn"), xHit: hit(x, ".qr-panel-x"), pressed: document.getElementById("studyOptionsFullBtn").getAttribute("aria-pressed"), over: [0.1, 0.35, 0.6, 0.9].every((x) => [0.3, 0.6, 0.9, 0.97].every((y) => { const e = document.elementFromPoint(innerWidth * x, innerHeight * y); return p.contains(e) || !e?.closest("#tabRow"); })), side: document.documentElement.scrollWidth - innerWidth, inScroll: p.scrollWidth - p.clientWidth }; });
    let r = await read(); await shot(page, `options-${tag}`);
    if (w >= 900) {
      check(`${tag} on a computer: a tablet's size, in the middle, no ⛶`, r.w <= 822 && r.w >= 700 && Math.abs(r.l + r.w / 2 - r.iw / 2) <= 12 && r.f.w === 0 && r.t >= 0 && r.xHit, JSON.stringify(r));
      check(`${tag} it uses the height there is`, r.h >= (r.dock - r.t) * 0.95 && r.t <= 40, JSON.stringify(r)); return;
    }
    check(`${tag} ⛶ beside ✕, both finger-sized and reachable`, r.f.w >= 40 && r.f.h >= 40 && r.fHit && r.xHit && r.f.r <= r.x.l && Math.abs(r.f.t - r.x.t) <= 3 && r.x.r <= r.iw, JSON.stringify(r));
    const small = r; await page.click("#studyOptionsFullBtn"); await page.waitForTimeout(200); r = await read(); await shot(page, `options-full-${tag}`);
    check(`${tag} ⛶ fills the whole screen`, r.l <= 0 && r.t <= 0 && r.w >= r.iw - 1 && r.h >= r.ih - 1 && r.pressed === "true" && r.xHit && r.over && r.side <= 0 && r.inScroll <= 0, JSON.stringify(r));
    await page.click("#studyOptionsFullBtn"); await page.waitForTimeout(200); r = await read();
    check(`${tag} ⧉ puts it back`, Math.abs(r.h - small.h) <= 2 && Math.abs(r.t - small.t) <= 2 && r.pressed === "false", JSON.stringify(r));
    await page.click("#studyOptionsFullBtn"); await page.click("#panelStudyOptions .qr-panel-x"); await page.waitForTimeout(150);
    check(`${tag} ✕ closes it`, await page.evaluate(() => document.getElementById("panelStudyOptions").hidden));
    await studyMenu(page); await page.click("#tabStudyOptionsBtn"); await page.waitForTimeout(200); r = await read();
    check(`${tag} it opens the way it was left`, r.h >= r.ih - 1, JSON.stringify(r));
  },
  async form(page, tag) {
    await studyMenu(page); await page.click("#tabReadBtn"); await page.waitForTimeout(500);
    await page.evaluate(() => { const c = document.getElementById("wbwShowToggle"); if (c && !c.checked) { c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); } const s = document.getElementById("ayahSelect"); if (s && s.value !== "5") { s.value = "5"; s.dispatchEvent(new Event("change", { bubbles: true })); } });
    await page.waitForFunction(() => !!document.querySelector('[data-word-occurrence$=":1:5:2"]'), null, { timeout: 8000 }).catch(() => {});
    await page.evaluate(() => document.querySelector('[data-word-occurrence$=":1:5:2"]')?.click());
    const sel = '#quranWordCardMount button[data-word-card-fact="form"]';
    await page.waitForSelector(sel, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(700);
    const b = await page.evaluate((q) => { const e = document.querySelector(q), d = document.querySelector('#quranWordCardMount [data-word-card-fact="dict"]'); if (!e) return null; const r = e.getBoundingClientRect(), k = d.getBoundingClientRect(); return { h: r.height, dh: k.height, bg: getComputedStyle(e).backgroundColor, w: r.width, dw: k.width, cut: e.scrollWidth > e.clientWidth + 1 }; }, sel);
    check(`${tag} the Form block is a button, the size of its neighbours`, !!b && b.h >= 44 && Math.abs(b.h - b.dh) <= 1 && Math.abs(b.w - b.dw) <= 12 && !b.cut, JSON.stringify(b));
    if (!b) return;
    await shot(page, `form-${tag}`);
    await page.click(sel);
    await page.waitForFunction(() => document.querySelector("#quranWordCardMount [data-word-card-allforms]"), null, { timeout: 12000 }).catch(() => {});
    await page.waitForTimeout(300);
    const p = await page.evaluate(() => ({ open: document.querySelector("#quranWordCardMount [data-word-card-allforms]")?.open, rows: [...document.querySelectorAll("#quranWordCardMount [data-word-card-pattern]")].filter((e) => { const r = e.getBoundingClientRect(); return r.height && document.querySelector("#quranWordCardMount [data-word-card-forms-pop]").contains(document.elementFromPoint(r.left + r.width / 2, r.top + 4)); }).length, all: document.querySelectorAll("#quranWordCardMount [data-word-card-pattern]").length }));
    check(`${tag} it opens the Forms card with the list of ten forms unfolded, first and on screen`, p.open === true && p.all === 10 && p.rows >= 3, JSON.stringify(p));
    await shot(page, `form-open-${tag}`);
    await page.click("#quranWordCardMount .word-card-forms-back"); await page.waitForTimeout(300);
    check(`${tag} ← Back returns to the word, on the Form block`, await page.evaluate((q) => !document.querySelector("#quranWordCardMount [data-word-card-forms-pop]") && document.activeElement === document.querySelector(q), sel));
    await page.evaluate(() => [...document.querySelectorAll("#quranWordCardMount .word-card-forms-btn")].find((e) => e.getClientRects().length).click()); await page.waitForTimeout(400);
    check(`${tag} Forms ▸ opens as before, the list folded`, await page.evaluate(() => document.querySelector("#quranWordCardMount [data-word-card-allforms]")?.open === false));
  },
  async note(page, tag) {
    await studyMenu(page); await page.click("#tabNoteBtn");
    const el = await page.waitForSelector("#noteOpener:not([hidden]) iframe", { timeout: 8000 }); let f = null;
    for (let i = 0; i < 100 && !(f && /new=1/.test(f.url())); i++) { f = await el.contentFrame(); await page.waitForTimeout(100); }
    await f.waitForSelector("[data-edit-body]", { timeout: 20000 }); await page.waitForTimeout(900);
    const read = () => f.evaluate(() => { const b = document.querySelector("[data-edit-body]").getBoundingClientRect(), v = document.querySelector("[data-win-ver]")?.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height), ih: innerHeight, scroll: document.documentElement.scrollHeight - innerHeight, side: document.documentElement.scrollWidth - innerWidth, verW: v?.width, iw: innerWidth }; });
    let r = await read(); await shot(page, `note-${tag}`);
    check(`${tag} the writing box reaches the bottom of the window`, r.ih - r.bottom <= 40 && r.ih - r.bottom >= 0, JSON.stringify(r));
    check(`${tag} a blank Note needs no scrolling, and its buttons keep their size`, r.scroll <= 1 && r.side <= 0 && (!r.verW || r.verW < r.iw * 0.9), JSON.stringify(r));
    await f.click("[data-edit-body]", { position: { x: 60, y: r.h - 20 } }); await page.keyboard.type("salam");
    check(`${tag} a tap at the foot of the box types there`, await f.evaluate(() => document.querySelector("[data-edit-body]").textContent.includes("salam")));
    await f.evaluate(() => { document.querySelector("[data-edit-body]").innerHTML = "<p>line</p>".repeat(80); }); await page.waitForTimeout(200); const long = await read();
    check(`${tag} a long Note grows and scrolls`, long.h > r.h && long.scroll > 200, JSON.stringify(long));
  },
};
Object.assign(RUN, {
  async counter(page, tag, w, lang) {
    await studyMenu(page); await page.click("#tabVocabularyBtn");
    await page.waitForSelector("#learnNextSheet [data-ln-list]", { timeout: 15000 }); await page.waitForTimeout(900);
    const read = () => page.evaluate(() => { const s = document.getElementById("learnNextSheet"), R = (e) => e?.getBoundingClientRect(), h = s.querySelector('[data-ln-counter="head"]'), l = s.querySelector('[data-ln-counter="list"]'), b = s.querySelector("[data-vocab-badge]"), box = (q) => q && { l: Math.round(q.left), t: Math.round(q.top), r: Math.round(q.right), b: Math.round(q.bottom) };
      const x = s.querySelector(".ln-close"), T = s.querySelector(".ln-title"), hits = (a, c) => a && c && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1, H = R(h);
      return { head: h?.textContent, list: l?.textContent, words: [h?.dataset.words, l?.dataset.words, b?.dataset.vbWords], hb: box(H), lb: box(R(l)), x: box(R(x)), clash: [...s.querySelector(".ln-head").children].filter((e) => e !== h && R(e).width && hits(H, R(e))).map((e) => e.className), xRow: Math.abs(R(x).top + R(x).height / 2 - (R(s.querySelector(".ln-back")).top + R(s.querySelector(".ln-back")).height / 2)), side: s.querySelector("[data-ln-scroll]").scrollWidth - s.querySelector("[data-ln-scroll]").clientWidth, iw: innerWidth }; });
    let r = await read(); await shot(page, tag);
    check(`${tag} the counter is in the top bar and beside "Hide words I know"`, !!r.head && r.head === r.list && (lang === "bn" ? /^[০-৯,]+টি শব্দ = [০-৯.]+%$/ : /^[0-9,]+ words = [0-9.]+%$/).test(r.head), JSON.stringify(r));
    check(`${tag} it is the badge's own figure`, r.words[0] === r.words[1] && (r.words[2] === undefined || r.words[2] === r.words[0]), JSON.stringify(r.words));
    check(`${tag} nothing overlaps, ✕ keeps its row, all on screen`, !!r.hb && r.clash.length === 0 && r.xRow <= 3 && r.hb.r <= r.iw && r.lb.r <= r.iw && r.side <= 0, JSON.stringify(r));
    const before = Number(r.words[0]);
    await page.click("#learnNextSheet [data-ln-row]"); await page.waitForSelector("[data-word-progress-state='mastered']", { timeout: 12000 }).catch(() => {}); await page.waitForTimeout(500);
    await page.evaluate(() => [...document.querySelectorAll("[data-word-progress-state='mastered']")].find((e) => e.getClientRects().length)?.click()); await page.waitForTimeout(900);
    await page.evaluate((w) => [...document.querySelectorAll("button")].find((e) => e.getClientRects().length && w.test(e.textContent))?.click(), /Back to Le|এরপর শিখুন.*ফির|ফির.*এরপর শিখুন/); await page.waitForTimeout(700);
    r = await read(); check(`${tag} a word marked Mastered moves it on by one`, Number(r.words[0]) === before + 1 && r.head === r.list, JSON.stringify([before, r.words, r.head]));
  },
  async surah(page, tag, w, lang) {
    await page.goto(`${new URL(page.url()).origin}/app/stumble.html`); await page.waitForFunction(() => document.querySelectorAll("#pickSurah option").length === 114, null, { timeout: 15000 });
    const read = () => page.evaluate(() => ({ chips: [...document.querySelectorAll("#noLesson [data-other-ayah][aria-pressed]")].map((e) => +e.dataset.otherAyah), text: [...document.querySelectorAll("#noLesson [data-other-ayah][aria-pressed]")].map((e) => e.textContent.trim()), on: document.querySelector('#noLesson [aria-pressed="true"]')?.dataset.otherAyah, words: document.querySelectorAll("#noLesson [data-other-word]").length, small: [...document.querySelectorAll("#noLesson .btn, #noLesson .word")].filter((e) => e.getBoundingClientRect().height < 40).length, pick: document.getElementById("pickSurah").value + ":" + document.getElementById("pickAyah").value, side: document.documentElement.scrollWidth - innerWidth }));
    await page.selectOption("#pickSurah", "108"); await page.waitForSelector("#noLesson .ayah", { timeout: 12000 }); let r = await read(); await shot(page, tag);
    check(`${tag} Al-Kawthar shows its own three āyāt, none of Al-Fātiḥah's`, r.chips.join() === "1,2,3" && r.text.every((x) => x.includes(lang === "bn" ? "১০৮:" : "108:")) && r.words === 3 && r.small === 0 && r.side <= 0, JSON.stringify(r));
    await page.click('#noLesson [data-other-ayah="2"]'); await page.waitForTimeout(250); r = await read();
    check(`${tag} a tap opens that āyah and the pull-down follows`, r.on === "2" && r.pick === "108:2", JSON.stringify(r));
    await page.selectOption("#pickSurah", "2"); await page.waitForSelector("#noLesson .ayah", { timeout: 15000 }); await page.selectOption("#pickAyah", "255"); await page.waitForTimeout(400); r = await read();
    check(`${tag} a long sūrah shows ten around the āyah`, r.chips.length === 10 && r.chips.includes(255) && r.on === "255", JSON.stringify(r));
    await page.click('#noLesson [data-other-word="3"]'); await page.waitForURL(/quranrevival\.html\?word=2:255:3/, { timeout: 8000 }).catch(() => {});
    await page.waitForSelector("#quranWordCardMount [data-word-card-meaning-bar]", { timeout: 20000 }).catch(() => {});
    check(`${tag} a word opens its Word card`, /word=2:255:3|word=2%3A255/.test(page.url()) && (await page.locator("#quranWordCardMount [data-word-card-meaning-bar]").count()) > 0, page.url());
    await page.goBack(); await page.waitForSelector("#noLesson .ayah", { timeout: 15000 }).catch(() => {}); r = await read();
    check(`${tag} back returns to the same āyah`, r.pick === "2:255", JSON.stringify(r));
    await page.click("#noLesson .btn.primary"); await page.waitForTimeout(250);
    check(`${tag} the lessons are one tap away`, (await page.locator("[data-word]").count()) > 0 && (await page.locator("#noLesson").count()) === 0);
  },
  async guide(page, tag) {
    await page.goto(`${new URL(page.url()).origin}/app/stumble.html`); await page.waitForSelector("#howto", { timeout: 15000 });
    await page.click("#howto"); await page.waitForSelector(".kn-item", { timeout: 8000 }); await page.waitForTimeout(300); await shot(page, tag);
    const r = await page.evaluate(() => { const e = document.getElementById("feature-stumble"); return { t: e?.querySelector("h3").textContent, top: e?.getBoundingClientRect().top, bar: document.querySelector(".vh-top").getBoundingClientRect().bottom, n: e?.querySelectorAll("li").length, side: document.documentElement.scrollWidth - innerWidth }; });
    check(`${tag} "How to use" opens the Stumble guide in Knowledge, its title in view`, /Stumble to Unlock/.test(r.t ?? "") && r.top >= r.bar - 1 && r.top < 300 && r.n >= 10 && r.side <= 0, JSON.stringify(r));
    await page.click("[data-kn-back]"); await page.waitForURL(/stumble\.html/, { timeout: 8000 }).catch(() => {});
    check(`${tag} ← Back returns to Stumble`, /stumble\.html/.test(page.url()), page.url());
  },
});
const jobs = parts.flatMap((p) => LANGS.flatMap((l) => SIZES.map((s) => [p, l, s])));
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) {
  const [p, lang, size] = j, tag = `${p}-${lang}-${size[0]}`; let s;
  try { s = await setup(lang, size); await RUN[p](s.page, tag, size[0], lang); const bad = s.errors.filter((e) => !/ERR_|Failed to load/.test(e)); check(`${tag} no page errors`, !bad.length, bad.join(" | ").slice(0, 250)); }
  catch (e) { check(`${tag} ran to the end`, false, e.message.slice(0, 300)); } finally { await s?.ctx.close(); } } }));
await browser.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
