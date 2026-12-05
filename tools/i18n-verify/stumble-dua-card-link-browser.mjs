// Stumble to Unlock: the Qur'anic Dua card's link "Study this āyah's grammar" (QR Lead, 5 Dec 2026). Run from the repository root, serve.js on :8080:
//   node tools/i18n-verify/stumble-dua-card-link-browser.mjs [--gate=off] [--mutate=NAME]
// No real Qur'anic dua is in Al-Fatihah (the only surah with live lessons), so the run serves groups.json with two EXTRA prophets' items put first
// (refs 1:5, a live lesson; 2:255, none) -- the real file is untouched. The gate (app/js/stumble-gate.js) is false in the real file; gate ON is proved by serving it as true.
// Every mutation must make the run fail BY NAME (gate-off mutation: --mutate=leak --gate=off):
//   leak       the link ignores the gate              -> "gate OFF: no link into Stumble anywhere on the card"
//   nolesson   the link shows for every āyah          -> "no link on an āyah with no live lesson (2:255 has none)"
//   noback     the link has no back=1                 -> "the link carries the way back"
//   nowayback  the page stops keeping the open card in its address -> "Back from the lesson reopens the same Dua card"
import { chromium, newContext, BASE } from "./harness.mjs";
import fs from "node:fs";
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const MUTATE = arg("mutate"), GATE_OFF = process.argv.includes("--gate=off");
const GATE = "app/js/stumble-gate.js", DS = "app/js/dua-study.js";
const MUT = {
  leak: [DS, "const sm = isStumblePublic() ? /^", "const sm = true ? /^"],
  nolesson: [DS, "if (sm && hasStumbleLesson(+sm[1], +sm[2])) {", "if (sm) {"],
  noback: [GATE, "&back=1`; }", "`; }"],
  nowayback: [DS, "if (where.open != null) u.searchParams.set(\"open\", String(where.open));", ""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); if (MUTATE) { fs.writeSync(1, `\n==== stumble-dua-card-link-browser: ${pass} passed, ${fail} failed [MUTATE=${MUTATE}] (stopped at the first failure: a mutation run stops there so it fails fast) ====\n`); process.exit(1); } } };
const source = (file) => {
  let src = fs.readFileSync(file, "utf8");
  if (MUTATE && MUT[MUTATE][0] === file) { const [, a, b] = MUT[MUTATE]; if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); src = src.split(a).join(b); }
  if (file === GATE && !GATE_OFF) { if (src.split("export const STUMBLE_PUBLIC = false;").length !== 2) throw new Error("gate anchor missing"); src = src.replace("export const STUMBLE_PUBLIC = true;", "x").replace("export const STUMBLE_PUBLIC = false;", "export const STUMBLE_PUBLIC = true;"); }
  return src;
};
const groups = JSON.parse(fs.readFileSync("tools/hadith-data-pull/output/dua/groups.json", "utf8"));
const proph = groups.groups.find((g) => g.id === "prophets");
proph.items.unshift({ ...proph.items[0], ref: "2:255" }); proph.items.unshift({ ...proph.items[0], ref: "1:5" });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}${GATE_OFF ? " gate off" : ""}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang === "bn" ? "bn" : null, viewport: { width, height: 900 } });
  for (const f of [GATE, DS]) await ctx.route(`**/${f.replace("app/", "")}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: source(f) }));
  await ctx.route("**/dua/groups.json*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(groups) }));
  const errors = [];
  const open = async (n) => { const P = await ctx.newPage(); P.on("pageerror", (e) => errors.push(String(e))); await P.goto(`${BASE}/app/dua-study.html?g=prophets&open=${n}&back=1`, { waitUntil: "networkidle" }); await P.waitForSelector("[data-dua-quran]", { timeout: 25000 }); await P.waitForTimeout(300); return P; };
  const grab = (P) => P.evaluate(() => ({ ref: document.querySelector("[data-dua-quran]")?.dataset.duaQuran, links: [...document.querySelectorAll(".dua-quran-stumble")].map((a) => ({ href: a.getAttribute("href"), text: a.textContent.trim() })), any: !!document.querySelector('a[href*="stumble"]') }));
  const P1 = await open(1), c1 = await grab(P1);
  const P2 = await open(2), c2 = await grab(P2);
  if (GATE_OFF) check(`${tag} gate OFF: no link into Stumble anywhere on the card`, c1.ref === "1:5" && !c1.any && !c2.any, JSON.stringify([c1, c2]));
  else {
    check(`${tag} gate ON: 1:5 (live lesson) links to its lesson`, c1.ref === "1:5" && c1.links.length === 1 && c1.links[0].href === "./stumble.html?surah=1&ayah=5&back=1", JSON.stringify(c1));
    check(`${tag} the link carries the way back (back=1)`, c1.links.length === 1 && /[?&]back=1$/.test(c1.links[0].href), JSON.stringify(c1));
    check(`${tag} no link on an āyah with no live lesson (2:255 has none)`, c2.ref === "2:255" && !c2.any, JSON.stringify(c2));
    check(`${tag} the link is worded in the reader's language`, c1.links.length === 1 && (lang === "bn" ? /ব্যাকরণ/.test(c1.links[0].text) : /grammar/i.test(c1.links[0].text)), JSON.stringify(c1.links));
    await Promise.all([P1.waitForURL(/stumble\.html/, { timeout: 15000 }), P1.evaluate(() => document.querySelector(".dua-quran-stumble").click())]);
    await P1.waitForSelector("[data-back]", { timeout: 15000 }).catch(() => {});
    check(`${tag} the lesson opens at 1:5 with ← Back`, (await P1.evaluate(() => document.querySelector('[data-ayah][aria-pressed="true"]')?.dataset.ayah)) === "5" && !!(await P1.$("[data-back]")));
    await P1.click("[data-back]").catch(() => {});
    await P1.waitForURL(/dua-study/, { timeout: 15000 }).catch(() => {});
    const back = await P1.waitForSelector('[data-dua-quran="1:5"]', { timeout: 20000 }).then(() => true).catch(() => false);
    check(`${tag} Back from the lesson reopens the same Dua card`, back, P1.url());
  }
  check(`${tag} no page errors`, errors.length === 0, errors.join(" | "));
  await ctx.close();
}
await browser.close();
if (!GATE_OFF && !MUTATE) {
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync(process.execPath, [process.argv[1], "--gate=off"], { encoding: "utf8" });
  check("gate OFF run: " + ((r.stdout.match(/==== .*/g) || ["(no summary)"]).pop()), r.status === 0, r.stdout.slice(-300));
}
console.log(`\n==== stumble dua-card link: ${pass} passed, ${fail} failed ${MUTATE ? `[MUTATE=${MUTATE}]` : ""}${GATE_OFF ? " [gate off]" : ""} ====`);
process.exit(fail ? 1 : 0);
