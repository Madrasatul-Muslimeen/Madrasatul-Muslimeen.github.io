// J174 -- the Owner, 25 Dec 2026 (two phone screenshots of the ONE Ayah view): "This is AYAH View. Stuck in one Ayah. But
// regular user not used to it. Therefore, we should have a direction. How? 1. Writing 'ONE Ayah View' on the left of the
// Ayah title, 2. placing nav buttons on the right. Also 3. Writing the same note that are in INFO button now, at the
// bottom of the Ayah."
// Per size (320/390/600/768/1024/1280, short wide 844x390 / 915x412), en and bn, text 16 and 22px, on Al-Baqarah:
//   (a) "ONE Ayah View" (Bangla "এক আয়াত দৃশ্য") is on the left of the title, ‹ › on its right; the three do not overlap
//       and sit inside the window;
//   (b) ‹ › are at least 40x40; › moves "Ayah N" to N+1 and ‹ back; on Ayah 1, ‹ is off;
//   (c) under the āyah (below #ayahPanels) the note says exactly what ⓘ's note says;
//   (d) in Read on and in the Mushaf none of the three shows (positive control: each shows in the ONE Ayah view first).
// Mutations rewrite the SERVED app/quranrevival.html by route (every occurrence; "mutation text not found" if none):
//   MUT=nolabel  the label not shown               -> "(a) ONE Ayah View on the left" fails
//   MUT=nonav    › does nothing                     -> "(b) › moves to the next āyah" fails
//   MUT=nofoot   the note under the āyah not shown  -> "(c) the note under the āyah" fails
//   MUT=squeeze  the phone grid back to the first try (the title runs into ‹) -> "(a) no overlap" fails at 320
//   MUT=nostack  the title never takes its own line  -> "(a) the title reads on at most two lines" fails at 320, text 22px
//   MUT=eagerstack the title always takes its own line -> "(a) normal text: the title stays between the label and ‹ ›" fails
//   MUT=leak     shown in every view                -> "(d) not in Read on" fails
// Run from the repository root with serve.js on :8080 (QR_BASE=http://localhost:8081 for a second copy).
import { chromium, newContext, openPage } from "./harness.mjs";
const MUT = process.env.MUT || "";
const MUTS = {
  nolabel: [["body.one-ayah-plain .oav-label { display: block;", "body.one-ayah-plain .oav-label { display: none;"]],
  nonav: [['    oavNextBtn?.addEventListener("click", () => nextAyahBtn.click());\n', ""]],
  nofoot: [["body.one-ayah-plain #oneAyahFoot { display: block;", "body.one-ayah-plain #oneAyahFoot { display: none;"]],
  squeeze: [["@media (max-width: 599.98px) { body.one-ayah-plain #singleAyahNavRow { grid-template-columns: max-content minmax(0, 1fr) max-content; } body.one-ayah-plain .oav-label { max-width: 6.5em; } }", ""]],
  nostack: [['      if (oavTitle.getBoundingClientRect().height > lh * 2.2) oavRow.classList.add("oav-stack");\n', ""]],
  eagerstack: [['      if (oavTitle.getBoundingClientRect().height > lh * 2.2) oavRow.classList.add("oav-stack");\n', '      oavRow.classList.add("oav-stack");\n']],
  leak: [["  .oav-label, .oav-nav, #oneAyahFoot { display: none; }\n", "  .oav-label, .oav-nav, #oneAyahFoot { display: block !important; }\n"]],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
let pass = 0, fail = 0, mutApplied = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const LABEL = { en: "ONE Ayah View", bn: "এক আয়াত দৃশ্য" };
const BN = "০১২৩৪৫৬৭৮৯";
const ayahNo = (txt) => { const m = txt.replace(/[০-৯]/g, (d) => String(BN.indexOf(d))).match(/(?:Ayah|আয়াত)\s*(\d+)/); return m ? Number(m[1]) : null; };
const browser = await chromium.launch();
const state = (P) => P.evaluate(() => {
  const vis = (e) => { if (!e) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).display !== "none"; };
  const R = (id) => { const e = document.getElementById(id); return e ? e.getBoundingClientRect().toJSON() : null; };
  return {
    plain: document.body.classList.contains("one-ayah-plain"),
    label: vis(document.getElementById("oneAyahLabel")), labelText: document.getElementById("oneAyahLabel")?.textContent.trim(),
    nav: vis(document.getElementById("oavNextBtn")), foot: vis(document.getElementById("oneAyahFoot")),
    footText: document.getElementById("oneAyahFoot")?.textContent.trim(),
    pos: document.getElementById("ayahPosition").textContent.trim(),
    L: R("oneAyahLabel"), P: R("ayahPosition"), A: R("oavPrevBtn"), B: R("oavNextBtn"), F: R("oneAyahFoot"), panels: R("ayahPanels"),
    prevOff: document.getElementById("oavPrevBtn")?.disabled, vw: innerWidth,
    stack: document.getElementById("singleAyahNavRow").classList.contains("oav-stack"),
    titleLh: (() => { const cs = getComputedStyle(document.getElementById("ayahPosition")); return parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25; })(),
  };
});
const overlap = (a, b) => a && b && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;

