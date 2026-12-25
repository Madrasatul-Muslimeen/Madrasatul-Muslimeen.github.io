// J171 -- the Asma ul Husna app (app/asma.html, css/asma.css) with the phone's text set larger.
// The page's base text was a fixed 16px, so with larger text the "99 Names" / "Groups" tabs, "← Back to …",
// "Mark as studied", a cited āyah's or hadith's reference ("Al-Faatiha 1:1") and "Open in Hadith ↗" stayed 16px.
// And the top row's title ("Asma ul Husna") could not shrink and could not wrap, so on a 320px phone it ran
// underneath the EN/বাং and Night/Light switches even at normal text (and at 390px with text 22px).
// Now the base is 1rem (exactly the same at normal text), the title keeps its own width, and when it cannot share
// the line with the switches, the switches take a line of their own, on the right.
//
// For each width (320/390/600/768/1024/1280, and short wide screens 844x390 and 915x412), en and bn, text
// 16/20/22/24px, on the 99 Names, Groups, a group, a Name with cited āyāt (1) and a Name with a cited hadith (99):
//   (a) each piece grows with the text (size at N px = 16 x N/16);
//   (b) the title sits inside its own box and does not run under the switches; the switches are inside the window;
//   (c) at normal text (16px), from 390px up, the title and the switches still share one line, as before; when
//       they cannot, the switches sit on the right;
//   (d) nothing scrolls sideways, and every button and link on screen sits inside the window.
//   (e) at normal text (16px) every size is exactly 16px, as before.
// Mutations rewrite the SERVED css/asma.css by route, never the file on disk (every occurrence; "mutation text not
// found" if none):
//   --mutate=base     the page's base back to 16px          -> "(a) … grows" fails
//   --mutate=nowrap   the top row may not wrap again         -> "(b) title inside its box" fails at 320
//   --mutate=left     the switches' own line not on the right -> "(c) switches on their own line sit on the right" fails
//   (A first "shrink" mutation -- the title allowed to shrink -- passed: a wrapping row breaks its lines at each
//    piece's own width before anything shrinks, so that rule was not needed and is not in the fix.)
//   --mutate=wrap16   the switches always on their own line  -> "(c) one line at normal text" fails
//   --mutate=wide     the EN/বাং switch made 30rem wide        -> "(d) inside the window" fails
//
//   node tools/apps/build-app.mjs qr && node tools/apps/serve-app.mjs build/qr &   (serves :8082)
//   node tools/apps/qr-verify/asma-larger-text-browser.mjs [--mutate=<name>]
import "./_root.mjs";
import { chromium } from "playwright";

const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
const MUT = arg("mutate") || "";
const base = process.env.QR_BASE;
const MUTS = {
  base: [["  font: 1rem/1.5 system-ui,", "  font: 16px/1.5 system-ui,"]],
  nowrap: [[".qa-top-row { display: flex; flex-wrap: wrap;", ".qa-top-row { display: flex;"]],
  left: [[".qa-switches { display: flex; gap: 8px; flex: 0 0 auto; margin-left: auto; }", ".qa-switches { display: flex; gap: 8px; flex: 0 0 auto; }"]],
  wrap16: [[".qa-switches { display: flex; gap: 8px; flex: 0 0 auto; margin-left: auto; }", ".qa-switches { display: flex; gap: 8px; flex: 0 0 auto; margin-left: auto; } .qa-title { flex-basis: 100%; }"]],
  wide: [[".qa-seg { display: inline-flex;", ".qa-seg { min-width: 30rem; display: inline-flex;"]],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);

let pass = 0, fail = 0, mutApplied = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};

