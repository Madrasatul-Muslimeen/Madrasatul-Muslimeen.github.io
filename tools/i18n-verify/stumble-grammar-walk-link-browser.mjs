// The Grammar family's Approach Card links to Stumble to Unlock (the Owner's Stumble module; the link shows only once the Architect opens the gate).
// Updated in place for PCF MSA J198: the link sits in the card's tools (the walk's steps are all on one card now).
// Gate ON is proved by serving app/js/stumble-gate.js as true; gate OFF (--gate=off, and the self-run at the end) by serving it with STUMBLE_PUBLIC explicitly false (stumble-gate-serve.mjs).
// The fixture's Approach ids are not the live ones, so the page is given the content module with "memorise" answering as the Grammar family; everything else is real.
//   node tools/i18n-verify/stumble-grammar-walk-link-browser.mjs [--gate=off] [--mutate=NAME]
//   --mutate=nogate    the link ignores the gate and shows always                      -> "gate OFF: no link" FAILS (in the gate-off run)
//   --mutate=noback    Stumble ignores back=1 when no list is named                    -> "way back" FAILS
//   --mutate=wrongid   the link is hung on Arabic Writing's family (approach_05), not Grammar's -> "bound to approach_06" FAILS
import { gateSource, routeGate } from "./stumble-gate-serve.mjs";
import { chromium, newContext, openPage } from "./harness.mjs";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const GATE_OFF = process.argv.includes("--gate=off");
const PG = "app/quranrevival.html", MODF = "app/js/approach-tools.js", SP = "app/js/stumble-page.js";
const MUT = {
  nogate: [PG, "family.stumble && isStumblePublic()", "family.stumble"],
  noback: [SP, 'if (qs.get("back") === "1") S.back = { kind: "page" };', ""],
  wrongid: [MODF, 'approach_05: "write", approach_06: "grammar"', 'approach_05: "grammar", approach_06: "write"'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };

// The id binding: the Grammar approach is whatever APPROACH_TEMPLATES calls approach_06, and the link hangs on that walk only (a renumber fails here).
const cat = fs.readFileSync("app/js/catalogue-data.js", "utf8");
check("bound to approach_06: APPROACH_TEMPLATES names approach_06 as the grammar Approach", /id: "approach_06", order: 5, section: 1, name: nameLang\("Language Learning \(Basic Grammar\)"/.test(cat));
let toolsSrc = fs.readFileSync(MODF, "utf8");
if (MUTATE === "wrongid") { const [, x, y] = MUT.wrongid; if (toolsSrc.split(x).length !== 2) throw new Error("mutation anchor"); toolsSrc = toolsSrc.replace(x, y); }
const W = await import(`data:text/javascript;base64,${Buffer.from(toolsSrc.replace(/^import .*era-approaches\.js";$/m, "const eraOfName = () => null;")).toString("base64")}`);
const linked = Object.keys(W.FAMILIES).filter((id) => W.FAMILIES[id].stumble);
check("bound to approach_06: only the Grammar family carries the Stumble link, and approach_06 is in it", linked.join() === "grammar" && W.familyIdFor("approach_06") === "grammar" && W.familyIdFor("approach_05") !== "grammar", `${linked.join()} ${W.familyIdFor("approach_06")}`);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const alias = (src) => { const a = 'approach_01: "recite",'; if (src.split(a).length !== 2) throw new Error("alias anchor"); return src.replace(a, `memorise: "grammar", ${a}`); };
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}${GATE_OFF ? " gate off" : " gate on"}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: 860 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await routeGate(ctx, !GATE_OFF); // explicit state either way (stumble-gate-serve.mjs): never the real value
  await ctx.route(`**/${MODF}*`, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: alias(toolsSrc) }));
  if (MUTATE && MUTATE !== "wrongid") { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "application/javascript", body: src.split(a).join(b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'));
  await page.waitForTimeout(800);
  const state = () => page.evaluate(() => { const h = document.querySelector('[data-approach-card]:not(.ac-flow)'), a = h?.querySelector("[data-ac-stumble]"), sh = h?.querySelector(".ac"), r = a?.getBoundingClientRect(), sr = sh?.getBoundingClientRect(); return { open: !!sh, text: sh?.innerText ?? "", link: !!a, href: a?.getAttribute("href"), label: a?.textContent.trim(), h: r?.height ?? 0, inside: !!r && !!sr && r.left >= sr.left - 1 && r.right <= sr.right + 1 && r.right <= innerWidth + 1, scrollX: document.documentElement.scrollWidth > innerWidth + 1 }; });
  await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await page.waitForTimeout(700); // the Owner, 1 Jan 2027: the tools are under Action
  await page.evaluate(() => document.querySelector('[data-approach-card] [data-ac-panel="action"][aria-expanded="false"]')?.click());
  await page.waitForTimeout(700);
  let s = await state();
  check(`${tag} the card opens on the Grammar question`, s.open && (lang === "en" ? /grammar point in this āyah/.test(s.text) : /ব্যাকরণ/.test(s.text)), s.text);
  if (GATE_OFF) {
    check(`${tag} gate OFF: no link into Stumble to Unlock on the card`, s.open && !s.link, JSON.stringify(s));
    check(`${tag} gate OFF: nothing on the card points at stumble.html`, await page.evaluate(() => !document.querySelector('[data-approach-card]:not(.ac-flow) a[href*="stumble"]')));
  } else {
    check(`${tag} gate ON: the card links to Stumble to Unlock with back=1 (way-back law)`, s.link && s.href === "./stumble.html?back=1", JSON.stringify(s));
    check(`${tag} gate ON: the link reads in the reader's language`, lang === "en" ? /Study grammar in Stumble to Unlock/.test(s.label) : /হোঁচটে আনলক/.test(s.label), s.label);
    check(`${tag} gate ON: the link is finger-sized, inside the card, no sideways scroll`, s.h >= 40 && s.inside && !s.scrollX, JSON.stringify(s));
    if (width === 390 && lang === "en") {
      await Promise.all([page.waitForURL(/stumble\.html\?back=1/, { timeout: 10000 }), page.evaluate(() => document.querySelector('[data-approach-card]:not(.ac-flow) [data-ac-stumble]').click())]);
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
console.log(`\n==== Grammar card -> Stumble link${GATE_OFF ? " (gate off)" : ""}: ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
