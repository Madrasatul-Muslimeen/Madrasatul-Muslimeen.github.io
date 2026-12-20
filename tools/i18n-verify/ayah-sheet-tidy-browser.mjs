// MSA · QR PCF J151 points 3 and 4 (the Owner, 20 Dec 2026, a phone screenshot of the 3:2 Āyah card):
//   "Remove 'Status of Hifz', it's already in the approaches."
//   "Tidy up: resemble the '9 Related Ayat' line like the above 4 (with an icon at the left, toggle at right). Remove the wording 'Info, related Ayat'."
// On 3:2 (9 related āyāt), at 320 / 390 / 768 / 1280px, English and Bangla:
//   (a) no "Status of Hifz" block -- and, the allow differing in one fact, the Status of Approach row IS there;
//   (b) no "Info" title and no separate "Related āyāt" heading;
//   (c) Related āyāt is a section row exactly like Word by Word: 🔗 left of its title, the count 9, the switch at the right, the same row height
//       (>= 40px) and its switch lined up with Word by Word's;
//   (d) it starts closed; a tap opens it, shows the āyāt (>= 40px rows) and closes Word by Word if open (one at a time); a second tap closes it;
//   (e) no sideways overflow of the card.
// Run from the repo root, serve.js on :8080. Each --mutate=NAME must FAIL by name:
//   hifz   the Status of Hifz block is back           -> (a)
//   info   the "Info" title is back                    -> (b)
//   norow  Related āyāt drawn as a plain list again    -> (c)
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
};
const S = "app/js/ayah-action-sheet.js";
const MUT = {
  hifz: ['<div data-ayah-sheet-wbwbody>${wordByWordStatusHtml(wordStatus)}</div>` })}\n        </div>`;', '<div data-ayah-sheet-wbwbody>${wordByWordStatusHtml(wordStatus)}</div>` })}\n        </div><div class="ayah-status-block"><h4 class="ayah-status-heading">${escapeHtml(t("Status of Hifz:"))}</h4></div>`;'],
  info: ['        <div class="ayah-status-block ayah-sec-group" data-ayah-sheet-related>', '        <h3 class="ayah-sheet-section-title">${escapeHtml(t("Info"))}</h3>\n        <div class="ayah-status-block ayah-sec-group" data-ayah-sheet-related>'],
  norow: ['${ayahSectionHtml({ id: "related", icon: "🔗"', '${(({ body }) => body)({ id: "related", icon: "🔗"'],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const T = { en: { hifz: /Status of Hifz/, info: "Info", related: "Related āyāt", status: "Status of Approach" }, bn: { hifz: /হিফজের অবস্থা|Status of Hifz/, info: "তথ্য", related: "সম্পর্কিত আয়াত", status: "পদ্ধতির অবস্থা" } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const width of [320, 390, 768, 1280]) for (const lang of ["en", "bn"]) {
  const tag = `[${lang} ${width}px]`;
  const ctx = await newContext(browser, { appLang: lang, viewport: { width, height: 900 } });
  try {
    await ctx.route("**/archive.org/**", (r) => r.abort());
    if (MUTATE) {
      const [a, b] = MUT[MUTATE];
      await ctx.route(`**/${S}*`, async (r) => { const s = fs.readFileSync(S, "utf8"); if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: s.split(a).join(b) }); });
    }
    const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
    const ev = (f, a) => page.evaluate(f, a);
    await ev(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((el) => el.remove()));
    await page.waitForTimeout(1200);
    if (!(await ev(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(200); }
    await page.click("#tabReadBtn"); await page.waitForTimeout(1200);
    await ev(() => { const s = document.getElementById("surahSelect"); s.value = "3"; s.dispatchEvent(new Event("change", { bubbles: true })); });
    await page.waitForTimeout(2000);
    await ev(() => { const u = document.getElementById("unitTypeSelect"); u.value = "ayah"; u.dispatchEvent(new Event("change", { bubbles: true })); const a = document.getElementById("ayahSelect"); a.value = "2"; a.dispatchEvent(new Event("change", { bubbles: true })); });
    await page.waitForSelector('#readView [data-ayah-num-badge="3:2"]', { timeout: 10000 });
    await page.waitForTimeout(800);
    await ev(() => document.querySelector('#readView [data-ayah-num-badge="3:2"]').click());
    await page.waitForSelector("[data-ayah-sheet]", { timeout: 8000 });
    await page.waitForFunction(() => document.querySelector("[data-ayah-sheet-related] [data-ayah-related-jump]"), null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const m = await ev((t) => {
      const sheet = document.querySelector("[data-ayah-sheet]"), txt = sheet.textContent;
      const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left, r: r.right, y: r.top, h: r.height, w: r.width }; };
      const row = (id) => { const sec = sheet.querySelector(`[data-ayah-sec="${id}"]`); if (!sec) return null; return { head: box(sec.querySelector("[data-ayah-sec-head]")), icon: box(sec.querySelector(".ayah-sec-icon")), iconText: sec.querySelector(".ayah-sec-icon")?.textContent, title: box(sec.querySelector(".ayah-sec-title")), titleText: sec.querySelector(".ayah-sec-title")?.textContent, sub: sec.querySelector("[data-ayah-sec-sub]")?.textContent ?? "", sw: box(sec.querySelector(".ayah-sec-switch")), closed: !!sec.querySelector("[data-ayah-sec-body]")?.hidden }; };
      const headings = [...sheet.querySelectorAll(".ayah-sheet-section-title, .ayah-status-heading")].filter((h) => h.getBoundingClientRect().width > 0).map((h) => h.textContent.trim());
      const card = sheet.getBoundingClientRect();
      return { hifz: new RegExp(t.hifz).test(txt) || !!sheet.querySelector(".ayah-hifz-chip"), statusRow: row("status"), wbw: row("wbw"), rel: row("related"), headings, overflow: sheet.scrollWidth - sheet.clientWidth, cardW: card.width };
    }, { ...T[lang], hifz: T[lang].hifz.source });
    check(`${tag} (a) no Status of Hifz block`, !m.hifz, JSON.stringify(m.headings));
    check(`${tag} (a) the allow: the Status of Approach row is there`, !!m.statusRow && m.statusRow.titleText === T[lang].status, m.statusRow?.titleText);
    check(`${tag} (b) no "Info" title and no separate "Related āyāt" heading`, !m.headings.includes(T[lang].info) && !m.headings.includes(T[lang].related), JSON.stringify(m.headings));
    const r = m.rel, w = m.wbw;
    check(`${tag} (c) Related āyāt is a section row: 🔗 left of its title, the count 9, the switch at the right`, !!r && r.iconText === "🔗" && r.icon.r <= r.title.x + 1 && r.titleText === T[lang].related && /^(9|৯)$/.test(r.sub.trim()) && r.sw.x > r.title.r, JSON.stringify(r));
    check(`${tag} (c) the same height as Word by Word (>= 40px), its switch lined up with Word by Word's`, !!r && !!w && r.head.h >= 40 && Math.abs(r.head.h - w.head.h) < 1 && Math.abs(r.sw.r - w.sw.r) < 1 && Math.abs(r.icon.x - w.icon.x) < 1, JSON.stringify({ r: r && [r.head.h, r.sw.r, r.icon.x], w: w && [w.head.h, w.sw.r, w.icon.x] }));
    // (d)
    check(`${tag} (d) it starts closed`, !!r && r.closed, JSON.stringify(r?.closed));
    await ev(() => document.querySelector('[data-ayah-sec-head="wbw"]')?.click()); await page.waitForTimeout(200);
    await ev(() => document.querySelector('[data-ayah-sec-head="related"]')?.click()); await page.waitForTimeout(300);
    const o = await ev(() => { const body = document.querySelector('[data-ayah-sec-body="related"]'); const rows = [...(body?.querySelectorAll("[data-ayah-related-jump]") ?? [])]; return { open: body && !body.hidden, n: rows.length, minH: Math.min(...rows.map((b) => b.getBoundingClientRect().height)), wbwOpen: !document.querySelector('[data-ayah-sec-body="wbw"]')?.hidden, pressed: document.querySelector('[data-ayah-sec-toggle="related"]')?.getAttribute("aria-expanded") }; });
    check(`${tag} (d) a tap opens it: 9 āyāt, rows >= 40px; Word by Word closes (one at a time)`, o.open && o.n === 9 && o.minH >= 40 && !o.wbwOpen && o.pressed === "true", JSON.stringify(o));
    await ev(() => document.querySelector('[data-ayah-sec-head="related"]')?.click()); await page.waitForTimeout(200);
    check(`${tag} (d) a second tap closes it`, await ev(() => !!document.querySelector('[data-ayah-sec-body="related"]')?.hidden));
    check(`${tag} (e) the card has no sideways overflow`, m.overflow <= 1, `${m.overflow}px`);
    check(`${tag} no page errors`, errors.filter((e) => !/CERT|archive\.org|api\.quran/.test(e)).length === 0, errors.join(" | "));
  } catch (e) { check(`${tag} the run finished`, false, e.message); }
  await ctx.close().catch(() => {});
}
await browser.close();
console.log(`\nayah-sheet-tidy-browser${MUTATE ? ` --mutate=${MUTATE}` : ""}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
