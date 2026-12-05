// Stumble to Unlock: the Hadith card's link "Study its grammar" (QR Lead, 5 Dec 2026). Run from the repository root, serve.js on :8080:
//   node tools/i18n-verify/stumble-hadith-card-link-browser.mjs [--gate=off] [--mutate=NAME]
// The gate (app/js/stumble-gate.js) is false in the real file. Gate ON is proved by serving it as true; gate OFF (--gate=off, also run by the default run) serves it untouched.
// Every mutation must make the run fail BY NAME (gate-off mutation: --mutate=leak --gate=off):
//   leak       the link ignores the gate                      -> "gate OFF: no link into Stumble anywhere on the card"
//   nolesson   the link shows for every quoted āyah           -> "no link for a quoted āyah with no live lesson"
//   noback     the link has no back=1                         -> "the link carries the way back"
//   noresume   the page's address is not set to reopen the hadith -> "Back from the lesson reopens this hadith's card"
import { chromium, newContext, BASE } from "./harness.mjs";
import fs from "node:fs";
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const MUTATE = arg("mutate"), GATE_OFF = process.argv.includes("--gate=off");
const GATE = "app/js/stumble-gate.js", HB = "app/js/hadith-browser.js";
const MUT = {
  leak: [HB, "if (isStumblePublic()) for (const [s, a] of hits) {", "if (true) for (const [s, a] of hits) {"],
  nolesson: [HB, "if (!hasStumbleLesson(+s, +a)) continue;", ""],
  noback: [GATE, "&back=1`; }", "`; }"],
  noresume: [HB, "history.replaceState(history.state, \"\", u);\n        } catch { /* the link still opens */ }\n      });\n      box.appendChild(st);", "} catch { /* the link still opens */ }\n      });\n      box.appendChild(st);"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); if (MUTATE) { fs.writeSync(1, `\n==== stumble-hadith-card-link-browser: ${pass} passed, ${fail} failed [MUTATE=${MUTATE}] (stopped at the first failure: a mutation run stops there so it fails fast) ====\n`); process.exit(1); } } };
const source = (file) => {
  let src = fs.readFileSync(file, "utf8");
  if (MUTATE && MUT[MUTATE][0] === file) { const [, a, b] = MUT[MUTATE]; if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); src = src.split(a).join(b); }
  if (file === GATE && !GATE_OFF) { if (src.split("export const STUMBLE_PUBLIC = false;").length !== 2) throw new Error("gate anchor missing"); src = src.replace("export const STUMBLE_PUBLIC = false;", "export const STUMBLE_PUBLIC = true;"); }
  return src;
};
const BOOK = "0261Muslim.Sahih.Shamela0001727-ara1"; // passage 1509 quotes 1:1, 1:2, 1:5, 1:7 (live lessons: 1:2 and 1:5); passage 611 quotes only 36:38
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}${GATE_OFF ? " gate off" : ""}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang === "bn" ? "bn" : null, viewport: { width, height: 900 } });
  for (const f of [GATE, HB]) await ctx.route(`**/${f.replace("app/", "")}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: source(f) }));
  const open = async (n) => { const P = await ctx.newPage(); P.on("pageerror", (e) => errors.push(String(e))); await P.goto(`${BASE}/app/hadith-collections.html?openiti=${BOOK}&passage=${n}&back=1`, { waitUntil: "networkidle" }); await P.waitForSelector(`[data-openiti-passage="${n}"] [data-ayat-quoted-link]`, { timeout: 25000 }); await P.waitForTimeout(300); return P; };
  const errors = [];
  const P = await open(1509);
  const links = await P.evaluate(() => [...document.querySelectorAll("[data-ayat-stumble-link]")].map((a) => ({ ref: a.dataset.ayatStumbleLink, href: a.getAttribute("href"), text: a.textContent.trim() })));
  const anyStumble = await P.evaluate(() => !!document.querySelector('a[href*="stumble"]'));
  if (GATE_OFF) check(`${tag} gate OFF: no link into Stumble anywhere on the card`, links.length === 0 && !anyStumble, JSON.stringify(links));
  else {
    check(`${tag} gate ON: the quoted 1:2 and 1:5 (live lessons) link to their lesson`, JSON.stringify(links.map((l) => l.ref)) === '["1:2","1:5"]' && links[0].href === "./stumble.html?surah=1&ayah=2&back=1" && links[1].href === "./stumble.html?surah=1&ayah=5&back=1", JSON.stringify(links));
    check(`${tag} the link carries the way back (back=1)`, links.length > 0 && links.every((l) => /[?&]back=1$/.test(l.href)), JSON.stringify(links));
    check(`${tag} no link for a quoted āyah with no live lesson (1:1 and 1:7 are drafts)`, !links.some((l) => l.ref === "1:1" || l.ref === "1:7"), JSON.stringify(links));
    check(`${tag} the link is worded in the reader's language`, links.length > 0 && (lang === "bn" ? /ব্যাকরণ/.test(links[0].text) : /grammar/i.test(links[0].text)), JSON.stringify(links[0]));
    const Q = await open(611);
    check(`${tag} a hadith quoting only an āyah with no lesson (36:38) has no link`, (await Q.evaluate(() => document.querySelectorAll("[data-ayat-stumble-link]").length)) === 0);
    await Q.close();
    // The way back: leave the address bare (as after moving about in the page), tap the link, then Back from the lesson.
    await P.evaluate(() => history.replaceState(history.state, "", location.pathname));
    await Promise.all([P.waitForURL(/stumble\.html/, { timeout: 15000 }), P.click('[data-ayat-stumble-link="1:5"]')]);
    await P.waitForSelector("[data-back]", { timeout: 15000 }).catch(() => {});
    check(`${tag} the lesson opens at 1:5 with ← Back`, (await P.evaluate(() => document.querySelector('[data-ayah][aria-pressed="true"]')?.dataset.ayah)) === "5" && !!(await P.$("[data-back]")));
    await P.click("[data-back]").catch(() => {});
    await P.waitForURL(/hadith-collections/, { timeout: 15000 }).catch(() => {});
    const back = await P.waitForSelector('[data-openiti-passage="1509"]', { timeout: 20000 }).then(() => true).catch(() => false);
    check(`${tag} Back from the lesson reopens this hadith's card`, back, P.url());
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
console.log(`\n==== stumble hadith-card link: ${pass} passed, ${fail} failed ${MUTATE ? `[MUTATE=${MUTATE}]` : ""}${GATE_OFF ? " [gate off]" : ""} ====`);
process.exit(fail ? 1 : 0);
