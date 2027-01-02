// INVITE ONLY (the Owner, 2 Jan 2027): js/invite-gate.js shows nothing but the invite screen to anyone who is not a
// confirmed member. Needs `node serve.js` on 8080 (QR_BASE for another). Run from the repository root.
import { chromium, newContext, BASE } from "./harness.mjs";
import { stubFor } from "./firebase-stub.mjs";

let pass = 0, fail = 0;
const ok = (cond, name, got = "") => { cond ? pass++ : fail++; console.log(`  ${cond ? "PASS" : "FAIL"} ${name}${cond ? "" : ` — ${got}`}`); };
const browser = await chromium.launch();
const state = (page) => page.evaluate(() => ({
  locked: document.documentElement.classList.contains("mm-locked"),
  box: document.getElementById("mmGate")?.innerText || "",
  shown: [...document.body.children].filter((e) => e.id !== "mmGate" && getComputedStyle(e).display !== "none" && !["SCRIPT", "STYLE", "TEMPLATE"].includes(e.tagName)).length,
  flag: localStorage.getItem("mm_member_uid"),
}));

async function visit(path, { force = true, signedOut = false, member = true, flag = null, viewport = { width: 390, height: 844 } } = {}) {
  const ctx = await newContext(browser, { viewport, extraSeedJs: member ? null : "DATA.tenantMemberUids = [];" });
  if (signedOut) await ctx.route("https://www.gstatic.com/firebasejs/*/firebase-auth.js", (r) => {
    const body = stubFor({ banner: false });
    const out = body.replace(/(export function onAuthStateChanged\(auth, cb\) \{ setTimeout\(\(\) => cb\()[^)]*\)/, "$1null)");
    if (out === body) throw new Error("signed-out edit did not apply");
    r.fulfill({ contentType: "text/javascript", body: out });
  });
  await ctx.addInitScript(({ force, flag }) => {
    if (force) localStorage.setItem("mm_gate_force", "1");
    if (flag && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("mm_member_uid", flag); }
  }, { force, flag });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${BASE}/app/${path}`, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  const s = await state(page);
  if (process.env.LOOK) await page.screenshot({ path: `${process.env.LOOK}/gate-${path.replace(/\W/g, "")}-${signedOut ? "out" : member ? "in" : "no"}${force ? "" : "-off"}.png` });
  await ctx.close();
  return { ...s, errors };
}

for (const path of ["quranrevival.html", "index.html", "user-guide.html"]) {
  let s = await visit(path, { signedOut: true });
  ok(s.locked && s.shown === 0 && /invitation only/.test(s.box) && /Sign in with Google/.test(s.box), `${path}: signed out sees only the invite screen`, JSON.stringify(s));
  s = await visit(path, { member: false });
  ok(s.locked && s.shown === 0 && /has not been invited/.test(s.box) && !s.flag, `${path}: an uninvited account stays out`, JSON.stringify(s));
  s = await visit(path);
  ok(!s.locked && s.shown > 0 && !s.box && !!s.flag, `${path}: a member gets in and is remembered`, JSON.stringify(s));
}
let s = await visit("quranrevival.html", { signedOut: true, flag: "someone" });
ok(s.locked && s.shown === 0 && !s.flag, "a remembered device that signed out is locked again", JSON.stringify(s));
for (const path of ["accept-invite.html?token=x", "privacy.html"]) {
  s = await visit(path, { signedOut: true });
  ok(!s.locked && !s.box && s.shown > 0, `${path}: stays open`, JSON.stringify(s));
}
s = await visit("quranrevival.html", { force: false, signedOut: true });
ok(!s.locked && !s.box, "off the live sites the gate stays off (other suites untouched)", JSON.stringify(s));

await browser.close();
console.log(`\ninvite-gate-browser: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