// [label, selector, views it shows on]
const PIECES = [
  ["the 99 Names tab", '.qa-tabs [data-qa-tab="names"]', "all"],
  ["the Groups tab", '.qa-tabs [data-qa-tab="groups"]', "all"],
  ["← Back", ".qa-back", "name"],
  ["Mark as studied", ".qa-studied", "name"],
  ["a cited reference", ".asmax-cited-ref", "name"],
  ["Open in Hadith", ".asmax-cited-open", "name99"],
  ["a group row's title", ".qa-row-title", "group"],
];
const VIEWS = [["names", "#v=names"], ["groups", "#v=groups"], ["group", null], ["name1", "#v=name&n=1"], ["name99", "#v=name&n=99"]];
const SIZES = [
  [320, 640], [390, 844], [600, 900], [768, 1024], [1024, 768], [1280, 800], [844, 390], [915, 412],
];
const FONTS = [16, 20, 22, 24];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const [w, h] of SIZES) for (const lang of ["en", "bn"]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem("mm_app_lang", l); localStorage.setItem("mm_disable_service_worker", "1"); localStorage.setItem("mm_disable_screensaver", "1"); } catch {}
  }, lang);
  if (MUT) await ctx.route("**/css/asma.css*", async (route) => {
    const res = await route.fetch(); let body = await res.text();
    for (const [a, b] of MUTS[MUT]) {
      const n = body.split(a).length - 1;
      if (!n) throw new Error(`mutation text not found: ${a}`);
      body = body.split(a).join(b); mutApplied += n;
    }
    await route.fulfill({ response: res, body });
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const tag = `${w}x${h} ${lang}`;
  try {
    // The group view's id is read off the Groups list, so it always names a real group.
    await page.goto(`${base}/app/asma.html#v=groups`);
    await page.waitForSelector("[data-qa-group]");
    const g = await page.getAttribute("[data-qa-group]", "data-qa-group");
    for (const [view, hash0] of VIEWS) {
      const hash = hash0 || `#v=group&g=${encodeURIComponent(g)}`;
      await page.goto(`${base}/app/asma.html${hash}`);
      await page.reload(); // a hash-only goto does not re-render; reload lands on the view itself
      const ready = { names: ".qa-grid", groups: "[data-qa-group]", group: ".qa-row-title", name1: ".asmax-cited-ref", name99: ".asmax-cited-open" }[view];
      await page.waitForSelector(ready, { state: "visible" });
      const pieces = PIECES.filter(([, , on]) => on === "all" || on === view || (on === "name" && /^name\d/.test(view)));
      const m = {};
      for (const fs of FONTS) {
        m[fs] = await page.evaluate(([fs, pieces]) => {
          document.documentElement.style.fontSize = fs + "px";
          const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
          const sizes = {};
          for (const [label, sel] of pieces) {
            const els = [...document.querySelectorAll(sel)].filter(vis);
            sizes[label] = [...new Set(els.map((e) => parseFloat(getComputedStyle(e).fontSize)))];
          }
          const R = (e) => e.getBoundingClientRect();
          const title = document.querySelector(".qa-title"), sw = document.querySelector(".qa-switches");
          const parts = [...title.children].map(R);
          const t = R(title), s = R(sw);
          const overlap = !(t.right <= s.left + 0.5 || s.right <= t.left + 0.5 || t.bottom <= s.top + 0.5 || s.bottom <= t.top + 0.5);
          const inBox = parts.every((r) => r.left >= t.left - 0.5 && r.right <= t.right + 0.5) && [...title.children].every((e) => e.scrollWidth <= e.clientWidth + 1);
          const oneLine = Math.abs((t.top + t.bottom) / 2 - (s.top + s.bottom) / 2) < 8;
          const row = R(title.parentElement), onRight = Math.abs(s.right - row.right) < 1;
          const outside = [...document.querySelectorAll("button, a, select, input")].filter(vis)
            .filter((e) => !e.closest("[hidden]") && !e.closest("svg"))
            .map((e) => [e, R(e)]).filter(([, r]) => r.left < -0.5 || r.right > innerWidth + 0.5)
            .map(([e, r]) => `${(e.textContent || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 24)} ${r.left | 0}-${r.right | 0}`);
          return { sizes, overlap, inBox, oneLine, onRight, swIn: s.left >= -0.5 && s.right <= innerWidth + 0.5, docW: document.documentElement.scrollWidth, vw: innerWidth, outside };
        }, [fs, pieces]);
      }
      {
        const v = `${tag} ${view}`;
        for (const [label] of pieces) {
          const s16 = m[16].sizes[label];
          check(`(e) ${label} is 16px at normal text ${v}`, s16.length > 0 && s16.every((x) => Math.abs(x - 16) < 0.05), JSON.stringify(s16));
          for (const fs of FONTS.slice(1)) {
            const sN = m[fs].sizes[label];
            check(`(a) ${label} grows at text ${fs}px ${v}`, sN.length > 0 && sN.every((x) => Math.abs(x - fs) < 0.05), JSON.stringify(sN));
          }
        }
        for (const fs of FONTS) {
          const r = m[fs];
          check(`(b) title inside its box at text ${fs}px ${v}`, r.inBox);
          check(`(b) title clear of the switches at text ${fs}px ${v}`, !r.overlap);
          check(`(b) switches inside the window at text ${fs}px ${v}`, r.swIn);
          if (!r.oneLine) check(`(c) switches on their own line sit on the right at text ${fs}px ${v}`, r.onRight);
          check(`(d) nothing scrolls sideways at text ${fs}px ${v}`, r.docW <= r.vw, `${r.docW} > ${r.vw}`);
          check(`(d) every button and link inside the window at text ${fs}px ${v}`, r.outside.length === 0, r.outside.slice(0, 4).join("; "));
        }
        if (w >= 390) check(`(c) one line at normal text (title beside the switches) ${v}`, m[16].oneLine);
      }
      if (process.env.SHOTS && (view === "name1" || view === "names")) {
        for (const fs of [16, 22]) {
          await page.evaluate((fs) => { document.documentElement.style.fontSize = fs + "px"; scrollTo(0, 0); }, fs);
          await page.screenshot({ path: `${process.env.SHOTS}/j171-${w}x${h}-${lang}-${view}-${fs}.png` });
        }
      }
      await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    }
  } catch (err) {
    check(`${tag} ran to the end`, false, String(err.message).split("\n")[0]);
  }
  await ctx.close();
}
await browser.close();
if (MUT) { console.log(`mutation ${MUT}: ${mutApplied} replacement(s) served`); if (!mutApplied) { console.log("FAIL mutation text not found"); process.exit(1); } }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
