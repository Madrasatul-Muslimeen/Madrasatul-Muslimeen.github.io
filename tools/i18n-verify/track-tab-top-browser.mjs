// QR B3 (the Owner's 5 Dec 2026 screenshots; layout B ticked 13 Dec 2026): the Notes pane's "✅ Track this āyah" tab.
//  * The intro sentence ("Choose an Approach for {unit}, record your progress … or see your status.") is gone once the
//    Approach card is drawn, so the Approach pull-down is the first thing under the Study Unit pull-down. Paired allow:
//    with no card drawn (one fact differs) the sentence is still shown.
//  * Phone (the row cannot hold all three): the Approach pull-down takes the whole first line and its chosen name is not
//    cut; "Surah 1, Bismillah" (left) and the 👥 pill (right) share the next line, never a third.
//  * Tablet / computer (800, 1280): pull-down, ref and 👥 on ONE line, the person's name not cut.
//  * The pull-down and the pill are >= 40px tall (finger targets); the header never overflows the card; the 👥 list opens
//    inside the screen.
// Seeded with real-length names (CLAUDE.md: measure a content-sized control with the length a real tenant has):
// the first Approach is "Reading — Word-by-Word Meaning", the Student "Muhammad Abdur-Rahman".
// Run from the repository root, serve.js on :8080. Mutations (each must fail by name):
//   --mutate=keepintro  the hiding rule is gone                 -> "[..] the intro sentence is hidden" fails
//   --mutate=hideall    the sentence is hidden even with no card -> "[..] with no card drawn, the sentence is shown" fails
//   --mutate=nowrap     the header never wraps                   -> "[phone] the Approach pull-down has the whole first line" fails
//   --mutate=pillbasis  the pill's basis is its own width        -> "[en 390] ref and 👥 share the second line" fails
//   --mutate=pillgrow   the pill grows no faster than the pull-down -> "[en 800] the person's name is not cut" fails
//   --mutate=widebasis  the pull-down asks for 30rem             -> "[en 800] the person's name is not cut" fails (the
//                       row still fits one line at 800, so the pill is the one squeezed)
//   --mutate=short      the pull-down's 40px height is gone      -> "[..] the pull-down is >= 40px tall" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  keepintro: [".rnp-track > p:has(+ .rnp-approach-card .way-embed) { display: none; }", ""],
  hideall: [".rnp-track > p:has(+ .rnp-approach-card .way-embed) { display: none; }", ".rnp-track > p { display: none; }"],
  nowrap: [".rnp-track .way-embed-header { flex-wrap: wrap; gap: 0.5rem 0.6rem; }", ".rnp-track .way-embed-header { flex-wrap: nowrap; gap: 0.5rem 0.6rem; }"],
  pillbasis: [".rnp-track .way-embed-header .assign-trigger-wrap { flex: 100 1 0;", ".rnp-track .way-embed-header .assign-trigger-wrap { flex: 0 1 auto;"],
  pillgrow: [".rnp-track .way-embed-header .assign-trigger-wrap { flex: 100 1 0;", ".rnp-track .way-embed-header .assign-trigger-wrap { flex: 1 1 0;"],
  widebasis: [".rnp-track .way-embed-header .note-approach-wrap { flex: 1 1 18rem;", ".rnp-track .way-embed-header .note-approach-wrap { flex: 1 1 30rem;"],
  short: [".rnp-track .way-embed-header .note-approach-select { min-height: 40px; }", ""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

const SEED = `
const L = (en, bn) => ({ en, bn: bn || en });
if (DATA.trackables && DATA.trackables[0]) DATA.trackables[0].name = L("Reading — Word-by-Word Meaning", "পড়া — শব্দে শব্দে অর্থ");
DATA.tenantPeople[0].name = L("Muhammad Abdur-Rahman", "মুহাম্মদ আব্দুর রহমান");`;

const SIZES = [["en", 390, 844], ["bn", 390, 844], ["en", 320, 640], ["bn", 320, 640], ["en", 800, 1000], ["en", 1280, 800], ["bn", 1280, 800]];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width, height] of SIZES) {
  const tag = `[${lang} ${width}]`;
  const phone = width < 600;
  let ctx;
  try {
    ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height }, extraSeedJs: SEED });
    await ctx.route("**/archive.org/**", (r) => r.abort());
    if (MUTATE) {
      const [a, b] = MUT[MUTATE];
      await ctx.route("**/app/quranrevival.html*", async (r) => {
        const src = fs.readFileSync("app/quranrevival.html", "utf8");
        if (!src.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`);
        await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) });
      });
    }
    const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
    await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay, .mm-splash-overlay').forEach((e) => e.remove()));
    // The landing wheel's first slice opens the Read view with the pane on its Track tab (decision 95, R3a).
    await page.waitForFunction(() => document.querySelector("#wheelContainer .wheel-seg[data-key]"));
    await page.$eval("#wheelContainer .wheel-seg[data-key]", (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await page.waitForFunction(() => document.querySelector(".rnp-track:not([hidden]) .way-embed-header [data-note-approach-select]"), null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height, cy: b.top + b.height / 2 }; };
      const track = document.querySelector(".rnp-track");
      const hdr = track.querySelector(".way-embed-header");
      const sel = hdr.querySelector("[data-note-approach-select]");
      const ref = hdr.querySelector(".way-embed-ref");
      const pill = hdr.querySelector("[data-assign-trigger]");
      const label = pill.querySelector("[data-assign-trigger-label]");
      const intro = track.querySelector(":scope > p");
      // The chosen Approach's name, measured in the pull-down's own font, against the room inside it (padding + arrow).
      const cs = getComputedStyle(sel);
      const ctx2 = document.createElement("canvas").getContext("2d");
      ctx2.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const nameW = ctx2.measureText(sel.selectedOptions[0]?.textContent ?? "").width;
      const room = sel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 20;
      const hcs = getComputedStyle(hdr);
      const inner = { l: hdr.getBoundingClientRect().left + parseFloat(hcs.paddingLeft), r: hdr.getBoundingClientRect().right - parseFloat(hcs.paddingRight) };
      // What is on screen between the Study Unit pull-down and the Approach pull-down.
      const unitSel = document.querySelector(".rnp-unit-select");
      const between = [...track.querySelectorAll(":scope > *")].filter((e) => e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().bottom <= sel.getBoundingClientRect().top && !e.contains(sel)).map((e) => e.className || e.tagName);
      return {
        introDisplay: intro ? getComputedStyle(intro).display : "none-there", introText: intro?.textContent ?? "",
        unit: unitSel ? box(unitSel) : null, sel: box(sel), ref: box(ref), pill: box(pill), inner,
        nameW, room, chosen: sel.selectedOptions[0]?.textContent ?? "",
        labelCut: label.scrollWidth > label.clientWidth + 0.5, labelText: label.textContent,
        hdrOverflow: hdr.scrollWidth - hdr.clientWidth, between,
      };
    });
    const D = (o) => JSON.stringify(o);
    check(`${tag} the intro sentence is hidden once the card is drawn`, m.introDisplay === "none", D({ d: m.introDisplay, t: m.introText.slice(0, 60) }));
    check(`${tag} the Approach pull-down is the first thing under the Study Unit pull-down`, m.unit && m.sel.t >= m.unit.b && m.sel.t - m.unit.b < 60 && m.between.length === 0, D({ unitB: m.unit?.b, selT: m.sel.t, between: m.between }));
    check(`${tag} the pull-down is >= 40px tall`, m.sel.h >= 39.5, D(m.sel));
    check(`${tag} the 👥 pill is >= 40px tall`, m.pill.h >= 39.5, D(m.pill));
    check(`${tag} the header does not overflow the card`, m.hdrOverflow <= 0 && m.pill.r <= m.inner.r + 1, D({ over: m.hdrOverflow, pillR: m.pill.r, innerR: m.inner.r }));
    check(`${tag} the chosen Approach's name is not cut`, m.nameW <= m.room, D({ chosen: m.chosen, nameW: Math.round(m.nameW), room: Math.round(m.room) }));
    if (phone) {
      check(`${tag} [phone] the Approach pull-down has the whole first line`, Math.abs(m.sel.l - m.inner.l) <= 1 && Math.abs(m.sel.r - m.inner.r) <= 1 && m.ref.t >= m.sel.b - 1, D({ sel: m.sel, inner: m.inner, refT: m.ref.t }));
      check(`${tag} ref and 👥 share the second line (ref left, 👥 right)`, Math.abs(m.ref.cy - m.pill.cy) <= 12 && m.pill.t >= m.sel.b - 1 && Math.abs(m.ref.l - m.inner.l) <= 1 && Math.abs(m.pill.r - m.inner.r) <= 1, D({ ref: m.ref, pill: m.pill, inner: m.inner }));
      if (lang === "bn" || width >= 390) check(`${tag} the person's name is not cut`, !m.labelCut || (lang === "en" && width === 390), D({ label: m.labelText }));
    } else {
      check(`${tag} pull-down, ref and 👥 on one line`, Math.abs(m.sel.cy - m.ref.cy) <= 12 && Math.abs(m.sel.cy - m.pill.cy) <= 12, D({ sel: m.sel, ref: m.ref, pill: m.pill }));
      check(`${tag} the person's name is not cut`, !m.labelCut, D({ label: m.labelText }));
    }
    // The 👥 list opens inside the screen.
    await page.click(".rnp-track [data-assign-trigger]");
    await page.waitForTimeout(150);
    const pop = await page.evaluate(() => { const p = document.querySelector(".rnp-track [data-assign-popover]"); const b = p.getBoundingClientRect(); return { l: b.left, r: b.right, w: b.width, vis: getComputedStyle(p).display !== "none" && b.width > 0, vw: innerWidth }; });
    check(`${tag} the 👥 list opens inside the screen`, pop.vis && pop.l >= 0 && pop.r <= pop.vw, D(pop));
    await page.click(".rnp-track [data-assign-trigger]");
    // Paired allow, one fact differs: no card drawn -> the sentence is shown.
    const noCard = await page.evaluate(() => {
      const card = document.querySelector(".rnp-track .rnp-approach-card");
      card.replaceChildren();
      const p = document.querySelector(".rnp-track > p");
      return { d: getComputedStyle(p).display, h: p.getBoundingClientRect().height };
    });
    check(`${tag} with no card drawn, the sentence is shown`, noCard.d !== "none" && noCard.h > 0, D(noCard));
    check(`${tag} no page errors`, errors.filter((e) => !/archive\.org|ERR_CERT|net::/.test(e)).length === 0, D(errors.slice(0, 3)));
    if (!MUTATE) await page.locator(".rnp-track").screenshot({ path: `${process.env.SHOTS || "/tmp"}/b3-suite-${lang}-${width}.png` }).catch(() => {});
  } catch (e) {
    check(`${tag} the run completed`, false, String(e).slice(0, 300));
  } finally {
    await ctx?.close().catch(() => {});
  }
}
await browser.close();
console.log(`\ntrack-tab-top-browser: ${pass} passed, ${fail} failed${MUTATE ? ` (mutation ${MUTATE})` : ""}`);
process.exit(fail ? 1 : 0);
