// Stumble to Unlock: each open list entry also links to the Word Card and the Grammar approach card (QR Lead, 5 Dec 2026). Run from the repository root, serve.js on :8080:
//   node tools/i18n-verify/stumble-list-links-browser.mjs [--mutate=NAME]
// (Stumble itself is hidden until the Owner approves it, so these links need no gate: they only exist on a page nobody reaches yet.)
// Every mutation must make the run fail BY NAME:
//   noword     the Word Card link is never drawn                       -> "an entry met in the lessons offers the Word Card of the first word it was met at"
//   alwaysword the Word Card link is drawn even when never met         -> "an entry the lessons never met has no Word Card link, but keeps the Grammar link"
//   nogrammar  the Grammar link is never drawn                          -> "the Grammar approach link opens the Grammar walk's id"
//   badid      the Grammar link names an Approach the walk does not know -> "the Grammar approach id is the one approach-tools.js knows"
//   noback     the links carry no back=1                                -> "both links carry the way back (back=1)"
//   noleave    the page does not write the entry into its address first -> "← Back from the Word Card reopens the same entry"
import { chromium, newContext, BASE } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const JS = "app/js/stumble-page.js", VIEW = "app/js/stumble-lists-view.js";
const MUT = {
  noword: [VIEW, "const word = m ? `", "const word = false ? `"],
  alwaysword: [VIEW, "const m = met[0], ayah = m?.ayah ?? 2;\n  const word = m ? `", "const m = met[0] ?? { ayah: 2, position: 1 }, ayah = m?.ayah ?? 2;\n  const word = m ? `"],
  nogrammar: [VIEW, "return `<div class=\"bar\" data-entry-out>${word} ${grammar}</div>`;", "return `<div class=\"bar\" data-entry-out>${word}</div>`;"],
  badid: [VIEW, "export const GRAMMAR_APPROACH_ID = \"approach_06\";", "export const GRAMMAR_APPROACH_ID = \"approach_66\";"],
  noback: [VIEW, "?word=1:${m.ayah}:${m.position}&back=1\"", "?word=1:${m.ayah}:${m.position}\""],
  noleave: [JS, "history.replaceState(history.state, \"\", u);\n      } catch { /* the link still opens */ }\n      return;", "} catch { /* the link still opens */ }\n      return;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); if (MUTATE) { fs.writeSync(1, `\n==== stumble-list-links-browser: ${pass} passed, ${fail} failed [MUTATE=${MUTATE}] (stopped at the first failure: a mutation run stops there so it fails fast) ====\n`); process.exit(1); } } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}]`;
  // the fixture's Approach ids are not the catalogue's: its "recite" is a copy of approach_06 (Grammar) here, as a tenant's own copy would be
  const ctx = await newContext(browser, { banner: false, appLang: lang === "bn" ? "bn" : null, viewport: { width, height: 900 }, extraSeedJs: 'DATA.trackables.find((t) => t._id.endsWith("__recite")).sourceTemplateId = "approach_06";' });
  await ctx.addInitScript(() => { try { localStorage.setItem("qr.sessionContext", JSON.stringify({ tenantId: "t", roles: ["owner"] })); } catch { /* none */ } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file.replace("app/", "")}*`, (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: src.split(a).join(b) }); }); }
  const P = await ctx.newPage(); const errors = []; P.on("pageerror", (e) => errors.push(String(e)));
  await P.goto(`${BASE}/app/stumble.html`, { waitUntil: "networkidle" }); await P.waitForSelector(".ayah .word", { timeout: 10000 });
  const ev = (f, a) => P.evaluate(f, a);
  await P.click("#rv"); await P.waitForTimeout(150);
  await P.click('[data-tab="lists"]'); await P.waitForTimeout(150);
  // an entry met in the lessons
  await P.click('#pl-7 [data-entry="pe_p7_majrur"]'); await P.waitForTimeout(150);
  const met = await ev(() => { const b = document.querySelector("#pl-7 [data-goto-ayah]"); return b ? `${b.dataset.gotoAyah}:${b.dataset.gotoWord}` : null; });
  const out = await ev(() => ({ w: document.querySelector("#pl-7 [data-open-word]")?.getAttribute("href") ?? null, g: document.querySelector("#pl-7 [data-open-grammar]")?.getAttribute("href") ?? null, wt: document.querySelector("#pl-7 [data-open-word]")?.textContent.trim() ?? "", hs: [...document.querySelectorAll("#pl-7 [data-open-word], #pl-7 [data-open-grammar]")].map((e) => Math.round(e.getBoundingClientRect().height)) }));
  check(`${tag} an entry met in the lessons offers the Word Card of the first word it was met at`, !!met && out.w === `./quranrevival.html?word=1:${met.split(":")[0]}:${met.split(":")[1]}&back=1`, JSON.stringify({ met, out }));
  const GID = await ev(async () => (await import("/app/js/stumble-lists-view.js")).GRAMMAR_APPROACH_ID);
  const known = await ev(async (id) => (await import("/app/js/approach-tools.js")).familyIdFor(id) === "grammar", GID);
  check(`${tag} the Grammar approach id is the one approach-tools.js knows`, known === true, GID);
  check(`${tag} the Grammar approach link opens the Grammar walk's id`, !!out.g && out.g.includes(`qpWalk=${GID}.0`) && out.g.startsWith("./quranrevival.html?qpSurah=1&qpAyah="), JSON.stringify(out));
  check(`${tag} both links carry the way back (back=1)`, !!out.w && !!out.g && /[?&]back=1$/.test(out.w) && /[?&]back=1$/.test(out.g), JSON.stringify(out));
  check(`${tag} the links are finger-sized and the page has no sideways scroll`, out.hs.length === 2 && out.hs.every((h) => h >= 40) && !(await ev(() => document.documentElement.scrollWidth > innerWidth + 1)), JSON.stringify(out.hs));
  check(`${tag} the links are worded in the reader's language`, lang === "bn" ? /শব্দ কার্ড/.test(out.wt) : /Word Card/.test(out.wt), out.wt);
  // an entry the lessons never met
  const unmet = await ev(() => {
    for (const id of [...document.querySelectorAll("[data-entry]")].map((e) => e.dataset.entry)) {
      if (id.startsWith("form:")) continue;
      document.querySelector(`[data-entry="${id}"]`).click();
      const more = document.querySelector(`[data-entry="${id}"]`).closest("tr").nextElementSibling;
      if (more?.classList.contains("more") && !more.querySelector("[data-goto-ayah]")) return id;
    }
    return null;
  });
  if (unmet) {
    const o2 = await ev((id) => { const more = document.querySelector(`[data-entry="${id}"]`).closest("tr").nextElementSibling; return { w: !!more.querySelector("[data-open-word]"), g: !!more.querySelector("[data-open-grammar]") }; }, unmet);
    check(`${tag} an entry the lessons never met has no Word Card link, but keeps the Grammar link`, o2.w === false && o2.g === true, JSON.stringify({ unmet, o2 }));
  } else check(`${tag} (positive control) an entry the lessons never met was found`, false, "none found");
  // the way back from the Word Card: ← Back reopens the same entry
  await P.click('[data-tab="lists"]').catch(() => {}); await P.waitForTimeout(100);
  if (await ev(() => !document.querySelector('#pl-7 [data-entry="pe_p7_majrur"][aria-expanded="true"]'))) await P.click('#pl-7 [data-entry="pe_p7_majrur"]');
  await P.waitForTimeout(100);
  await Promise.all([P.waitForURL(/quranrevival\.html/, { timeout: 15000 }), P.evaluate(() => document.querySelector("#pl-7 [data-open-word]").click())]);
  await P.waitForFunction(() => !!document.querySelector("#quranWordCardMount [data-word-card-meaning-bar]"), null, { timeout: 25000 }).catch(() => {});
  const wc = await ev(() => ({ card: !!document.querySelector("#quranWordCardMount [data-word-card-meaning-bar]"), back: !!document.querySelector("[data-ayah-card-back], .word-card-back, [data-word-card-back]") }));
  check(`${tag} the link opens the Word Card, with a way back on screen`, wc.card && wc.back, JSON.stringify(wc));
  await P.goBack().catch(() => {}); await P.waitForURL(/stumble\.html/, { timeout: 15000 }).catch(() => {});
  await P.waitForSelector(".ayah .word", { timeout: 15000 }).catch(() => {}); await P.waitForTimeout(500);
  const back = await ev(() => ({ lists: document.querySelector('[data-tab="lists"]')?.getAttribute("aria-pressed"), open: !!document.querySelector('#pl-7 [data-entry="pe_p7_majrur"][aria-expanded="true"]') }));
  check(`${tag} ← Back from the Word Card reopens the same entry`, back.lists === "true" && back.open, JSON.stringify(back));
  // and the Grammar approach card opens the walk, with the same way back
  await Promise.all([P.waitForURL(/quranrevival\.html/, { timeout: 15000 }), P.evaluate(() => document.querySelector("#pl-7 [data-open-grammar]").click())]);
  await P.waitForFunction(() => { const sh = document.querySelector('[data-approach-card]:not(.ac-flow) .ac'); return !!sh && sh.getBoundingClientRect().height > 0; }, null, { timeout: 25000 }).catch(() => {});
  const gw = await ev(() => ({ walk: !!document.querySelector('[data-approach-card]:not(.ac-flow) .ac') && /grammar|ব্যাকরণ/i.test(document.querySelector('[data-approach-card]:not(.ac-flow) .ac-q')?.textContent ?? ""), back: !!document.querySelector('[data-approach-card]:not(.ac-flow) [data-ac-act="leave"]') }));
  check(`${tag} the Grammar approach link opens the Grammar walk, with a way on screen`, gw.walk && gw.back, JSON.stringify(gw));
  await P.goBack().catch(() => {}); await P.waitForURL(/stumble\.html/, { timeout: 15000 }).catch(() => {});
  await P.waitForSelector(".ayah .word", { timeout: 15000 }).catch(() => {}); await P.waitForTimeout(500);
  check(`${tag} ← Back from the Grammar walk reopens the same entry`, await ev(() => document.querySelector('[data-tab="lists"]')?.getAttribute("aria-pressed") === "true" && !!document.querySelector('#pl-7 [data-entry="pe_p7_majrur"][aria-expanded="true"]')));
  check(`${tag} no page errors`, errors.length === 0, errors.join(" | "));
  await ctx.close();
}
await browser.close();
console.log(`\n==== stumble list links: ${pass} passed, ${fail} failed ${MUTATE ? `[MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
