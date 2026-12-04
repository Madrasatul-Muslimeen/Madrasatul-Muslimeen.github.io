// The Owner, 5 Dec 2026: "Enable the QCR list editable, addable, deletable here" (the QCR pop-up: Topic / Group / Attach / Level).
// In the pop-up's Group list an admin can add a group (＋), rename one (✎) and remove one (🗑 = ARCHIVE, I4/D6), each saved through the existing QCR save.
//   node tools/i18n-verify/qcr-popup-manage-browser.mjs [--mutate=nomanage]   (repo root, a server on QR_BASE)
//   nomanage   the pop-up's Group list is drawn without the tools -> every "tools" / "add" / "rename" / "remove" check FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`));
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = { nomanage: ["app/quranrevival.html", "renderQcrDrawerHtml(unitKey, openKey, { manage: true })", "renderQcrDrawerHtml(unitKey, openKey)"] };
if (MUTATE && !MUT[MUTATE]) throw new Error("unknown mutation " + MUTATE);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const [lang, width] of [["en", 390], ["en", 1280]]) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height: 844 } });
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE]; const text = fs.readFileSync(file, "utf8");
    if (!text.includes(a)) throw new Error("mutation target missing: " + MUTATE);
    await ctx.route("**/app/quranrevival.html", (r) => r.fulfill({ status: 200, contentType: "text/html", body: text.split(a).join(b) }));
  }
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  let nextAnswer = null; const asked = [];
  P.on("dialog", async (d) => { asked.push(d.type() + ":" + d.message()); if (d.type() === "prompt") await d.accept(nextAnswer ?? ""); else await d.accept(); });
  const ev = (f, a) => P.evaluate(f, a);
  await ev(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await ev(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(400);
  await ev(() => { const s = document.getElementById("surahSelect"); if (s.value !== "2") { s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); } });
  await P.waitForFunction(() => document.querySelector('#readView [data-word-occurrence^="quran-word-occurrence:v1:2:"]'), null, { timeout: 15000 });
  await ev(() => { const el = document.getElementById("ayahSelect"); el.value = "255"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForTimeout(900);
  await ev(() => document.querySelector('[data-ayah-num-badge="2:255"]')?.click());
  await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 8000 });
  await P.waitForTimeout(400);
  // the QCR data loads a moment after the sheet opens, so the tile is pressed until the pop-up is really up (a one-off press raced it now and then)
  await P.waitForFunction(() => { const p = document.getElementById("qcrPopup"); if (p && !p.hidden && p.querySelector("[data-note-qcr-dd-toggle]")) return true; document.querySelector("[data-ayah-sheet] [data-ayah-sheet-qcr]")?.click(); return false; }, null, { timeout: 20000, polling: 700 });
  await ev(() => document.querySelector('#qcrPopup [data-note-qcr-dd-toggle="group"]').click());
  await P.waitForTimeout(400);
  const groups = () => ev(() => [...document.querySelectorAll('#qcrPopup [data-note-qcr-dd-pop="group"] .qcr-pop-grouprow')].map((r) => r.textContent.replace(/[✎🗑]/g, "").trim()));
  const G = '#qcrPopup [data-note-qcr-dd-pop="group"]';
  const tools = () => ev((g) => ({ add: !!document.querySelector(`${g} [data-qcr-pop-add]`), ren: document.querySelectorAll(`${g} [data-qcr-pop-rename]`).length, arc: document.querySelectorAll(`${g} [data-qcr-pop-archive]`).length }), G);
  const before = await groups();
  check(`${tag} positive control: the Group list has groups (plus "— none —")`, before.length >= 2, JSON.stringify(before));
  const t0 = await tools();
  check(`${tag} the admin sees ＋ New group and ✎ / 🗑 on every group`, t0.add && t0.ren === before.length - 1 && t0.arc === before.length - 1, JSON.stringify(t0));
  const tall = await ev(() => [...document.querySelectorAll('#qcrPopup [data-note-qcr-dd-pop="group"] .qcr-pop-tool, #qcrPopup [data-note-qcr-dd-pop="group"] .qcr-pop-add')].every((b) => b.getBoundingClientRect().height >= 40 && b.getBoundingClientRect().width >= 40));
  check(`${tag} every tool is at least 40px`, tall);
  nextAnswer = "Zed test group";
  await ev(() => document.querySelector('#qcrPopup [data-note-qcr-dd-pop="group"] [data-qcr-pop-add]')?.click());
  await P.waitForTimeout(900);
  const afterAdd = await groups();
  check(`${tag} ＋ New group adds it, once (not once per earlier re-render)`, afterAdd.filter((g) => g === "Zed test group").length === 1 && asked.filter((a) => a.startsWith("prompt:")).length === 1, JSON.stringify([afterAdd, asked]));
  const open1 = await ev(() => document.querySelector('#qcrPopup [data-note-qcr-dd-pop="group"]')?.classList.contains("on"));
  check(`${tag} the Group list stays open after a change`, open1 === true);
  nextAnswer = "Zed renamed";
  await ev(() => { const row = [...document.querySelectorAll('#qcrPopup [data-note-qcr-dd-pop="group"] .qcr-pop-grouprow')].find((r) => /Zed test group/.test(r.textContent)); row?.querySelector("[data-qcr-pop-rename]")?.click(); });
  await P.waitForTimeout(900);
  const afterRen = await groups();
  check(`${tag} ✎ renames it`, afterRen.includes("Zed renamed") && !afterRen.includes("Zed test group"), JSON.stringify(afterRen));
  await ev(() => { const row = [...document.querySelectorAll('#qcrPopup [data-note-qcr-dd-pop="group"] .qcr-pop-grouprow')].find((r) => /Zed renamed/.test(r.textContent)); row?.querySelector("[data-qcr-pop-archive]")?.click(); });
  await P.waitForTimeout(900);
  const afterArc = await groups();
  check(`${tag} 🗑 removes it from the list (archived, asked first)`, !afterArc.includes("Zed renamed") && asked.some((a) => a.startsWith("confirm:")), JSON.stringify([afterArc, asked]));
  // the Attach list gets the same tools (the Owner, 5 Dec 2026: "QCR: Group, list, Level")
  await ev(() => document.querySelector('#qcrPopup [data-note-qcr-dd-toggle="attach"]')?.click());
  await P.waitForTimeout(400);
  const aT = await ev(() => { const pop = document.querySelector('#qcrPopup [data-note-qcr-dd-pop="attach"]'); return { rows: pop?.querySelectorAll(".qcr-pop-grouprow").length ?? 0, ren: pop?.querySelectorAll("[data-qcr-pop-rename]").length ?? 0, arc: pop?.querySelectorAll("[data-qcr-pop-archive]").length ?? 0, add: !!pop?.querySelector('[data-qcr-pop-add="attach"]') }; });
  check(`${tag} the Attach list has ✎ / 🗑 on every collection and a New group button`, aT.rows >= 2 && aT.ren === aT.rows && aT.arc === aT.rows && aT.add, JSON.stringify(aT));
  nextAnswer = "Attach new group";
  await ev(() => document.querySelector('#qcrPopup [data-note-qcr-dd-pop="attach"] [data-qcr-pop-add="attach"]')?.click());
  await P.waitForTimeout(900);
  const aN = await ev(() => { const row = [...document.querySelectorAll('#qcrPopup [data-note-qcr-dd-pop="attach"] .qcr-pop-grouprow')].find((r) => /Attach new group/.test(r.textContent)); return { found: !!row, ticked: !!row?.querySelector("input")?.checked, open: document.querySelector('#qcrPopup [data-note-qcr-dd-pop="attach"]')?.classList.contains("on") }; });
  check(`${tag} the Attach list's New group is created AND this āyah is filed in it (ticked), and the list stays open`, aN.found && aN.ticked && aN.open, JSON.stringify(aN));
  await ev(() => { const row = [...document.querySelectorAll('#qcrPopup [data-note-qcr-dd-pop="attach"] .qcr-pop-grouprow')].find((r) => /Attach new group/.test(r.textContent)); row?.querySelector("[data-qcr-pop-archive]")?.click(); });
  await P.waitForTimeout(900);
  const aG = await ev(() => [...document.querySelectorAll('#qcrPopup [data-note-qcr-dd-pop="attach"] .qcr-pop-grouprow')].some((r) => /Attach new group/.test(r.textContent)));
  check(`${tag} 🗑 in the Attach list archives it`, aG === false);
  await ctx.close();
}
console.log(`\n==== QCR pop-up: manage groups: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
await browser.close();
process.exit(fail ? 1 : 0);
