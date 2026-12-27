// QR A3 (the Owner, via the MSA Architect, 12 Dec 2026): the Āyah card's Approach panel. "Give every section one elegant,
// consistent title style (Take an Approach, Record Your Progress, Status of Approach, See on the wheel, Word by Word).
// Each section has its own on/off switch, and ALL start closed. Opening one closes the others."
// (See on the wheel is the button inside Status of Approach, so it opens and closes with that section.)
// Real card at 2:255, at 320 and 390 (phones), 800 (tablet) and 1280 (computer), in English and Bangla. Run from the repository root
// with serve.js on :8080 (or QR_BASE=...). Every mutation (--mutate=NAME) must make the suite exit 1, failing by name:
//   startopen   the card opens with Take an Approach already open      -> "all sections start closed" fails
//   noaccord    opening a section leaves the one before it open        -> "opening one closes the others" fails
//   nostyle     Word by Word's title keeps the old small capitals      -> "one title style" fails
//   smallrow    the section titles are 30px rows                       -> "a 44px row" fails
//   nopick      choosing an Approach does not open Record              -> "choosing an Approach opens Record" fails
//   nopill      a tap on the 👥 picker also toggles Record             -> "the 👥 picker does not toggle" fails
//   nogoto      the "Choose an Approach above first" line does nothing  -> "the note opens Take an Approach" fails
//   nokeepclose a closed and reopened card keeps the section open      -> "a reopened card starts closed" fails
//   pillleft    a 👥 that wraps under its title (320px) sits at the left  -> "the 👥 list opens on screen" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const S = "app/js/ayah-action-sheet.js", H = "app/quranrevival.html";
const MUT = {
  startopen: [S, "sections: { open: uiOpen.sec } });", 'sections: { open: "approach" } });'],
  noaccord: [S, "const open = sec.dataset.ayahSec === uiOpen.sec;", 'const open = sec.dataset.ayahSec === uiOpen.sec || sec.classList.contains("is-open");'],
  nostyle: [H, ".ayah-sheet .ayah-sec-title { min-width: 0; }", '.ayah-sheet .ayah-sec-title { min-width: 0; } .ayah-sheet [data-ayah-sec="wbw"] .ayah-sec-title { font-size: 0.76rem; text-transform: uppercase; color: var(--card-text-muted); }'],
  smallrow: [H, ".ayah-sheet .ayah-sec-head { display: flex; align-items: flex-start; gap: 0.5rem; min-height: 44px;", ".ayah-sheet .ayah-sec-head { display: flex; align-items: flex-start; gap: 0.5rem; min-height: 30px; } .ayah-sheet .ayah-sec-head .ayah-sec-toggle { min-height: 30px !important; } .ayah-sheet .ayah-sec-head .ayah-sec-switch { height: 30px !important; } .x-y {"],
  nopick: [S, "if (sheet.querySelector('[data-ayah-sec=\"record\"]')) openSection(\"record\"); callbacks", "callbacks"],
  nopill: [S, 'if (e.target.closest("[data-claim-for]")) return;', "void 0;"],
  nogoto: [S, 'sheet.querySelectorAll("[data-ayah-sec-goto]").forEach((b) => b.addEventListener("click", () => openSection(b.dataset.ayahSecGoto)));', "void 0;"],
  pillleft: [H, ".ayah-sheet .ayah-sec-head > .claim-for-line > .claim-for-row { margin: 0 0 0 auto; }", ".ayah-sheet .ayah-sec-head > .claim-for-line > .claim-for-row { margin: 0; }"],
  nokeepclose: [S, "const putAway = () => { uiOpen.loc = false; uiOpen.menu = false; uiOpen.sec = null; };", "const putAway = () => { uiOpen.loc = false; uiOpen.menu = false; };"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const SHOTS = process.env.SHOTS || "";
const browser = await chromium.launch();
// Updated in place for PCF MSA J177 (the Owner, 25 Dec 2026: "Move 'Status...' above the 'Take...'"): Status of Approach
// is now the first section, above Take an Approach. Was ["approach", "record", "status", "wbw"]. Related āyāt became a fifth
// section after this suite was written, so the old list already failed on main (9 checks, stale); it is listed here too.
// Updated again (QR Lead 29, 27 Dec 2026): J183 (v17.28) added Mark Your Level of Understanding after Record, and v17.43
// (the Owner, 26 Dec: "Hide all these sections under the title with toggle switch ... closed by default like others") made
// Related hadith and Connected āyāt titled sections too. The card now has eight; the old five-section list failed on main.
const ORDER = ["status", "approach", "record", "understanding", "wbw", "related", "hadith", "connected"];

async function open(lang, width, height) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    const src = fs.readFileSync(file, "utf8");
    const n = src.split(a).length - 1;
    if (n < 1) throw new Error(`mutation anchor missing: ${MUTATE}`);
    console.log(`  (mutation ${MUTATE}: ${n} occurrence(s) replaced)`);
    await ctx.route(`**/${file}*`, (r) => r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8", body: src.split(a).join(b) }));
  }
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  const errors = [];
  P.on("pageerror", (e) => errors.push(e.message));
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(400);
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge^="2:"]'), null, { timeout: 15000 });
  await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "255"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="2:255"]'), null, { timeout: 8000 }); await P.waitForTimeout(500);
  return { ctx, P, errors };
}
const openCard = async (P) => {
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await P.evaluate(() => document.querySelector('[data-ayah-num-badge="2:255"]')?.click());
  await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] [data-ayah-sec]"), null, { timeout: 8000 });
  await P.waitForTimeout(900);
};
/** Each section as the reader sees it: is its body really on screen, its row's size, its title's face. */
const secs = (P) => P.evaluate(() => {
  const sheet = document.querySelector("[data-ayah-sheet]");
  return [...sheet.querySelectorAll("[data-ayah-sec]")].map((s) => {
    const body = s.querySelector("[data-ayah-sec-body]"), bb = body.getBoundingClientRect();
    const tg = s.querySelector("[data-ayah-sec-toggle]"), tb = tg.getBoundingClientRect(), hb = s.querySelector("[data-ayah-sec-head]").getBoundingClientRect();
    const sw = s.querySelector(".ayah-sec-switch").getBoundingClientRect();
    const ti = s.querySelector(".ayah-sec-title"), cs = getComputedStyle(ti), sb = sheet.getBoundingClientRect();
    return { id: s.dataset.ayahSec, shown: bb.height > 0 && getComputedStyle(body).display !== "none", expanded: tg.getAttribute("aria-expanded"),
      toggleH: tb.height, headH: hb.height, swW: sw.width, swH: sw.height, inside: hb.left >= sb.left - 1 && hb.right <= sb.right + 1,
      title: ti.textContent.trim(), face: [cs.fontSize, cs.fontWeight, cs.color, cs.textTransform, cs.fontFamily].join("|") };
  });
});
const openIds = (list) => list.filter((s) => s.shown).map((s) => s.id).join(",");
const tapHead = (P, id) => P.evaluate((i) => document.querySelector(`[data-ayah-sec-head="${i}"] [data-ayah-sec-toggle]`).click(), id);

