// Stumble to Unlock: the unlocks saved in the student's account (docs/governance/2026-12-05-stumble-unlocks-in-the-account.md section 7 step 3).
// Run from the repository root with serve.js on :8080:  node tools/i18n-verify/stumble-account-browser.mjs [--mutate=NAME]
//   nowrite   unlocks never reach the account                 -> "an unlock is written to the account"
//   localwins the account copy is not merged in                -> "an unlock made on another device shows here"
//   dropreset "Start again" removes entries instead of marking -> "Start again keeps every entry, marked forgotten"
//   carry     one student's device copy goes to the next       -> "another student's device copy is not carried over"
import { chromium, newContext, BASE } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  nowrite: ["app/js/stumble-account.js", "const all = M.mergeSaved(local, remote);", "const all = M.mergeSaved(local, remote); return;"],
  localwins: ["app/js/stumble-account.js", "const all = M.mergeSaved(local, remote);", "const all = M.mergeSaved(local, null);"],
  dropreset: ["app/js/stumble-page.js", "saved = M.forgetAll(M.mergeSaved(saved, S.state), S.state.clock);", "saved = M.restoreSaved(null);"],
  carry: ["app/js/stumble-page.js", "const carried = deviceOwner ? null : saved;", "const carried = saved;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${JSON.stringify(d).slice(0, 300)}`); } };
const KEY = "t1__p1";
// The account as another device left it: one term learnt there.
const seed = `DATA.stumbleTerms = [{ _id: TENANT_ID + "__p1", tenantId: TENANT_ID, personId: "p1", clock: 5000, unlocked: { t_marfu: { state: "taught", since: 5000 } } }];
  DATA.stumblePrompts = []; window.__sd = DATA;`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function open({ pre = null, extra = seed } = {}) {
  const ctx = await newContext(browser, { banner: false, appLang: "en", viewport: { width: 390, height: 844 }, extraSeedJs: extra });
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing: ${MUTATE}`); await ctx.route(`**/${file}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: src.split(a).join(b) })); }
  if (pre) await ctx.addInitScript((p) => { if (!sessionStorage.getItem("pre")) { sessionStorage.setItem("pre", "1"); for (const [k, v] of Object.entries(p)) localStorage.setItem(k, v); } }, pre);
  const page = await ctx.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${BASE}/app/stumble.html`, { waitUntil: "networkidle" });
  await page.waitForSelector(".ayah .word", { timeout: 15000 }); await page.waitForTimeout(800);
  return { ctx, page, errors };
}
const names = (page) => page.evaluate(() => [...document.querySelectorAll(".ritem b")].map((b) => b.textContent));
const doc = (page, col, id) => page.evaluate(([c, i]) => (window.__sd?.[c] ?? []).find((d) => d._id.endsWith(i)) ?? null, [col, id]);
const where = (page) => page.textContent("[data-where]");
const learn = async (page) => { await page.click('[data-word="1"]'); await page.click("[data-show]"); await page.waitForTimeout(600); };
{
  const { ctx, page, errors } = await open();
  check("an unlock made on another device shows here", (await names(page)).length === 1, await names(page));
  check("the page says it is saved in the account", /saved in your account/.test(await where(page)), await where(page));
  await learn(page);
  const terms = await doc(page, "stumbleTerms", "__p1"), prompts = await doc(page, "stumblePrompts", "__p1__s1");
  check("an unlock is written to the account, and the other device's is still there", Object.keys(terms?.unlocked ?? {}).length === 3 && !!terms.unlocked.t_marfu, terms);
  const allowed = ["_id", "tenantId", "personId", "clock", "unlocked", "schemaVersion", "createdAt", "updatedAt", "createdBy"];
  check("the terms document holds only the fields the Rules allow", Object.keys(terms ?? {}).every((k) => allowed.includes(k)), Object.keys(terms ?? {}));
  check("the prompts document is made, per sūrah, with only the allowed fields", prompts?.surah === 1 && Object.keys(prompts.prompts).length === 1 && Object.keys(prompts).every((k) => ["_id", "tenantId", "personId", "surah", "prompts", "schemaVersion", "createdAt", "updatedAt", "createdBy"].includes(k)), prompts);
  await page.click("#rs"); await page.waitForTimeout(600);
  const after = await doc(page, "stumbleTerms", "__p1");
  check("Start again keeps every entry, marked forgotten", Object.keys(after.unlocked).length === 3 && Object.values(after.unlocked).every((u) => u.state === "forgotten"), after.unlocked);
  check("Start again empties the page", (await names(page)).length === 0, await names(page));
  await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".ayah .word"); await page.waitForTimeout(800);
  check("after a reload the older account copy does not bring them back", (await names(page)).length === 0, await names(page));
  await learn(page);
  check("learnt again after Start again: it counts again", (await names(page)).length === 2, await names(page));
  check("no page error", errors.length === 0, errors);
  await ctx.close();
}
{
  const other = { "stumble.owner.v1": "t9__p9", "stumble.state.v1:t9__p9": JSON.stringify({ clock: 9, unlocked: { t_ism: { state: "taught", since: 9 } }, prompts: {} }) };
  const { ctx, page } = await open({ pre: other });
  const n = await names(page);
  check("another student's device copy is not carried over", n.length === 1, n);
  await ctx.close();
}
{
  const { ctx, page } = await open({ pre: { "stumble.state.v1": JSON.stringify({ clock: 0, unlocked: { t_ism: { state: "taught", since: 0 } }, prompts: {} }) } });
  const terms = await doc(page, "stumbleTerms", "__p1");
  check("what was studied on this device before goes into the account", (await names(page)).length === 2 && !!terms?.unlocked?.t_ism, terms);
  await ctx.close();
}
{
  const { ctx, page } = await open({ extra: seed + " window.__stubFailTx = true;" });
  await learn(page);
  check("a refused save: the unlock stays on the device and the page says so", (await names(page)).length === 2 && /will be saved to your account/.test(await where(page)), [await names(page), await where(page)]);
  await ctx.close();
}
await browser.close();
console.log(`\n==== Stumble account: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
