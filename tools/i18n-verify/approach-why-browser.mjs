// "Why this approach?" on the Approach Card (the Owner, 2 Jan 2027). Run from the repository root with serve.js on :8080.
//   --mutate=open     a heading starts open                    -> "every heading starts closed" fails
//   --mutate=noload   the texts are never asked for             -> the text checks fail
//   --mutate=nosave   the Admin's save writes nothing           -> the write checks fail
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
import { DEFAULT_WHY, DEFAULT_TEXTS } from "../../app/js/approach-why-data.js";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SHOT = process.env.SHOT_DIR || "";
const CARD = "app/js/approach-card.js", WHY = "app/js/approach-why.js";
const MUT = {
  open: [CARD, "s = { id: approachId, why: false,", "s = { id: approachId, why: true,"],
  noload: [CARD, "if (s.why) host.why?.load(", "if (false) host.why?.load("],
  nosave: [WHY, "try { await save(templateId, next); form = null; }", "try { form = null; }"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const all = [...new Map(Object.values(DEFAULT_WHY).flat().map((e) => [JSON.stringify(e), e])).values()];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function open(lang, width, admin) {
  const seed = `\nDATA.appSettings = [{ _id: "approachWhy", byApproach: { memorise: ${JSON.stringify(all)} }, textsByApproach: { memorise: ${JSON.stringify(DEFAULT_TEXTS.approach_01)} } }];\n${admin ? 'DATA.users = [{ _id: "test-uid", role: "admin" }];\n' : ""}`;
  const ctx = await newContext(browser, { pcBlocks: false, banner: false, appLang: lang, viewport: { width, height: width < 600 ? 844 : 900 }, extraSeedJs: seed });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  const m = MUTATE ? MUT[MUTATE] : null;
  if (m) await ctx.route(`**/${m[0]}*`, (r) => { const src = fs.readFileSync(m[0], "utf8"); if (src.split(m[1]).length !== 2) throw new Error("mutation anchor"); return r.fulfill({ status: 200, contentType: "application/javascript", body: src.replace(m[1], m[2]) }); });
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay, .mm-splash-overlay').forEach((e) => e.remove()));
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'), null, { timeout: 20000 });
  await page.waitForTimeout(500);
  await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const C = '[data-approach-card="over"]';
const press = async (page, sel) => { await page.evaluate((s) => document.querySelector(s)?.click(), `${C} ${sel}`); await page.waitForTimeout(500); };
const writes = (page) => page.evaluate(() => (window.__stubWriteData || []).filter((x) => x.col === "appSettings"));

for (const [lang, width, admin] of [["en", 390, true], ["bn", 390, false], ["en", 1366, false], ["bn", 820, true]]) {
  const tag = `[${lang} ${width} ${admin ? "admin" : "reader"}]`;
  const { ctx, page, errors } = await open(lang, width, admin);
  const folds = await page.evaluate((c) => [...document.querySelectorAll(`${c} details.ac-fold`)].map((d) => [d.dataset.acFold, d.open]), C);
  check(`${tag} "Why this approach?" is the first heading`, folds[0]?.[0] === "why", JSON.stringify(folds));
  check(`${tag} every heading starts closed`, folds.length >= 4 && folds.every(([, o]) => !o), JSON.stringify(folds));
  await press(page, '[data-ac-fold="why"] summary');
  await page.waitForFunction((c) => { const it = [...document.querySelectorAll(`${c} [data-why-item]`)]; return it.length && it.every((i) => !/Loading|লোড/.test(i.textContent)); }, C, { timeout: 15000 }).catch(() => {});
  const items = await page.evaluate((c) => [...document.querySelectorAll(`${c} [data-why-item]`)].map((i) => ({ ar: i.querySelector(".ac-why-ar")?.textContent ?? "", en: i.querySelector('p[lang="en"]')?.textContent ?? "", bn: i.querySelector('p[lang="bn"]')?.textContent ?? "", ref: i.querySelector(".ac-why-ref")?.textContent ?? "" })), C);
  check(`${tag} all ${all.length} default references are drawn`, items.length === all.length, String(items.length));
  check(`${tag} each has Arabic, English and a reference`, items.length > 0 && items.every((i) => /[\u0600-\u06FF]/.test(i.ar) && i.en && i.ref), JSON.stringify(items.filter((i) => !(i.ar && i.en && i.ref))));
  const noBn = items.filter((i) => !i.bn).length;
  check(`${tag} only the Owner's own hadith has no Bangla`, noBn === 1, String(noBn));
  check(`${tag} no "your Lord" in the English`, !items.some((i) => /your Lord|Lord says/i.test(i.en)), "");
  check(`${tag} the Muslim passage is the study-circle one`, items.some((i) => i.ref === "Sahih Muslim 2699" && i.ar.includes("يتلون كتاب الله")), "");
  // The Owner, 3 Jan 2027: their own words -- the basis and "What does it say?" in Why, their About, and "How do we do it?".
  const words = await page.evaluate((c) => document.querySelector(`${c} [data-why-box]`)?.textContent ?? "", C);
  check(`${tag} the basis and what it says stand in "Why this approach?"`, words.includes("Wahee") && words.includes("Recite at Fajr."), words.slice(0, 120));
  for (const f of ["about", "how"]) await press(page, `[data-ac-fold="${f}"] > summary`);
  const more = await page.evaluate((c) => ({ about: document.querySelector(`${c} [data-ac-fold="about"]`)?.textContent ?? "", how: document.querySelector(`${c} [data-ac-fold="how"]`)?.textContent ?? "" }), C);
  check(`${tag} their About text and "How do we do it?" are drawn`, more.about.includes("before sunrise") && more.how.includes("ONE PAGE at Fajr"), JSON.stringify(more).slice(0, 200));
  const over = await page.evaluate((c) => document.documentElement.scrollWidth - innerWidth, C);
  check(`${tag} no sideways overflow`, over <= 1, String(over));
  if (SHOT) await page.screenshot({ path: `${SHOT}/why-${lang}-${width}.png` });
  const tools = await page.evaluate((c) => !!document.querySelector(`${c} [data-why="toggle"]`), C);
  check(`${tag} Edit references ${admin ? "is offered to the Admin" : "is not offered to a reader"}`, tools === admin);
  if (admin) {
    await press(page, '[data-why="texts"]');
    await page.fill(`${C} [data-why-t="how_en"]`, "Read one page each day.");
    await press(page, '[data-why="savetexts"]'); await page.waitForTimeout(800);
    const tw = (await writes(page)).at(-1);
    check(`${tag} saving the words writes textsByApproach and keeps the rest`, tw?.data?.textsByApproach?.memorise?.how?.en === "Read one page each day." && tw.data.textsByApproach.memorise.about.en.includes("sunrise") && tw.data.byApproach.memorise.length === all.length, JSON.stringify(tw)?.slice(0, 200));
    await press(page, '[data-why="toggle"]');
    await press(page, '[data-why="add"]');
    for (const [f, v] of [["s", "2"], ["a", "255"]]) await page.fill(`${C} [data-why-f="${f}"]`, v);
    await press(page, '[data-why="save"]'); await page.waitForTimeout(800);
    let w = (await writes(page)).at(-1);
    check(`${tag} adding writes appSettings/approachWhy with the new reference`, w?.id === "approachWhy" && w.data?.byApproach?.memorise?.length === all.length + 1 && w.data.byApproach.memorise.at(-1).s === 2, JSON.stringify(w)?.slice(0, 200));
    await press(page, '[data-why="add"]');
    for (const [f, v] of [["s", "2"], ["a", "999"]]) await page.fill(`${C} [data-why-f="${f}"]`, v);
    const before = (await writes(page)).length;
    await press(page, '[data-why="save"]'); await page.waitForTimeout(800);
    check(`${tag} a reference that is not in the Qur'an is refused, nothing written`, (await writes(page)).length === before && await page.evaluate((c) => !!document.querySelector(`${c} [data-why-form]`), C));
    await press(page, '[data-why="cancel"]');
    await press(page, '[data-why="edit"][data-i="0"]');
    await page.fill(`${C} [data-why-f="a"]`, "5"); await page.fill(`${C} [data-why-f="b"]`, "5");
    await press(page, '[data-why="save"]'); await page.waitForTimeout(800);
    w = (await writes(page)).at(-1);
    check(`${tag} editing replaces that entry`, w?.data?.byApproach?.memorise?.[0]?.a === 5, JSON.stringify(w)?.slice(0, 200));
    page.on("dialog", (d) => d.accept());
    await press(page, '[data-why="del"][data-i="0"]'); await page.waitForTimeout(800);
    w = (await writes(page)).at(-1);
    check(`${tag} deleting writes the list without it`, w?.data?.byApproach?.memorise?.length === all.length && w.data.byApproach.memorise[0].s !== 73, JSON.stringify(w)?.slice(0, 200));
  }
  check(`${tag} no page errors`, errors.length === 0, errors.join(" | "));
  await ctx.close();
}
await browser.close();
console.log(`\n  ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