for (const [width, height] of [[320, 640], [390, 844], [800, 1000], [1280, 900]]) {
  for (const lang of ["en", "bn"]) {
    const tag = `${width} ${lang}`;
    let ctx;
    try {
      const o = await open(lang, width, height); ctx = o.ctx; const { P, errors } = o;
      await openCard(P);
      let s = await secs(P);
      check(`${tag}: the card has its eight sections in order (Status, Take, Record, Level of Understanding, Word by Word, Related āyāt, Related hadith, Connected āyāt)`, s.map((x) => x.id).join(",") === ORDER.join(","), s.map((x) => x.id).join(","));
      check(`${tag}: all sections start closed`, openIds(s) === "" && s.every((x) => x.expanded === "false"), openIds(s));
      const faces = new Set(s.map((x) => x.face));
      check(`${tag}: one title style for every section, in sentence case, not small capitals`, faces.size === 1 && !s[0].face.includes("uppercase"), [...faces].join(" / "));
      check(`${tag}: each title is a 44px row a finger can press, its switch area at least 40px`, s.every((x) => x.toggleH >= 44 && x.headH >= 44 && x.swW >= 40 && x.swH >= 40), s.map((x) => `${x.id} ${x.toggleH}/${x.swW}x${x.swH}`).join(" "));
      check(`${tag}: every section row fits inside the card`, s.every((x) => x.inside));
      if (lang === "bn") check(`${tag}: the titles are in Bangla`, /* J177: read by id, not position (Status moved to the top) */ s.find((x) => x.id === "approach")?.title === "একটি পদ্ধতি গ্রহণ করুন" && s.find((x) => x.id === "record")?.title === "আপনার অগ্রগতি লিপিবদ্ধ করুন" && s.find((x) => x.id === "wbw")?.title === "শব্দে শব্দে" && !/[:：]$/.test(s.find((x) => x.id === "status")?.title || ":"), s.map((x) => x.title).join(" | "));
      if (SHOTS) await P.screenshot({ path: `${SHOTS}/a3-${width}-${lang}-closed.png` });

      // Opening one closes the others; a second tap closes it.
      await tapHead(P, "status"); s = await secs(P);
      check(`${tag}: a tap on Status of Approach opens it (with See on the wheel inside)`, openIds(s) === "status" && /* J177: by id */ s.find((x) => x.id === "status")?.expanded === "true" && await P.evaluate(() => document.querySelector('[data-ayah-sec-body="status"] [data-ayah-sheet-see-wheel]')?.getBoundingClientRect().height > 0), openIds(s));
      await tapHead(P, "wbw"); s = await secs(P);
      check(`${tag}: opening one closes the others (Word by Word open, Status closed)`, openIds(s) === "wbw", openIds(s));
      await P.evaluate(() => document.querySelector('[data-ayah-sec-head="wbw"] .ayah-sec-switch').click()); s = await secs(P);
      check(`${tag}: a second tap (on its switch) closes it again`, openIds(s) === "", openIds(s));

      // Record: the 👥 picker beside its title is its own control.
      const pill = await P.evaluate(() => !!document.querySelector('[data-ayah-sec-head="record"] [data-claim-for] [data-assign-trigger]'));
      check(`${tag}: the 👥 picker sits on the Record Your Progress row`, pill);
      if (pill) {
        await P.evaluate(() => document.querySelector('[data-ayah-sec-head="record"] [data-assign-trigger]').click()); s = await secs(P);
        check(`${tag}: the 👥 picker does not toggle Record Your Progress`, openIds(s) === "", openIds(s));
        const pop = await P.evaluate(() => { const p = document.querySelector('[data-ayah-sec-head="record"] .assign-popover'); const b = p?.getBoundingClientRect(); return b ? { l: b.left, r: b.right, w: b.width, vw: innerWidth } : null; });
        check(`${tag}: the 👥 list opens on screen`, !!pop && pop.w > 0 && pop.l >= -1 && pop.r <= pop.vw + 1, JSON.stringify(pop));
        await P.evaluate(() => document.querySelector('[data-ayah-sec-head="record"] [data-assign-trigger]').click()); // the list closes again (Escape would close the card)
        await P.waitForTimeout(150);
      }
      await tapHead(P, "record"); s = await secs(P);
      const goto = await P.evaluate(() => document.querySelector('[data-ayah-sec-body="record"] [data-ayah-sec-goto="approach"]')?.getBoundingClientRect().height > 0);
      check(`${tag}: Record open with no Approach chosen says to choose one first`, openIds(s) === "record" && goto, openIds(s));
      if (goto) {
        await P.evaluate(() => document.querySelector('[data-ayah-sec-goto="approach"]').click()); s = await secs(P);
        check(`${tag}: the note opens Take an Approach (and closes Record)`, openIds(s) === "approach", openIds(s));
      }
      // Choosing an Approach opens Record next, and the redraws after it keep Record open.
      const picked = await P.evaluate(() => {
        const sel = document.querySelector("[data-ayah-sheet] [data-approach-stage-select]");
        const opt = [...sel.options].find((o) => o.value && !o.disabled); if (!opt) return null;
        sel.value = opt.value; sel.dispatchEvent(new Event("change", { bubbles: true })); return opt.value;
      });
      await P.waitForTimeout(900);
      s = await secs(P);
      check(`${tag}: choosing an Approach opens Record Your Progress`, !!picked && openIds(s) === "record", `${picked} ${openIds(s)}`);
      const sub = await P.evaluate(() => { const e = document.querySelector('[data-ayah-sec="approach"] [data-ayah-sec-sub]'); return e ? { t: e.textContent.trim(), w: e.getBoundingClientRect().width } : null; });
      check(`${tag}: the closed Take an Approach row names the chosen Approach`, !!sub && sub.t.length > 0 && sub.w > 0, JSON.stringify(sub));
      const pressed = await P.evaluate(async () => {
        const b = document.querySelector('[data-ayah-sheet] [data-approach-stage-btn="learning"]'); if (!b) return "no button";
        b.click(); for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 100)); if (document.querySelector('[data-ayah-sheet] [data-approach-stage-btn="learning"]')?.getAttribute("aria-pressed") === "true") return "ok"; }
        return "not pressed";
      });
      s = await secs(P);
      check(`${tag}: a stage pressed is recorded and Record stays open after the card redraws`, pressed === "ok" && openIds(s) === "record", `${pressed} ${openIds(s)}`);
      if (SHOTS) await P.screenshot({ path: `${SHOTS}/a3-${width}-${lang}-record.png` });

      // A closed and reopened card starts closed again.
      await P.evaluate(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-close").click()); await P.waitForTimeout(400);
      await openCard(P); s = await secs(P);
      check(`${tag}: a reopened card starts closed`, openIds(s) === "", openIds(s));
      // The next āyah (›) starts closed too.
      await tapHead(P, "status");
      await P.evaluate(() => document.querySelector('[data-ayah-sheet] [data-ayah-sheet-step="1"]').click());
      await P.waitForFunction(() => /2:256/.test(document.querySelector("[data-ayah-sheet] .ayah-sheet-ref")?.textContent ?? "") || document.querySelector('[data-ayah-sheet][data-unit-key$=":256"]'), null, { timeout: 8000 }).catch(() => {});
      await P.waitForTimeout(600); s = await secs(P);
      check(`${tag}: the next āyah's card starts closed`, openIds(s) === "", openIds(s));
      check(`${tag}: no page errors`, errors.length === 0, errors.join(" | "));
    } catch (e) {
      check(`${tag}: the run finished`, false, e.message.split("\n")[0]);
    } finally { await ctx?.close().catch(() => {}); }
  }
}

