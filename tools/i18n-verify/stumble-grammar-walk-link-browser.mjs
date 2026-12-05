// The Grammar approach's walk links to Stumble to Unlock (the Owner's Stumble module; the link shows only once the Architect opens the gate).
// Gate ON is proved by serving app/js/stumble-gate.js as true; gate OFF (--gate=off, and the self-run at the end) by serving it untouched (false).
// The fixture's Approach ids are not the live ones, so the page is given the walk module with "memorise" answering as approach_06 (Grammar); everything else is real.
//   node tools/i18n-verify/stumble-grammar-walk-link-browser.mjs [--gate=off] [--mutate=NAME]
//   --mutate=nogate    the link ignores the gate and shows always                      -> "gate OFF: no link" FAILS (in the gate-off run)
//   --mutate=noback    Stumble ignores back=1 when no list is named                    -> "way back" FAILS
//   --mutate=wrongid   the link is hung on Arabic Writing's walk (approach_05), not Grammar's -> "bound to approach_06" FAILS
//   --mutate=wrongstep the link shows on the question screen, not the grammar step      -> "only on step 1" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const GATE_OFF = process.argv.includes("--gate=off");
const PG = "app/quranrevival.html", MODF = "app/js/approach-walk.js", SP = "app/js/stumble-page.js";
const MUT = {
  nogate: [PG, "way.opensStumble && isStumblePublic() ?", "way.opensStumble ?"],
  noback: [SP, 'if (qs.get("back") === "1") S.back = { kind: "page" };', ""],
  wrongid: [MODF, 'step("Study one grammar point.", "একটি ব্যাকরণের বিষয় পড়ুন।", "Notes", "নোট", { opensStumble:', 'step("Study one grammar point.", "একটি ব্যাকরণের বিষয় পড়ুন।", "Notes", "নোট", { x:'],
  wrongstep: [PG, 'if (screen.kind === "question") body = `<div class="aw-lbl">${escapeHtml(t("The question"))}</div>', 'if (screen.kind === "question") body = `<a class="aw-stumble" data-aw-stumble href="./stumble.html?back=1">x</a><div class="aw-lbl">${escapeHtml(t("The question"))}</div>'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };

// The id binding: the Grammar approach is whatever APPROACH_TEMPLATES calls approach_06, and the link hangs on that walk only (a renumber fails here).
const cat = fs.readFileSync("app/js/catalogue-data.js", "utf8");
check("bound to approach_06: APPROACH_TEMPLATES names approach_06 as the grammar Approach", /id: "approach_06", order: 6, section: 1, name: nameLang\("Language Learning \(Basic Grammar\)"/.test(cat));
const W = await import(`../../${MODF}?${Date.now()}`);
const linked = Object.keys(W.WALKS).filter((id) => W.WALKS[id].steps.some((s) => s.opensStumble));
check("bound to approach_06: the Stumble link hangs on that walk and on no other", linked.length === 1 && linked[0] === "approach_06" && W.WALKS.approach_06.steps[0].opensStumble && !W.WALKS.approach_06.steps.slice(1).some((s) => s.opensStumble), linked.join());

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const alias = (src) => { const a = "export function walkFor(approachId) {"; if (src.split(a).length !== 2) throw new Error("alias anchor"); return src.replace(a, `${a}\n  if (approachId === "memorise") approachId = "approach_06";`); };
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}${GATE_OFF ? " gate off" : " gate on"}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: 860 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (!GATE_OFF) await ctx.route("**/js/stumble-gate.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: fs.readFileSync("app/js/stumble-gate.js", "utf8").replace("STUMBLE_PUBLIC = false", "STUMBLE_PUBLIC = true") }));
  await ctx.route(`**/${MODF}*`, (r) => { let src = fs.readFileSync(MODF, "utf8"); if (MUTATE === "wrongid") { const [, a, b] = MUT.wrongid; if (src.split(a).length !== 2) throw new Error("mutation anchor"); src = src.split(a).join(b).replace('step("Look at the text.", "লেখাটি দেখুন।", "Text", "লেখা"),', 'step("Look at the text.", "লেখাটি দেখুন।", "Text", "লেখা", { opensStumble: { en: "Study grammar in Stumble to Unlock →", bn: "x" } }),'); } r.fulfill({ status: 200, contentType: "application/javascript", body: alias(src) }); });
  if (MUTATE && MUTATE !== "wrongid") { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "application/javascript", body: src.split(a).join(b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'));
  await page.waitForTimeout(800);
  const state = () => page.evaluate(() => { const h = document.getElementById("approachWalkHost"), a = h?.querySelector("[data-aw-stumble]"), sh = h?.querySelector(".aw-sheet"), r = a?.getBoundingClientRect(), sr = sh?.getBoundingClientRect(); return { open: !!sh, text: sh?.innerText ?? "", link: !!a, href: a?.getAttribute("href"), label: a?.textContent.trim(), h: r?.height ?? 0, inside: !!r && !!sr && r.left >= sr.left - 1 && r.right <= sr.right + 1 && r.right <= innerWidth + 1, scrollX: document.documentElement.scrollWidth > innerWidth + 1 }; });
  const press = async (sel) => { await page.evaluate((s) => document.querySelector(`#approachWalkHost ${s}`)?.click(), sel); await page.waitForTimeout(200); };
  await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await page.waitForTimeout(500);
  let s = await state();
  check(`${tag} the Grammar walk opens on its question`, s.open && (lang === "en" ? /grammar point in this āyah/.test(s.text) : /ব্যাকরণ/.test(s.text)), s.text);
  check(`${tag} only on step 1: no Stumble link on the question screen`, !s.link, JSON.stringify(s));
  await press('[data-aw="next"]'); s = await state();
  if (GATE_OFF) {
    check(`${tag} gate OFF: no link into Stumble to Unlock on the grammar step`, /grammar point/i.test(s.text) || /ব্যাকরণ/.test(s.text) ? !s.link : false, JSON.stringify(s));
    check(`${tag} gate OFF: nothing on the sheet points at stumble.html`, await page.evaluate(() => !document.querySelector('#approachWalkHost a[href*="stumble"]')));
  } else {
    check(`${tag} gate ON: the grammar step links to Stumble to Unlock with back=1 (way-back law)`, s.link && s.href === "./stumble.html?back=1", JSON.stringify(s));
    check(`${tag} gate ON: the link reads in the reader's language`, lang === "en" ? /Study grammar in Stumble to Unlock/.test(s.label) : /হোঁচটে আনলক/.test(s.label), s.label);
    check(`${tag} gate ON: the link is finger-sized, inside the sheet, no sideways scroll`, s.h >= 44 && s.inside && !s.scrollX, JSON.stringify(s));
    await press('[data-aw="next"]'); s = await state();
    check(`${tag} gate ON: step 2 (Find it in the āyah) has no link`, !s.link, JSON.stringify(s));
    await press('[data-aw="prev"]');
    if (width === 390 && lang === "en") {
      await Promise.all([page.waitForURL(/stumble\.html\?back=1/, { timeout: 10000 }), page.evaluate(() => document.querySelector("#approachWalkHost [data-aw-stumble]").click())]);
      await page.waitForSelector(".ayah .word", { timeout: 10000 });
      const back = await page.evaluate(() => { const b = document.querySelector("[data-back]"); return { has: !!b, text: b?.textContent.trim(), tab: document.querySelector('[data-tab][aria-pressed="true"]')?.dataset.tab }; });
      check(`${tag} way back: Stumble draws ← Back, on its Lessons tab`, back.has && /Back/.test(back.text) && back.tab === "lesson", JSON.stringify(back));
      await Promise.all([page.waitForURL(/quranrevival\.html/, { timeout: 10000 }), page.evaluate(() => document.querySelector("[data-back]").click())]);
      check(`${tag} way back: ← Back returns to the Qur'an page`, /quranrevival\.html/.test(page.url()), page.url());
    }
  }
  await ctx.close();
}
await browser.close();
if (!GATE_OFF && !MUTATE) {
  const r = spawnSync(process.execPath, [process.argv[1], "--gate=off"], { encoding: "utf8" });
  const line = r.stdout.split("\n").filter((l) => /^====/.test(l)).join(" ") || r.stdout.slice(-200);
  check("gate OFF run: " + line, r.status === 0, r.stdout.slice(-600));
}
console.log(`\n==== Grammar walk -> Stumble link${GATE_OFF ? " (gate off)" : ""}: ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
