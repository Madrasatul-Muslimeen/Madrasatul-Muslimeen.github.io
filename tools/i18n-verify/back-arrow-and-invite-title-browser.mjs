// The Owner, 1 Dec 2026: "Back button always indicates by arrow, no text is needed" and the invite link's preview title.
//   node tools/i18n-verify/back-arrow-and-invite-title-browser.mjs [--mutate=NAME]   (needs node serve.js on 8080)
//   --mutate=words    the words are shown beside the arrow again   -> "the way back is the arrow alone" FAILS (wide widths)
//   --mutate=title    the internal "(F-014)" is back in the title  -> "the invite page title is a clean name" FAILS
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !["words", "title"].includes(MUTATE)) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
let html = fs.readFileSync("app/accept-invite.html", "utf8");
if (MUTATE === "title") { if (html.split("<title>MMSA — Accept invite</title>").length !== 2) throw new Error("mutation anchor missing"); html = html.replace("<title>MMSA — Accept invite</title>", "<title>MMSA — Accept invite (F-014)</title>"); }
const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
check("the invite page title is a clean name", title === "MMSA — Accept invite", title);
const bn = fs.readFileSync("app/js/i18n/bn.js", "utf8");
check("its Bangla title is keyed to the same text", bn.includes('"MMSA — Accept invite": "MMSA — আমন্ত্রণ গ্রহণ"'));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const lang of [null, "bn"]) for (const w of [360, 768, 1440]) {
  const tag = `${w}px ${lang || "en"}`;
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width: w, height: 844 } });
  const { page } = await openPage(ctx, "/app/people.html");
  await page.waitForSelector("#navBar details.nav-cat", { state: "attached", timeout: 15000 });
  await page.waitForTimeout(500);
  await page.locator("#topNav .nav-cat-home > summary, #topNav details.nav-cat-home summary").first().click();
  await page.waitForTimeout(200);
  await page.click('.nav-cat-home a[href^="about.html"]');
  await page.waitForSelector("[data-bm-back-link]", { state: "visible", timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
  if (MUTATE === "words") await page.addStyleTag({ content: ".bm-back-text { display: inline !important; }" });
  const info = await page.evaluate(() => {
    const a = document.querySelector("[data-bm-back-link]");
    if (!a) return null;
    const r = a.getBoundingClientRect(), tx = a.querySelector(".bm-back-text"), ar = a.querySelector(".bm-back-arrow");
    return { w: Math.round(r.width), h: Math.round(r.height), textShown: !!tx && getComputedStyle(tx).display !== "none", arrow: ar ? ar.textContent : null, arrowShown: !!ar && getComputedStyle(ar).display !== "none", label: a.getAttribute("aria-label") || "", title: a.title };
  });
  check(`[${tag}] positive control: the way back is on the page`, !!info, "none");
  check(`[${tag}] the way back is the arrow alone`, !!info && !info.textShown && info.arrow === "←" && info.arrowShown, JSON.stringify(info));
  check(`[${tag}] the words stay as its name for a screen reader and a tooltip`, !!info && info.label.length > 3 && info.title === info.label, JSON.stringify(info));
  check(`[${tag}] it is still a 40px or taller tap target`, !!info && info.h >= 40 && info.w >= 40, JSON.stringify(info));
  await ctx.close();
}
await browser.close();
console.log(`==== back arrow alone and the invite page title${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
