// Stumble to Unlock: the Ayah Card's link "Study this āyah's grammar" (QR Lead, 5 Dec 2026). Run from the repository root, serve.js on :8080:
//   node tools/i18n-verify/stumble-ayah-card-link-browser.mjs [--gate=off] [--mutate=NAME]
// The gate (app/js/stumble-gate.js) is false in the real file. Gate ON is proved by serving it as true; gate OFF (--gate=off, also run by the default run) by serving it untouched.
// Every mutation must make the run fail BY NAME (gate-off mutation: --mutate=leak --gate=off):
//   leak        the link ignores the gate                       -> "gate OFF: no link ... anywhere on the card" (needs --gate=off)
//   nolesson    the link shows on an āyah with no live lesson   -> "no link on an āyah with no live lesson (2:255 and 2:1 have none)"
//   noback      the link has no back=1                          -> "the link carries the way back"
//   nodeeplink  Stumble ignores ?surah=1&ayah=N                 -> "arriving from the card opens that āyah's lesson"
//   nowayback   Stumble draws no ← Back on arrival              -> "arriving from the card shows ← Back"
//   drift       the list of lesson āyāt stops matching the data -> "the lesson āyāt list is the live āyāt of data/stumble/surah-001.json"
import { chromium, newContext, BASE } from "./harness.mjs";
import fs from "node:fs";
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const MUTATE = arg("mutate"), GATE_OFF = process.argv.includes("--gate=off");
const GATE = "app/js/stumble-gate.js", SHEET = "app/js/ayah-action-sheet.js", PAGE = "app/js/stumble-page.js";
const MUT = {
  leak: [SHEET, "if (intro || !isStumblePublic()) return \"\";", "if (intro) return \"\";"],
  nolesson: [SHEET, "if (!m || !hasStumbleLesson(+m[1], +m[2])) return \"\";", "if (!m) return \"\";"],
  noback: [GATE, "&back=1`; }", "`; }"],
  nodeeplink: [PAGE, "if (+qs.get(\"surah\") === SURAH && an >= 1 && !(lp >= 1 && lp <= 9)) S.ayahN = an;", ""],
  nowayback: [PAGE, "if (qs.get(\"back\") === \"1\") S.back = { kind: \"page\" };", ""],
  drift: [GATE, "Object.freeze([1, 2, 3, 4, 5, 6, 7])", "Object.freeze([1, 2, 3, 4, 5, 6])"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };
const source = (file) => {
  let src = fs.readFileSync(file, "utf8");
  if (MUTATE && MUT[MUTATE][0] === file) { const [, a, b] = MUT[MUTATE]; if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); src = src.split(a).join(b); }
  if (file === GATE && !GATE_OFF) { if (src.split("export const STUMBLE_PUBLIC = false;").length !== 2) throw new Error("gate anchor missing"); src = src.replace("export const STUMBLE_PUBLIC = false;", "export const STUMBLE_PUBLIC = true;"); }
  return src;
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const KEYS = ["ayah:1:2", "ayah:1:5", "ayah:1:3", "ayah:2:255", "ayah:2:1"];
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}${GATE_OFF ? " gate off" : ""}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang === "bn" ? "bn" : null, viewport: { width, height: 900 } });
  for (const f of [GATE, SHEET, PAGE]) await ctx.route(`**/${f}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: source(f) }));
  const P = await ctx.newPage(); const errors = []; P.on("pageerror", (e) => errors.push(String(e)));
  await P.goto(`${BASE}/app/stumble.html`, { waitUntil: "networkidle" }); await P.waitForSelector(".ayah .word", { timeout: 10000 });
  const cards = await P.evaluate(async (keys) => {
    const m = await import("/app/js/ayah-action-sheet.js");
    const out = {};
    for (const k of [...keys, "intro"]) {
      const d = document.createElement("div"); d.innerHTML = m.renderAyahActionSheetHtml(k === "intro" ? { unitKey: "ayah:1:2", ref: "x", intro: { arabic: "a", translation: "b", backLabel: "c", opening: true } } : { unitKey: k, ref: k });
      const a = d.querySelector("[data-ayah-sheet-stumble-link]");
      out[k] = a ? { href: a.getAttribute("href"), text: a.textContent.trim(), any: !!d.querySelector('a[href*="stumble"]') } : { none: true, any: !!d.querySelector('a[href*="stumble"]') };
    }
    return out;
  }, KEYS);
  if (GATE_OFF) check(`${tag} gate OFF: no link into Stumble to Unlock anywhere on the card`, Object.values(cards).every((c) => c.none && !c.any), JSON.stringify(cards));
  else {
    check(`${tag} gate ON: 1:2, 1:3 and 1:5 (live lessons) link to their lesson`, cards["ayah:1:2"].href === "./stumble.html?surah=1&ayah=2&back=1" && cards["ayah:1:3"].href === "./stumble.html?surah=1&ayah=3&back=1" && cards["ayah:1:5"].href === "./stumble.html?surah=1&ayah=5&back=1", JSON.stringify(cards));
    check(`${tag} the link carries the way back (back=1)`, /[?&]back=1$/.test(cards["ayah:1:2"].href ?? ""), JSON.stringify(cards["ayah:1:2"]));
    // 5 Dec 2026: 1:3 is a live lesson now (the Owner approved lessons 1:1, 1:3, 1:4, 1:6, 1:7); the āyāt outside Al-Fatihah still have none.
check(`${tag} no link on an āyah with no live lesson (2:255 and 2:1 have none)`, cards["ayah:2:255"].none && cards["ayah:2:1"].none, JSON.stringify(cards));
    check(`${tag} no link on the Before Al-Fātiḥah item`, cards.intro.none, JSON.stringify(cards.intro));
    check(`${tag} the link is worded in the reader's language`, lang === "bn" ? /ব্যাকরণ/.test(cards["ayah:1:2"].text) : /grammar/i.test(cards["ayah:1:2"].text), cards["ayah:1:2"].text);
  }
  if (!GATE_OFF) {
    const L = await P.evaluate(async () => { const m = await import("/app/js/stumble-gate.js"); const d = await (await fetch("/data/stumble/surah-001.json")).json(); return { have: m.STUMBLE_LESSON_AYAT[1], live: d.ayat.filter((a) => a.status === "live").map((a) => a.ayah) }; });
    check(`${tag} the lesson āyāt list is the live āyāt of data/stumble/surah-001.json`, JSON.stringify(L.have) === JSON.stringify(L.live), JSON.stringify(L));
    for (const n of [5]) {
      const Q = await ctx.newPage();
      await Q.goto(`${BASE}/app/stumble.html?surah=1&ayah=${n}&back=1`, { waitUntil: "networkidle" }); await Q.waitForSelector(".ayah .word", { timeout: 10000 });
      const st = await Q.evaluate(() => ({ pressed: document.querySelector('[data-ayah][aria-pressed="true"]')?.dataset.ayah, back: !!document.querySelector("[data-back]") }));
      check(`${tag} arriving from the card opens that āyah's lesson (1:${n})`, st.pressed === String(n), JSON.stringify(st));
      check(`${tag} arriving from the card shows ← Back`, st.back, JSON.stringify(st));
      await Q.close();
    }
    const R = await ctx.newPage();
    await R.goto(`${BASE}/app/stumble.html?surah=1&ayah=5`, { waitUntil: "networkidle" }); await R.waitForSelector(".ayah .word", { timeout: 10000 });
    check(`${tag} without back=1 no ← Back is invented`, !(await R.evaluate(() => !!document.querySelector("[data-back]"))));
    await R.close();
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
console.log(`\n==== stumble ayah-card link: ${pass} passed, ${fail} failed ${MUTATE ? `[MUTATE=${MUTATE}]` : ""}${GATE_OFF ? " [gate off]" : ""} ====`);
process.exit(fail ? 1 : 0);
