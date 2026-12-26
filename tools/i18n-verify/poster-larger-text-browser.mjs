// J187: the Poster page at larger text on a narrow phone. The title was squeezed to one letter a line
// (440px bar at 320px, 24px text) and the two choice buttons ran 32px off the screen.
// Run from the repo root with `node serve.js` on :8080. Mutations: --mutate=nowrap|basis|chooser (--prove lists them).
import { chromium, newContext, openPage } from "./harness.mjs";
import { readFileSync } from "node:fs";

const MUTATIONS = {
  nowrap: ["display: flex; flex-wrap: wrap; align-items: center;", "display: flex; align-items: center;"],
  basis: [".ap-title { flex: 1 1 5rem; }", ".ap-title { flex: 1 1 auto; }"],
  chooser: ["minmax(min(14rem, 100%), 1fr)", "minmax(14rem, 1fr)"],
};
if (process.argv.includes("--prove")) { console.log(Object.keys(MUTATIONS).join(" ")); process.exit(0); }
const mutate = (process.argv.find((a) => a.startsWith("--mutate=")) || "").split("=")[1];
if (mutate && !MUTATIONS[mutate]) { console.error(`unknown mutation ${mutate}`); process.exit(2); }

let pass = 0, fail = 0;
const check = (name, ok, extra = "") => { if (ok) pass++; else fail++; console.log(`  ${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — ${extra}`}`); };

async function open(browser, vw, vh, lang, fs) {
  const ctx = await newContext(browser, { viewport: { width: vw, height: vh }, appLang: lang, accountLang: lang });
  if (mutate) await ctx.route("**/app/ayah-poster.html*", async (route) => {
    const src = readFileSync("app/ayah-poster.html", "utf8");
    const [from, to] = MUTATIONS[mutate];
    if (!src.includes(from)) throw new Error("mutation text not found");
    await route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(from).join(to) });
  });
  const { page } = await openPage(ctx, "/app/ayah-poster.html?surah=2&ayah=282");
  await page.addStyleTag({ content: `html{font-size:${fs}px!important}` });
  await page.waitForTimeout(300);
  return { ctx, page };
}

const browser = await chromium.launch();
for (const [vw, vh] of [[320, 640], [390, 844], [844, 390]]) for (const lang of ["en", "bn"]) for (const fs of [16, 24]) {
  const at = `[${lang} ${vw}x${vh} text ${fs}px]`;
  const { ctx, page } = await open(browser, vw, vh, lang, fs);
  const ch = await page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const bs = [...document.querySelectorAll("[data-ap-choose]")];
    return { n: bs.length, W, right: Math.max(...bs.map((b) => b.getBoundingClientRect().right)), sw: document.documentElement.scrollWidth - W };
  });
  check(`${at} both poster choices are fully on screen`, ch.n === 2 && ch.right <= ch.W + 0.5 && ch.sw <= 0, JSON.stringify(ch));
  await page.click('[data-ap-choose="dawah"]');
  await page.waitForFunction(() => !document.getElementById("apNext").hidden && /282|২৮২/.test(document.getElementById("apTitle").textContent));
  const m = await page.evaluate(() => {
    const box = (id) => document.getElementById(id).getBoundingClientRect();
    const t = box("apTitle"), bar = document.querySelector(".ap-bar").getBoundingClientRect(), W = document.documentElement.clientWidth;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const btns = ["apBack", "apPrev", "apNext"].map((id) => box(id));
    const mid = (r) => (r.top + r.bottom) / 2;
    return {
      titleW: t.width, rem, lines: Math.round(t.height / parseFloat(getComputedStyle(document.getElementById("apTitle")).lineHeight || 1) * 10) / 10,
      titleH: t.height, barH: bar.height, vh: innerHeight,
      off: btns.filter((r) => r.right > W + 0.5 || r.left < 0 || r.height < 40).length,
      oneRow: btns.every((r) => Math.abs(mid(r) - mid(t)) < 6),
      navRow: Math.abs(mid(btns[1]) - mid(btns[2])) < 2,
    };
  });
  check(`${at} the title keeps at least 5 letters' room (no one-letter column)`, m.titleW >= 5 * m.rem - 0.5, JSON.stringify(m));
  check(`${at} the title bar takes at most half of an upright screen / a third when text is normal`, m.barH <= m.vh * (fs === 16 ? 0.2 : 0.4), JSON.stringify(m));
  check(`${at} ← Back, ‹ and › stay on screen, 40px tall, ‹ › together`, m.off === 0 && m.navRow, JSON.stringify(m));
  if (fs === 16 && vw >= 390) check(`${at} at normal text the bar is still one row`, m.oneRow, JSON.stringify(m));
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
