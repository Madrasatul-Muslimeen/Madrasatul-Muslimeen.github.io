// J195 stage 1 (the Owner, 27 Dec 2026): headings and section titles he edits himself, for all users. On the REAL Word card and
// Quran Study page. Run from the repo root with serve.js on :8080. Each --mutate=NAME must FAIL by name:
//   noowner   the titles are not taken from the ids        -> (b)
//   noreset   "Put the original back" does not switch off   -> (c)
//   noread    the saved words are not read                  -> (d)
//   everyone  the button is offered to a student            -> (e)
//   faint     the chips lose their colour again             -> (g)
//   cansave   Save is offered to a sign-in the rules refuse -> (h)
//   prime     a Prime is not offered the tool               -> (i)
//   card      an Āyah card section keeps the app's words     -> (j)
//   tab       the Explore tab is not taken from its id       -> (k)
//   level     the Word card level tabs keep the app's words  -> (k)
import { TITLE_IDS } from "../../app/js/titles.js";
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
};
const MUT = {
  noowner: ["app/js/titles.js", "return titleOverride(id, lang, settings) ?? original;", "return original;"],
  noreset: ["app/js/titles.js", "else if (prev) titles[id] = { ...titles[id], [l]: { ...prev, off: true } };", "else if (prev) titles[id] = titles[id];"],
  noread: ["app/js/titles-store.js", "const next = setTitleSettings(snap.exists() ? snap.data() : null);", "const next = setTitleSettings(null);"],
  everyone: ["app/quranrevival.html", "const editTitles = canAdminCatalogueClientSide() ?", "const editTitles = true ?"],
  cansave: ["app/quranrevival.html", "return t(\"This sign-in cannot save", "return \"\" && t(\"This sign-in cannot save"],
  prime: ["app/quranrevival.html", "const editTitles = canAdminCatalogueClientSide() ?", "const editTitles = currentPreview().effRoles.includes(\"owner\") ?"],
  card: ["app/js/ayah-action-sheet.js", `title: titleText("related.ayat", t("Related āyāt"), getAppLang())`, `title: t("Related āyāt")`],
  tab: ["app/quranrevival.html", `aria-pressed="false" data-title-id="tab.explore">Explore</button>`, `aria-pressed="false">Explore</button>`],
  level: ["app/quranrevival.html", `basic: titleT("level.family", t("Family")),`, `basic: t("Family"),`],
  faint: ["app/js/bangla-words-ui.js", ".we-row .bnk-btn,.we-row .kg-chip{--we-c:var(--bnk)}", ".we-row .bnk-btn{--we-c:var(--bnk)}"],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const ev = (p, f, a) => p.evaluate(f, a);
const ADMIN = `\nDATA.users = [{ _id: "test-uid", role: "admin" }];\n`; // the older app's Admin: the only account the rules let save
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function openApp(lang, width, seed = "") {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 860 }, extraSeedJs: seed });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/${file}*`, async (r) => { const s = fs.readFileSync(file, "utf8"); if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8", body: s.split(a).join(b) }); });
  }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await ev(page, () => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.waitForTimeout(2500);
  return { ctx, page, errors };
}
async function openWord(page, w = 1) {
  if (!(await ev(page, () => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(200); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(1500);
  await ev(page, () => { const el = document.getElementById("ayahSelect"); el.value = "1"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(700);
  await ev(page, () => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  const occ = `quran-word-occurrence:v1:1:1:${w}`;
  await page.waitForFunction((i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`), occ, { timeout: 8000 });
  await ev(page, (i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`).click(), occ);
  await page.waitForSelector(".quran-word-card [data-word-progress-rec]", { timeout: 8000 });
  await page.waitForTimeout(1500);
}
const headings = (page) => ev(page, () => ({
  rec: document.querySelector(".quran-word-card .word-progress-heading-pc")?.textContent,
  status: [...document.querySelectorAll(".quran-word-card .word-progress-heading-pc")].at(-1)?.textContent,
  mark: document.querySelector(".quran-word-card [data-word-marks-row] .we-label")?.textContent,
  data: document.querySelector(".quran-word-card .word-progress-data-title")?.textContent,
}));
const openTool = async (page) => {
  await ev(page, () => document.querySelector("[data-word-card-menu-toggle]")?.click()); await page.waitForTimeout(400);
  await ev(page, () => document.querySelector("[data-edit-titles]")?.click());
  await page.waitForSelector("dialog.titles-editor[open] [data-ted-card]", { timeout: 8000 });
};
const writes = (page) => ev(page, () => (window.__stubWriteData || []).filter((x) => x.col === "appSettings"));
const save = async (page, key, text) => {
  await page.fill(`[data-ted-input="${key}"]`, text);
  await ev(page, (k) => document.querySelector(`[data-ted-save="${k}"]`).click(), key);
  await page.waitForTimeout(900);
};

for (const lang of ["en", "bn"]) for (const width of [390, 1280]) {
  const tag = `[${lang} ${width}px]`;
  let ctx;
  try {
    const o = await openApp(lang, width, ADMIN); ctx = o.ctx; const page = o.page;
    await openWord(page);
    const before = await headings(page);
    await openTool(page);
    const n = await ev(page, () => document.querySelectorAll("dialog.titles-editor [data-ted-card]").length);
    const wheres = await ev(page, () => [...document.querySelectorAll("dialog.titles-editor [data-ted-card]")].every((c) => c.querySelectorAll(".ted-where li").length >= 1));
    check(`${tag} (a) the ☰ menu opens the tool: every title, each saying where it shows`, n === TITLE_IDS.length && wheres, `${n}`);
    await save(page, `record:${lang}`, "My record words");
    await save(page, `mark.word:${lang}`, "My mark words");
    const w = (await writes(page)).at(-1);
    check(`${tag} (b) Save writes appSettings/wording with the words and the app's wording they replaced`, w?.id === "wording" && w.data?.titles?.record?.[lang]?.text === "My record words" && !!w.data.titles.record[lang].was && w.data.titles.record[lang].off === false, JSON.stringify(w));
    await ev(page, () => document.querySelector("dialog.titles-editor [data-ted-close]").click()); await page.waitForTimeout(400);
    const after = await headings(page);
    const open = await ev(page, () => !!document.querySelector(".quran-word-card [data-word-progress-rec]") && !document.querySelector("dialog.titles-editor"));
    check(`${tag} (b) closing leaves the Word card open`, open);
    check(`${tag} (b) the card's titles take the new words`, after.mark === "My mark words" && (width < 900 || after.rec === "My record words"), JSON.stringify(after));
    const ay = await ev(page, () => [...document.querySelectorAll("#readBarRecordBtn")].map((b) => b.textContent)[0]);
    check(`${tag} (b) the Read bar's Record button takes the same words`, ay === "My record words", ay);
    await openTool(page);
    const list = await ev(page, () => document.querySelectorAll("[data-ted-changes] [data-ted-reset]").length);
    check(`${tag} (c) the list of changes holds the two, each with a way back`, list === 2, `${list}`);
    await ev(page, (l) => document.querySelector(`[data-ted-changes] [data-ted-reset="record:${l}"]`).click(), lang); await page.waitForTimeout(900);
    const w2 = (await writes(page)).at(-1);
    check(`${tag} (c) "Put the original back" switches the words off, keeping them (nothing deleted)`, w2?.data?.titles?.record?.[lang]?.off === true && w2.data.titles.record[lang].text === "My record words", JSON.stringify(w2));
    await ev(page, () => document.querySelector("dialog.titles-editor [data-ted-close]").click()); await page.waitForTimeout(400);
    const back = await ev(page, () => document.querySelector("#readBarRecordBtn").textContent);
    check(`${tag} (c) ...and the app's words show again`, back !== "My record words" && back.length > 0, back);
    await ctx.close(); ctx = null;

    // (d) another reader, signed in: the doc is read after first paint. A changed app wording is flagged.
    const seed = `\nDATA.appSettings = [{ _id: "wording", titles: { status: { ${lang}: { text: "Seeded status", was: "Old app words", off: false } } } }];\n`;
    const o2 = await openApp(lang, width, seed + ADMIN); ctx = o2.ctx;
    await o2.page.waitForTimeout(2500);
    const bar = await ev(o2.page, () => ({ bar: document.querySelector("#readBarStatusBtn")?.textContent, win: document.querySelector("#myStatusTitle")?.textContent, cache: localStorage.getItem("mmsa.wording") }));
    check(`${tag} (d) the saved words reach a signed-in reader: Read bar, window title, device copy`, bar.bar === "Seeded status" && bar.win === "Seeded status" && /Seeded status/.test(bar.cache || ""), JSON.stringify(bar));
    await openWord(o2.page);
    await openTool(o2.page);
    const flag = await ev(o2.page, (l) => document.querySelector(`[data-ted-flag="status:${l}"]`)?.textContent ?? "", lang);
    check(`${tag} (d) app wording that changed since is flagged`, /Old app words/.test(flag), flag);
    const fit = await ev(o2.page, () => { const d = document.querySelector("dialog.titles-editor"); const r = d.getBoundingClientRect(); return { w: r.width, sw: d.scrollWidth - d.clientWidth, vw: innerWidth }; });
    check(`${tag} (d) the tool fits the screen`, fit.w <= fit.vw && fit.sw <= 0, JSON.stringify(fit));
    await ctx.close(); ctx = null;

    // (g) the chip that was almost invisible: a ticked chip with no kind, on a word in Allah's Names (1:1:3).
    const o3 = await openApp(lang, width); ctx = o3.ctx;
    await openWord(o3.page, 3);
    await ev(o3.page, () => { const d = document.querySelector(".quran-word-card details[data-known-details]"); if (d && !d.open) d.querySelector("summary").click(); });
    await o3.page.waitForSelector("[data-known-marks] .kg-tick", { state: "attached", timeout: 8000 });
    const c = await ev(o3.page, () => {
      const chip = document.querySelector("[data-known-marks] .kg-tick");
      chip.setAttribute("aria-pressed", "true");
      const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      let bg = null, el = chip;
      while (el && !bg) { const v = rgb(getComputedStyle(el).backgroundColor); if (v.length === 3 || v[3] > 0.5) bg = v; el = el.parentElement; }
      const a = lum(rgb(getComputedStyle(chip).color)), b = lum(bg || [16, 35, 58]);
      return { ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), color: getComputedStyle(chip).color, bg };
    });
    check(`${tag} (g) the ticked chip reads against its own background (>= 4.5:1)`, c.ratio >= 4.5, JSON.stringify(c));
    await ctx.close(); ctx = null;

    // (h) an owner whose sign-in is not the older app's Admin is told why, and cannot press Save.
    const o5 = await openApp(lang, width); ctx = o5.ctx;
    await openWord(o5.page);
    await openTool(o5.page);
    const h = await ev(o5.page, () => ({ why: document.querySelector("[data-ted-blocked]")?.textContent ?? "", disabled: [...document.querySelectorAll("[data-ted-save]")].every((b) => b.disabled) }));
    check(`${tag} (h) a sign-in the rules would refuse says why, and Save is off`, h.why.length > 20 && h.disabled, JSON.stringify(h));
    await ctx.close(); ctx = null;

    // (i) a Prime is offered it too (the Owner's own account may hold only Prime); without the older app's Admin, Save is off.
    const o6 = await openApp(lang, width, `\nfor (const r of DATA.tenantMemberUids) r.roles = ["prime"];\nfor (const r of DATA.tenantPeople) if (r.personId === "p1") r.roles = ["prime"];\n`); ctx = o6.ctx;
    await openWord(o6.page);
    await openTool(o6.page).catch(() => {});
    const i = await ev(o6.page, () => ({ open: !!document.querySelector("dialog.titles-editor[open]"), off: [...document.querySelectorAll("[data-ted-save]")].every((b) => b.disabled) }));
    check(`${tag} (i) a Prime is offered the tool, and without the older app's Admin it cannot save`, i.open && i.off, JSON.stringify(i));
    await ctx.close(); ctx = null;

    // (e) a student is not offered the tool.
    const o4 = await openApp(lang, width, `\nfor (const r of DATA.tenantMemberUids) r.roles = ["student"];\nfor (const r of DATA.tenantPeople) if (r.personId === "p1") r.roles = ["student"];\n`); ctx = o4.ctx;
    await openWord(o4.page);
    await ev(o4.page, () => document.querySelector("[data-word-card-menu-toggle]")?.click()); await o4.page.waitForTimeout(400);
    const offered = await ev(o4.page, () => ({ btn: !!document.querySelector("[data-edit-titles]"), card: !!document.querySelector(".quran-word-card [data-word-progress-rec]") }));
    check(`${tag} (e) a student sees the card but no Edit titles button`, offered.card && !offered.btn, JSON.stringify(offered));
    check(`${tag} no page errors`, o.errors.filter((e) => !/CERT/.test(e)).length === 0, o.errors.join("; "));
    await ctx.close(); ctx = null;

    // (j) stage 2: the other Study and card headings take the Owner's words, wherever the Study screen and the Āyah card show them.
    const two = ["approach.take", "approach.status", "understanding.mark", "related.ayat", "related.hadith", "connected.ayat", "full.text", "search.quran"];
    const titles = Object.fromEntries(two.map((id) => [id, { [lang]: { text: `Mine ${id}`, was: "w", off: false } }]));
    const o7 = await openApp(lang, width, `\nDATA.appSettings = [{ _id: "wording", titles: ${JSON.stringify(titles)} }];\n` + ADMIN); ctx = o7.ctx;
    await o7.page.waitForTimeout(2000);
    const study = await ev(o7.page, () => ({ take: document.querySelector("#readBarTakeBtn")?.textContent, hub: document.querySelector(".wheel-cta-line1")?.textContent, opt: document.querySelector('h4[data-title-id="search.quran"]')?.textContent }));
    check(`${tag} (j) the Study screen's headings take the words`, study.take === "Mine approach.take" && study.hub === "Mine approach.take" && study.opt === "Mine search.quran", JSON.stringify(study));
    await openWord(o7.page);
    await ev(o7.page, () => document.querySelector("[data-word-card-close]")?.click()); await o7.page.waitForTimeout(600);
    await ev(o7.page, () => document.querySelector('[data-ayah-num-badge="1:1"]')?.click());
    await o7.page.waitForSelector("[data-ayah-sheet] .ayah-sheet-ref", { timeout: 8000 });
    await o7.page.waitForTimeout(1200);
    const card = await ev(o7.page, () => document.querySelector("[data-ayah-sheet]").textContent);
    const missing = ["approach.take", "approach.status", "understanding.mark", "related.ayat", "related.hadith", "connected.ayat", "full.text"].filter((id) => !card.includes(`Mine ${id}`));
    check(`${tag} (j) the Āyah card's section titles take the words`, missing.length === 0, missing.join(", "));
    await ctx.close(); ctx = null;

    // (k) stage 3: the menus and tabs take the Owner's words.
    const three = ["tab.approach", "tab.study", "tab.explore", "tab.map", "menu.read", "menu.notes", "menu.writing", "menu.vocabulary", "menu.options", "level.root", "level.family", "level.tasrif", "level.depth"];
    const t3 = Object.fromEntries(three.map((id) => [id, { [lang]: { text: `Mine ${id.split(".")[1]}`, was: "w", off: false } }]));
    const o8 = await openApp(lang, width, `\nDATA.appSettings = [{ _id: "wording", titles: ${JSON.stringify(t3)} }];\n` + ADMIN); ctx = o8.ctx;
    await o8.page.waitForTimeout(2000);
    const menus = await ev(o8.page, () => {
      const txt = (q) => document.querySelector(q)?.textContent.trim();
      return { approach: txt("#tabApproachBtn"), study: txt("#tabStudyBtn"), explore: txt("#tabExploreBtn"), map: txt("#tabJourneyBtn"), read: txt("#tabReadBtn"), notes: txt("#tabNoteBtn"), writing: txt('#tabWritingBtn [data-title-id]'), vocabulary: txt("#tabVocabularyBtn"), options: txt("#tabStudyOptionsBtn") };
    });
    const wrong = Object.entries(menus).filter(([k, v]) => v !== `Mine ${k}`);
    check(`${tag} (k) the bottom tabs and Study menu take the words`, wrong.length === 0, JSON.stringify(wrong));
    await openWord(o8.page);
    const tabs = await ev(o8.page, () => [...document.querySelectorAll(".quran-word-card [data-word-card-level] .word-card-tab-name")].map((e) => e.textContent));
    check(`${tag} (k) the Word card's level tabs take the words`, ["Mine root", "Mine family", "Mine tasrif", "Mine depth"].every((w) => tabs.includes(w)), JSON.stringify(tabs));
  } catch (error) {
    check(`${tag} run`, false, error.stack || error.message);
  } finally { await ctx?.close(); }
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