for (const [w, h] of [[320, 640], [390, 844], [600, 900], [768, 1024], [1024, 768], [1280, 800], [844, 390], [915, 412]]) for (const lang of ["en", "bn"]) for (const fs of [16, 22]) {
  const tag = `${w}x${h} ${lang} text ${fs}px`;
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width: w, height: h } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUT) await ctx.route("**/app/quranrevival.html*", async (r) => {
    const res = await r.fetch(); let body = await res.text();
    for (const [a, b] of MUTS[MUT]) { const n = body.split(a).length - 1; if (!n) throw new Error(`mutation text not found: ${a.slice(0, 60)}`); body = body.split(a).join(b); mutApplied += n; }
    await r.fulfill({ response: res, body });
  });
  try {
    const { page: P } = await openPage(ctx, "/app/quranrevival.html");
    await P.evaluate(() => document.getElementById("readContentsBtn").click());
    await P.waitForSelector('#readContentsBody .rc-row[data-rc-kind="surah"][data-rc-n="2"]');
    await P.click('#readContentsBody .rc-row[data-rc-kind="surah"][data-rc-n="2"]');
    await P.waitForFunction(() => document.body.classList.contains("immersive-read") || document.body.classList.contains("one-ayah-view"));
    if (!(await P.evaluate(() => document.body.classList.contains("one-ayah-plain")))) await P.evaluate(() => document.getElementById("readMushafBtn")?.click());
    await P.waitForFunction(() => document.body.classList.contains("one-ayah-plain") && /\d|[০-৯]/.test(document.getElementById("ayahPosition").textContent));
    await P.evaluate((fs) => { document.documentElement.style.fontSize = fs + "px"; }, fs);
    await P.waitForTimeout(150);
    await P.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); // the row's fit runs on a frame
    let s = await state(P);
    // Updated in place (J174, Lead 18): with larger text on a phone the title takes a line of its own under the label and
    // ‹ › (.oav-stack); there "left of" / "right of" mean on line 1, with the title below both.
    const below = s.stack && s.P.top >= Math.max(s.L.bottom, s.A.bottom) - 0.5;
    // (a)
    check(`(a) ONE Ayah View on the left ${tag}`, s.label && s.labelText === LABEL[lang] && (s.L.right <= s.P.left + 0.5 || (below && s.L.right <= s.A.left + 0.5 && s.L.left <= s.P.left + 1)), `${s.label} ${JSON.stringify(s.labelText)}`);
    check(`(a) ‹ › on the right ${tag}`, s.nav && (s.A.left >= s.P.right - 0.5 || (below && s.B.right >= s.P.right - 1)) && s.B.left > s.A.left);
    check(`(a) the title reads on at most two lines ${tag}`, s.P.height <= s.titleLh * 2.2 + 0.5, `${s.pos} ${Math.round(s.P.height)}px, line ${Math.round(s.titleLh)}px, stacked ${s.stack}`);
    if (fs === 16 && w >= 390) check(`(a) normal text: the title stays between the label and ‹ › ${tag}`, !s.stack);
    check(`(a) no overlap of label, title and ‹ › ${tag}`, !overlap(s.L, s.P) && !overlap(s.P, s.A) && !overlap(s.A, s.B) && !overlap(s.L, s.A), `L ${s.L.left | 0}-${s.L.right | 0} P ${s.P.left | 0}-${s.P.right | 0} A ${s.A.left | 0}-${s.A.right | 0}`);
    check(`(a) inside the window ${tag}`, [s.L, s.P, s.A, s.B].every((r) => r.left >= -0.5 && r.right <= s.vw + 0.5));
    // (b)
    check(`(b) ‹ › at least 40x40 ${tag}`, [s.A, s.B].every((r) => r.width >= 39.5 && r.height >= 39.5), `${s.B.width | 0}x${s.B.height | 0}`);
    const n0 = ayahNo(s.pos);
    check(`(b) on Ayah 1, ‹ is off ${tag}`, n0 === 1 && s.prevOff === true, `${s.pos} ${s.prevOff}`);
    await P.click("#oavNextBtn");
    await P.waitForFunction((t) => document.getElementById("ayahPosition").textContent.trim() !== t, s.pos, { timeout: 4000 }).catch(() => {});
    const s1 = await state(P);
    check(`(b) › moves to the next āyah ${tag}`, ayahNo(s1.pos) === n0 + 1, `${s.pos} -> ${s1.pos}`);
    await P.click("#oavPrevBtn");
    await P.waitForFunction((t) => document.getElementById("ayahPosition").textContent.trim() !== t, s1.pos, { timeout: 4000 }).catch(() => {});
    const s2 = await state(P);
    check(`(b) ‹ moves back ${tag}`, ayahNo(s2.pos) === n0, `${s1.pos} -> ${s2.pos}`);
    // (c) the note under the āyah = ⓘ's own note
    const info = await P.evaluate(() => { document.getElementById("readInfoBtn")?.click(); const p = document.querySelector("#oneAyahNote p"); const t = p?.textContent.trim() ?? null; document.querySelector("#oneAyahNote [data-oan-close]")?.click(); return t; });
    check(`(c) the note under the āyah ${tag}`, s2.foot && s2.F.top >= s2.panels.bottom - 0.5 && s2.F.left >= -0.5 && s2.F.right <= s2.vw + 0.5, `${s2.foot}`);
    check(`(c) it says what ⓘ says ${tag}`, !!info && s2.footText === info, `${JSON.stringify(s2.footText?.slice(0, 40))} vs ${JSON.stringify(info?.slice(0, 40))}`);
    // (d) Read on and the Mushaf show none of it
    await P.evaluate(() => { const c = document.getElementById("readOnCheck"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
    await P.waitForFunction(() => !document.body.classList.contains("one-ayah-plain"), null, { timeout: 6000 }).catch(() => {});
    let d = await state(P);
    check(`(d) not in Read on ${tag}`, !d.plain && !d.label && !d.nav && !d.foot, `plain ${d.plain} label ${d.label} nav ${d.nav} foot ${d.foot}`);
    await P.evaluate(() => { const c = document.getElementById("readOnCheck"); c.checked = false; c.dispatchEvent(new Event("change", { bubbles: true })); });
    await P.waitForFunction(() => document.body.classList.contains("one-ayah-plain"), null, { timeout: 6000 }).catch(() => {});
    await P.evaluate(() => document.getElementById("readMushafBtn")?.click());
    await P.waitForFunction(() => !document.body.classList.contains("one-ayah-plain"), null, { timeout: 6000 }).catch(() => {});
    d = await state(P);
    check(`(d) not in the Mushaf ${tag}`, !d.plain && !d.label && !d.nav && !d.foot, `plain ${d.plain} label ${d.label} nav ${d.nav} foot ${d.foot}`);
    if (process.env.SHOTS && fs === 22) {
      await P.evaluate(() => document.getElementById("readMushafBtn")?.click());
      await P.waitForFunction(() => document.body.classList.contains("one-ayah-plain"), null, { timeout: 6000 }).catch(() => {});
      await P.evaluate(() => document.getElementById("singleAyahNavRow").scrollIntoView({ block: "start" }));
      await P.screenshot({ path: `${process.env.SHOTS}/j174-${w}x${h}-${lang}-22.png` });
    }
  } catch (e) { check(`${tag} ran to the end`, false, String(e.message).split("\n")[0]); }
  await ctx.close();
}
await browser.close();
if (MUT) { console.log(`mutation ${MUT}: ${mutApplied} replacement(s) served`); if (!mutApplied) { console.log("  FAIL  mutation text not found"); fail++; } }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
