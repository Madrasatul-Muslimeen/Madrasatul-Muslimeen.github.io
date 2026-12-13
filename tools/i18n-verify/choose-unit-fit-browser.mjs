// B4 (the Owner's 5 Dec 2026 screenshots; QR Lead job B4): in the landing "Choose a Unit" panel (#wbPanelUnit) on a tablet or computer,
// each select (Study Unit, its number, Surah, Ayah / From / To) is only as wide as its widest option, not a share of the whole row, and the
// fields sit together from the left on one line. A phone keeps its own two-row layout (unit-two-rows-browser.mjs owns that).
// Real page, real panel. Run from the repository root with the dev server on :8080.
//   node tools/i18n-verify/choose-unit-fit-browser.mjs [--mutate=NAME]
//   --mutate=fill     the rows grow to fill the line again (flex 1 1 12rem)   -> "each select is sized to its widest option" FAILS at 800/1280
//   --mutate=narrow   the selects get a fixed 4rem width                       -> "no option is cut" FAILS
//   --mutate=center   the fields are centred, so Study Unit moves by unit type -> "Study Unit stays put" FAILS at 800/1280
//   --mutate=spread   the fields spread across the row (space-between)        -> "the fields sit together" FAILS at 800/1280
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const FILE = "app/quranrevival.html";
const MUT = {
  fill: ["    #wbPanelUnit > .wheel-unit-row { flex: 0 1 auto; margin: 0; min-width: 0; }", "    #wbPanelUnit > .wheel-unit-row { flex: 1 1 12rem; margin: 0; min-width: 0; }\n    #wbPanelUnit .wheel-unit-row > select { flex: 1 1 auto !important; }"],
  narrow: ["    #wbPanelUnit .wheel-unit-row select { flex: 0 1 auto; width: auto; max-width: none; }", "    #wbPanelUnit .wheel-unit-row select { flex: 0 1 auto; width: 4rem; max-width: none; }"],
  center: ["justify-content: flex-start; gap: 0.45rem 0.9rem; }", "justify-content: center; gap: 0.45rem 0.9rem; }"],
  spread: ["justify-content: flex-start; gap: 0.45rem 0.9rem; }", "justify-content: space-between; gap: 0.45rem 0.9rem; }"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 600)}`); } };
const SHOTS = process.env.B4_SHOTS || "";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [width, lang] of [[320, "en"], [390, "en"], [390, "bn"], [800, "en"], [800, "bn"], [1280, "en"], [1280, "bn"]]) {
  const tag = `[${lang} ${width}]`;
  try {
    const ctx = await newContext(browser, { banner: false, appLang: lang === "bn" ? "bn" : null, viewport: { width, height: 900 } });
    await ctx.route("**/archive.org/**", (r) => r.abort());
    if (MUTATE) { const [a, b] = MUT[MUTATE]; await ctx.route(`**/${FILE}*`, async (r) => { const src = fs.readFileSync(FILE, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) }); }); }
    const { page } = await openPage(ctx, "/app/quranrevival.html");
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
    await page.click("#wbUnit"); await page.waitForTimeout(500);
    const setSel = async (id, v) => { await page.evaluate(([id, v]) => { const s = document.getElementById(id); s.value = v; s.dispatchEvent(new Event("change", { bubbles: true })); }, [id, v]); await page.waitForTimeout(600); };
    const measure = () => page.evaluate(() => {
      const ids = ["wheelUnitTypeSelect", "wheelUnitNumSelect", "wheelUnitSurahSelect", "wheelUnitAyahSelect", "wheelUnitFromSelect", "wheelUnitToSelect"];
      const panel = document.getElementById("wbPanelUnit").getBoundingClientRect();
      const cv = document.createElement("canvas").getContext("2d");
      const out = { panel: { l: panel.left, r: panel.right }, sels: [] };
      for (const id of ids) {
        const e = document.getElementById(id);
        if (!e || e.closest("[hidden]")) continue;
        // The probe carries the real select's computed font, padding and border (standing lesson: a bare probe measures a different control).
        const cs = getComputedStyle(e), b = e.getBoundingClientRect(), row = e.closest(".wheel-unit-row").getBoundingClientRect();
        cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const chrome = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
        const widest = Math.max(...[...e.options].map((o) => cv.measureText(o.textContent).width));
        const widestText = [...e.options].map((o) => o.textContent).sort((x, y) => cv.measureText(y).width - cv.measureText(x).width)[0];
        // 20px kept for the closed select's arrow (measured: Chromium draws it in 20.8px at this size): an option needs text + padding + border + arrow.
        const need = widest + chrome + 20;
        out.sels.push({ id: id.replace("wheelUnit", ""), l: b.left, r: b.right, t: b.top, w: b.width, h: b.height, rowL: row.left, rowR: row.right, need: Math.round(need), slack: Math.round(b.width - need), widestText, n: e.options.length });
      }
      return out;
    });
    const results = {};
    for (const t of ["ayah", "range", "juz", "surah"]) {
      await setSel("wheelUnitTypeSelect", t);
      if (t === "range" || t === "ayah") await setSel("wheelUnitSurahSelect", "2"); // Al-Baqarah: 286 ayahs, the widest numbers
      results[t] = await measure();
      if (SHOTS) await (await page.$("#wbPanelUnit")).screenshot({ path: `${SHOTS}/b4-${lang}-${width}-${t}.png` });
    }
    const big = width >= 600;
    for (const [t, m] of Object.entries(results)) {
      check(`${tag} ${t}: no option is cut in any field (${m.sels.map((s) => `${s.id} ${s.n}`).join(", ")})`, m.sels.length >= 2 && m.sels.every((s) => s.slack >= 0), JSON.stringify(m.sels.filter((s) => s.slack < 0)));
      check(`${tag} ${t}: every field inside the panel and at least 34px tall`, m.sels.every((s) => s.l >= m.panel.l - 0.5 && s.r <= m.panel.r + 0.5 && s.h >= 34), JSON.stringify(m));
      if (!big) continue;
      check(`${tag} ${t}: each select is sized to its widest option (at most 40px over it), not the row`, m.sels.every((s) => s.slack <= 40), JSON.stringify(m.sels.map((s) => [s.id, s.w, s.need, s.widestText])));
      const rows = m.sels.map((s) => [s.rowL, s.rowR]).filter((r, i, a) => i === 0 || Math.abs(r[0] - a[i - 1][0]) > 1);
      check(`${tag} ${t}: all fields on ONE line`, m.sels.every((s) => Math.abs(s.t - m.sels[0].t) < 4), JSON.stringify(m.sels.map((s) => [s.id, s.t])));
      const gaps = m.sels.slice(1).map((s, i) => s.l - m.sels[i].r);
      check(`${tag} ${t}: the fields sit together (no gap between fields over 90px, label included)`, gaps.every((g) => g >= 0 && g <= 90) && m.sels[m.sels.length - 1].r < m.panel.r - 60, JSON.stringify({ gaps, lastR: m.sels[m.sels.length - 1].r, panelR: m.panel.r, rows }));
    }
    if (big) {
      const xs = Object.values(results).map((m) => m.sels.find((s) => s.id === "TypeSelect").l);
      check(`${tag} Study Unit stays put when the unit type changes (left edge ${xs.map(Math.round).join("/")})`, Math.max(...xs) - Math.min(...xs) < 1, JSON.stringify(xs));
    }
    await ctx.close();
  } catch (e) { check(`${tag} flow ran`, false, e.message); }
}
await browser.close();
console.log(`\n==== Choose a Unit fields fit their options${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
