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
//   MUT=nolabel  the label not shown               -> "(a) ONE AYAH View on the left" fails
//   MUT=nonav    › does nothing                     -> "(b) › moves to the next āyah" fails
//   MUT=nofoot   the note under the āyah not shown  -> "(c) the note under the āyah" fails
//   MUT=squeeze  the phone grid back to the first try (the title runs into ‹) -> "(a) no overlap" fails at 320
//   MUT=nostack  the title never takes its own line  -> "(a) the title reads on at most two lines" fails at 320, text 22px
//   MUT=eagerstack the title always takes its own line -> "(a) normal text: the title stays between the label and ‹ ›" fails
//   MUT=leak     shown in every view                -> "(d) not in Read on" fails
//   (J184) MUT=oldcase 'Ayah' not capitalised -> "lead says ONE AYAH"; MUT=notips; MUT=noarrow; MUT=flat and MUT=faint -> "quietly tinted ... readable"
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
  oldcase: [["This is 'ONE AYAH' View for enabling you to study and contemplate on ONE AYAH.", "This is 'ONE Ayah' View for enabling you to study and contemplate on ONE Ayah."]],
  notips: [['<ul class="oaf-tips">', '<ul class="oaf-tips" hidden data-x="1">'], ['<li>Click \'WbW\'', '<li data-gone>Click \'WbW\'']],
  noarrow: [["border-width: 0.28em 0 0.28em 0.5em;", "border-width: 0;"]],
  flat: [["background: rgba(184, 134, 47, 0.08); font-size: 0.9rem;", "background: none; font-size: 0.9rem;"]],
  tallfoot: [["flex: 0 1 auto; min-height: 0; max-height: 34vh; overflow-y: auto; }", " }"], ["body.read-sideways.one-ayah-plain #ayahPanels { min-height: min(6rem, 22vh); }", ""]],
  faint: [["line-height: 1.5; color: #5a5238; text-align: start;", "line-height: 1.5; color: #b9b3a0; text-align: start;"]],
  leak: [["  .oav-label, .oav-nav, #oneAyahFoot { display: none; }\n", "  .oav-label, .oav-nav, #oneAyahFoot { display: block !important; }\n"]],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
let pass = 0, fail = 0, mutApplied = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
// J184 (the Owner, 26 Dec 2026): "Write Ayah as AYAH" -- the label reads "ONE AYAH View" (Bangla unchanged).
const LABEL = { en: "ONE AYAH View", bn: "এক আয়াত দৃশ্য" };
const TIPS = { en: ["Click 'WbW' to see Word by Word meaning.", "Click a word to open and study it in the 'Word Card'.", "Click on the Arabic number of the Ayah above to open the 'Ayah Card' and study the Ayah."],
  bn: ["শব্দে শব্দে অর্থ দেখতে 'শব্দে শব্দে' চাপুন।", "একটি শব্দে চাপ দিন, 'শব্দ কার্ড'-এ খুলে অধ্যয়ন করতে।", "উপরের আয়াতের আরবি নম্বরে চাপ দিন, 'আয়াত কার্ড' খুলে আয়াতটি অধ্যয়ন করতে।"] };
const LEAD = { en: "This is 'ONE AYAH' View for enabling you to study and contemplate on ONE AYAH. Click 'READ ON' to scroll to the next Ayah.", bn: "এটি 'এক আয়াত' দৃশ্য, যাতে আপনি একটি আয়াত অধ্যয়ন ও তাদাব্বুর করতে পারেন। পরের আয়াতে যেতে 'পড়তে থাকুন' চাপুন।" };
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
    vh: innerHeight,
    footText: document.querySelector("#oneAyahFoot .oaf-lead")?.textContent.trim(),
    tips: [...document.querySelectorAll("#oneAyahFoot .oaf-tips li")].map((li) => ({ text: li.textContent.trim(), shown: li.getBoundingClientRect().height > 0, cut: li.scrollWidth - li.clientWidth, right: li.getBoundingClientRect().right, arrow: getComputedStyle(li, "::before").borderLeftColor, arrowW: parseFloat(getComputedStyle(li, "::before").borderLeftWidth) })),
    footStyle: (() => { const f = document.getElementById("oneAyahFoot"); const c = getComputedStyle(f); return { bg: c.backgroundColor, edge: parseFloat(c.borderLeftWidth), colour: c.color }; })(),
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
    check(`(a) ONE AYAH View on the left ${tag}`, s.label && s.labelText === LABEL[lang] && (s.L.right <= s.P.left + 0.5 || (below && s.L.right <= s.A.left + 0.5 && s.L.left <= s.P.left + 1)), `${s.label} ${JSON.stringify(s.labelText)}`);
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
    // J184: the lead line says AYAH in capitals, the three tips are there (with a drawn arrow, inside the window, nothing cut), and the box is quietly tinted.
    check(`(c) J184 MUTATION TARGET (oldcase): the lead says ONE AYAH in capitals ${tag}`, s2.footText === LEAD[lang], JSON.stringify(s2.footText));
    check(`(c) J184 MUTATION TARGET (notips): the three tips are there, in words ${tag}`, s2.tips.length === 3 && s2.tips.every((x, i) => x.shown && x.text === TIPS[lang][i]), JSON.stringify(s2.tips.map((x) => x.text)));
    check(`(c) J184 MUTATION TARGET (noarrow): each tip is led by a drawn gold arrow ${tag}`, s2.tips.length === 3 && s2.tips.every((x) => x.arrowW > 0 && /184, 134, 47/.test(x.arrow)), JSON.stringify(s2.tips.map((x) => [x.arrowW, x.arrow])));
    check(`(c) J184 MUTATION TARGET (tallfoot): the taller foot does not squeeze the āyah: its text area keeps ${Math.round(Math.min(6 * fs, 0.22 * s2.vh))}px or more (${Math.round(s2.panels.height)}px) ${tag}`, s2.panels.height >= Math.min(6 * fs, 0.22 * s2.vh) - 1, JSON.stringify({ h: s2.panels.height, vh: s2.vh }));
    check(`(c) J184 nothing in the tips is cut or outside the window ${tag}`, s2.tips.every((x) => x.cut <= 1 && x.right <= s2.vw + 0.5));
    const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const bgA = rgb(s2.footStyle.bg), fg = rgb(s2.footStyle.colour), page = [255, 255, 255];
    const bgC = bgA.length === 4 ? page.map((p, i) => Math.round(bgA[i] * bgA[3] + p * (1 - bgA[3]))) : bgA;
    const ratio = (Math.max(lum(fg), lum(bgC)) + 0.05) / (Math.min(lum(fg), lum(bgC)) + 0.05);
    check(`(c) J184 MUTATION TARGET (flat, faint): the box is quietly tinted with a gold edge, and its text is readable (${ratio.toFixed(1)}:1) ${tag}`, bgA.length === 4 && bgA[3] > 0.03 && bgA[3] < 0.2 && s2.footStyle.edge >= 2 && ratio >= 4.5, JSON.stringify(s2.footStyle));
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
