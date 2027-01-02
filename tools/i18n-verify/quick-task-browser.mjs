// J200 Quick Task (the Owner, 2 Jan 2027): the Quick button after Bookmark, adding an āyah from its card, Play / Read /
// Done / Put back, the stored shape, and the menu row staying whole. Run from the repository root with serve.js running.
//   MUTATE=done   "Done" writes no doneAt (the item must then stay in the list: the Done check fails)
//   MUTATE=nav    the menu draws no Quick button
import fs from "node:fs";
import { chromium, newContext, BASE } from "./harness.mjs";
import { splitItems, cleanItem, canPlay } from "../../app/js/quick-task-model.js";

let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name}${detail ? `\n        ${detail}` : ""}`); }
}
const MUTATE = process.env.MUTATE || "";
const SHOTS = process.env.QT_SHOTS || "";

console.log("== the stored shape ==");
{
  check("an unknown kind, a bad key and a key of another kind are refused", !cleanItem({ kind: "x", key: "x_1" }) && !cleanItem({ kind: "ayah", key: "ayah_1.2" }) && !cleanItem({ kind: "dua", key: "ayah_1_1" }));
  check("markup is stripped from stored words", cleanItem({ kind: "dua", key: "dua_1", title: "<b>x</b>" }).title === "b x /b");
  const both = splitItems({ a: { kind: "dua", key: "dua_1", addedAt: 2 }, b: { kind: "dua", key: "dua_2", addedAt: 1 }, c: { kind: "dua", key: "dua_3", doneAt: 5 } });
  check("learnt items leave the list and are kept", both.live.map((i) => i.key).join() === "dua_2,dua_1" && both.learnt.map((i) => i.key).join() === "dua_3");
  check("only an āyah has a recording to play", canPlay(cleanItem({ kind: "ayah", key: "ayah_2_255", surah: 2, ayah: 255 })) && !canPlay(cleanItem({ kind: "hadith", key: "hadith_1" })));
}

const SEED = `(function () { window.__stubApplyBatches = true; window.__DATA = DATA; DATA.userPrefs = []; })();`;
async function ctxFor(browser, { width, height = 800, lang = "en" }) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, viewport: { width, height }, extraSeedJs: SEED });
  await ctx.route((u) => !["localhost", "www.gstatic.com", "cdn.jsdelivr.net"].includes(u.hostname), (r) => r.abort());
  if (MUTATE === "nav") await ctx.route("**/js/nav.js", (r) => r.fulfill({ contentType: "text/javascript; charset=utf-8", body: fs.readFileSync("app/js/nav.js", "utf8").replace("cats.push(`<button type=\"button\" class=\"nav-quick\"", "void (`<button type=\"button\" class=\"nav-quick\"") }));
  if (MUTATE === "done") await ctx.route("**/js/quick-task.js", (r) => r.fulfill({ contentType: "text/javascript; charset=utf-8", body: fs.readFileSync("app/js/quick-task.js", "utf8").replace("doneAt: learnt ? Date.now() : null", "doneAt: null") }));
  return ctx;
}
async function open(ctx, path) {
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${BASE}/app/${path}`, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { for (const el of document.querySelectorAll('[id*="splash"], .mm-splash-overlay')) el.remove(); });
  return { page, errors };
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
const stored = (page) => page.evaluate(() => (window.__DATA.userPrefs || [])[0]?.quickTask?.items ?? {});

const browser = await chromium.launch();

console.log("\n== the menu row: Quick after Bookmark, no word cut, 40px to press ==");
for (const lang of ["en", "bn"]) for (const [w, h] of [[320, 640], [390, 844], [430, 900], [768, 1024], [1280, 800]]) {
  const ctx = await ctxFor(browser, { width: w, height: h, lang });
  const { page } = await open(ctx, "records.html");
  await page.waitForSelector(".nav-quick", { timeout: 6000 }).catch(() => {});
  const m = await page.evaluate(() => {
    const q = document.querySelector(".nav-quick");
    if (!q) return null;
    const r = q.getBoundingClientRect();
    const cats = [...document.querySelectorAll(".nav-cat > summary")].filter((s) => s.getClientRects().length);
    const bm = document.querySelector(".nav-cat-bookmark").getBoundingClientRect();
    const corner = document.getElementById("zabCorner");
    return { w: r.width, h: r.height, right: r.right, after: r.left >= bm.right - 1, sameRow: Math.abs(r.top - bm.top) < 4,
      cut: cats.filter((s) => s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent),
      sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
      corner: !!corner && getComputedStyle(corner).display !== "none" };
  });
  check(`${w}px ${lang}: Quick sits after Bookmark on the same row, 40px or more, on screen`, m && m.after && m.sameRow && m.w >= 40 && m.h >= 40 && m.right <= w + 1, JSON.stringify(m));
  check(`${w}px ${lang}: no menu word is cut and nothing scrolls sideways`, m && !m.cut.length && !m.sideways, JSON.stringify(m));
  if (w < 768) check(`${w}px ${lang}: the floating 🧰 is gone`, m && !m.corner);
  if (w === 390 || w === 320) await shot(page, `menu-${w}-${lang}`);
  await ctx.close();
}

for (const [width, height, lang] of [[390, 844, "en"], [1280, 800, "en"], [390, 844, "bn"]]) {
  console.log(`\n== add, play, read, done (${width}px ${lang}) ==`);
  const ctx = await ctxFor(browser, { width, height, lang });
  const { page, errors } = await open(ctx, "quranrevival.html?ayahCard=2:255");
  await page.waitForSelector("[data-ayah-sheet-quick]", { timeout: 12000 }).catch(() => {});
  const has = await page.$("[data-ayah-sheet-quick]");
  check("the Āyah card has Add to Quick Task", !!has);
  if (has) {
    check("nothing of Quick Task is read before it is asked for (I9)", await page.evaluate(() => !(window.__fsLog || []).some((r) => r.col === "userPrefs" && /quick/i.test(JSON.stringify(r)))));
    await page.click("[data-ayah-sheet-more]");
    await shot(page, `card-${width}-${lang}`);
    await has.click();
    await page.waitForFunction(() => Object.keys((window.__DATA.userPrefs || [])[0]?.quickTask?.items ?? {}).length > 0, null, { timeout: 6000 }).catch(() => {});
    const it = (await stored(page)).ayah_2_255;
    check("it is saved with its own words", it && it.surah === 2 && it.ayah === 255 && it.ar.length > 100 && it.en.length > 50 && it.addedAt > 0, JSON.stringify(it)?.slice(0, 200));
    const merged = await page.evaluate(() => (window.__stubWriteData || []).filter((w) => w.col === "userPrefs").every((w) => w.merge));
    check("every userPrefs write is a merge", merged);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    // back to the page itself, then the menu's button
    await page.evaluate(() => document.querySelector("[data-ayah-sheet] [data-ayah-sheet-close]")?.click());
    await page.waitForTimeout(300);
    const q = page.locator(".nav-quick");
    check("the menu button can be seen", await q.isVisible());
    await q.click();
    await page.waitForSelector('[data-zab-qitem="ayah_2_255"]', { timeout: 8000 }).catch(() => {});
    check("the panel lists it under Quick Task", !!(await page.$('#zabPanel [data-zab-qitem="ayah_2_255"]')) && (await page.getAttribute("#zabPanel [data-zab-quick]", "aria-pressed")) === "true");
    await shot(page, `panel-${width}-${lang}`);
    const room = await page.evaluate(() => { const b = document.querySelector("#zabPanel .zab-body").getBoundingClientRect(), c = document.querySelector("#zabPanel [data-zab-qitem]").getBoundingClientRect(); return { body: b.height, card: c.height, whole: c.bottom <= b.bottom + 1 }; });
    check("the first card is whole in the panel (the panel is not frozen at its loading size)", room.whole, JSON.stringify(room));
    const small = await page.evaluate(() => [...document.querySelectorAll("#zabPanel button")].filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 40).map((b) => b.textContent));
    check("every button in the panel is 40px or more", !small.length, small.join(", "));
    await page.evaluate(() => { window.__plays = []; HTMLMediaElement.prototype.play = function () { window.__plays.push(this.src); return Promise.resolve(); }; });
    await page.click("#zabPanel [data-zab-qplay]");
    await page.waitForTimeout(500);
    const plays = await page.evaluate(() => window.__plays);
    check("Play starts the āyah's recitation", plays.some((s) => /002.*255|\/2\/255\./.test(s)), plays.join(" "));
    check("the repeat strip shows with Stop", !!(await page.$("#zabPanel .zab-q-strip [data-zab-qstop]")));
    await shot(page, `playing-${width}-${lang}`);
    await page.click("#zabPanel [data-zab-qstop]");
    check("Stop takes the strip away", !(await page.$("#zabPanel .zab-q-strip")));
    await page.click("#zabPanel [data-zab-qread]");
    check("Read shows the words and the meaning", !!(await page.$("#zabPanel .zab-q-read .zab-q-tr")));
    await shot(page, `read-${width}-${lang}`);
    await page.click("#zabPanel p [data-zab-quick]");
    await page.waitForSelector("#zabPanel [data-zab-qdone]");
    await page.click("#zabPanel [data-zab-qdone]");
    await page.waitForSelector("#zabPanel [data-zab-qlearnt]", { timeout: 6000 }).catch(() => {});
    check("Done takes it off the list and keeps it", !(await page.$("#zabPanel .zab-q [data-zab-qdone]")) && (await stored(page)).ayah_2_255?.doneAt > 0);
    if (await page.$("#zabPanel [data-zab-qlearnt]")) {
      await page.click("#zabPanel [data-zab-qlearnt]");
      await page.click("#zabPanel [data-zab-qback]");
      await page.waitForSelector("#zabPanel [data-zab-qdone]", { timeout: 6000 }).catch(() => {});
      check("Put back returns it to the list", !!(await page.$("#zabPanel [data-zab-qdone]")));
    }
    await page.click('#zabPanel [data-zab-nav="list"]');
    await page.waitForSelector("#zabPanel [data-zab-new-pocket]", { timeout: 6000 }).catch(() => {});
    check("the Pockets tab shows the pockets", !!(await page.$("#zabPanel [data-zab-new-pocket]")));
    await page.click("#zabPanel [data-zab-close]");
    check("closing hides the panel", await page.evaluate(() => document.getElementById("zabPanel").hidden));
  }
  check("no page error", !errors.length, errors.join(" | "));
  await ctx.close();
}

await browser.close();
console.log(`\nquick-task-browser: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
