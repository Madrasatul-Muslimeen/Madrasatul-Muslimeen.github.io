// Stumble to Unlock: a guard that no suite relies on the REAL value of the public gate (app/js/stumble-gate.js). Run from the repository root:
//   node tools/i18n-verify/stumble-gate-state-guard.mjs [--mutate=NAME]   (added 5 Dec 2026, before the real gate is flipped)
// Every suite that proves a gate state must serve the gate file through stumble-gate-serve.mjs (gate off = STUMBLE_PUBLIC explicitly false, gate on = explicitly true).
//   reliant     a suite serves the real gate untouched for gate off     -> "no suite serves the real gate value (every suite uses stumble-gate-serve.mjs)"
//   weakhelper  the helper stops forcing the value                       -> "gateSource forces the state either way, whatever the real file says"
//   loosehelper the helper accepts a missing line                        -> "gateSource refuses a gate file whose STUMBLE_PUBLIC line is missing or doubled"
import fs from "node:fs";
import { gateSource } from "./stumble-gate-serve.mjs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !["reliant", "weakhelper", "loosehelper"].includes(MUTATE)) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };
const HELPER = fs.readFileSync("tools/i18n-verify/stumble-gate-serve.mjs", "utf8");
let force = gateSource;
if (MUTATE === "weakhelper") force = (real) => real;
if (MUTATE === "loosehelper") force = (real, on) => { try { return gateSource(real, on); } catch { return real; } };
const real = fs.readFileSync("app/js/stumble-gate.js", "utf8");
check("the real gate file has exactly one STUMBLE_PUBLIC line", (real.match(/export const STUMBLE_PUBLIC = (true|false);/g) ?? []).length === 1);
for (const start of ["false", "true"]) {
  const fake = real.replace(/export const STUMBLE_PUBLIC = (true|false);/, `export const STUMBLE_PUBLIC = ${start};`);
  check(`gateSource forces the state either way, whatever the real file says (real = ${start})`, /STUMBLE_PUBLIC = true;/.test(force(fake, true)) && /STUMBLE_PUBLIC = false;/.test(force(fake, false)) && !/STUMBLE_PUBLIC = false;/.test(force(fake, true)) && !/STUMBLE_PUBLIC = true;/.test(force(fake, false)));
}
let threw = 0;
for (const bad of [real.replace(/export const STUMBLE_PUBLIC = (true|false);/, ""), real + "\nexport const STUMBLE_PUBLIC = true;\n"]) { try { const out = force(bad, false); if (out === bad) threw += 0; } catch { threw += 1; } }
check("gateSource refuses a gate file whose STUMBLE_PUBLIC line is missing or doubled", threw === 2, String(threw));
// every suite that talks about the gate
let suites = fs.readdirSync("tools/i18n-verify").filter((f) => f.endsWith(".mjs") && f !== "stumble-gate-state-guard.mjs" && f !== "stumble-gate-serve.mjs");
const bad = [];
const scan = (f, text) => {
  if (!/stumble-gate\.js|GATE_OFF|--gate=off/.test(text)) return;
  const code = text.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  const uses = /from "\.\/stumble-gate-serve\.mjs"/.test(code) && /\b(gateSource|routeGate)\(/.test(code);
  const literal = /STUMBLE_PUBLIC = (true|false)/.test(code) || /if \(!GATE_OFF\) await ctx\.route/.test(code) || /file === GATE && !GATE_OFF/.test(code);
  if (!uses || literal) bad.push(f);
};
for (const f of suites) {
  let text = fs.readFileSync(`tools/i18n-verify/${f}`, "utf8");
  if (MUTATE === "reliant" && f === "stumble-hadith-card-link-browser.mjs") text = text.replace("if (file === GATE) src = gateSource(src, !GATE_OFF);", "if (file === GATE && !GATE_OFF) src = src.replace(\"STUMBLE_PUBLIC = false\", \"STUMBLE_PUBLIC = true\");");
  scan(f, text);
}
const gateSuites = suites.filter((f) => /stumble-gate\.js|GATE_OFF|--gate=off/.test(fs.readFileSync(`tools/i18n-verify/${f}`, "utf8")));
check("the guard sees the gate suites (positive control: at least seven)", gateSuites.length >= 7, String(gateSuites.length));
check("no suite serves the real gate value (every suite uses stumble-gate-serve.mjs)", bad.length === 0, bad.join());
console.log(`\n==== Stumble gate-state guard: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