// The Page and Unit cards share the picker and keep today's open layout (the sections are the Āyah card's only).
try {
  const ctx = await newContext(browser, { banner: false, viewport: { width: 390, height: 844 } });
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  const r = await P.evaluate(async () => {
    const m = await import("/app/js/ayah-action-sheet.js");
    const plain = m.renderApproachStagePickerHtml({ approachOptionsHtml: '<option value="a1">A</option>', selectedApproachId: "a1", selectId: "pageApproachSelect" });
    const ayah = m.renderAyahActionSheetHtml({ unitKey: "ayah:1:2", approachOptionsHtml: '<option value="a1">A</option>' });
    return { plain: /ayah-sec/.test(plain) || !/class="ayah-sheet-select-label gac-record-title"/.test(plain), ayah: (ayah.match(/data-ayah-sec="/g) || []).length };
  });
  check("the Page/Unit cards' picker keeps its open layout (no sections), and the Āyah card has seven without its understanding marks (v17.43 added Related hadith and Connected āyāt; was 5, stale on main)", r.plain === false && r.ayah === 7, JSON.stringify(r));
  await ctx.close();
} catch (e) { check("the Page/Unit picker check ran", false, e.message.split("\n")[0]); }

await browser.close();
console.log(`\n==== QR A3, the Āyah card's sections: ${pass} passed, ${fail} failed${MUTATE ? ` (mutation ${MUTATE})` : ""} ====`);
process.exit(fail ? 1 : 0);
