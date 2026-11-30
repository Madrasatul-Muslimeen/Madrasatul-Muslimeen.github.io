// The People page's "Open the invite in" choice and the link it copies (the Owner, 30 Nov 2026). Real page, real stub. Run from the repository root with the server on :8080:
//   node tools/i18n-verify/invite-link-browser.mjs [--mutate=NAME]
//   --mutate=ignore   the copied link ignores the choice (always MMSA)   -> "choosing QuranRevival copies a QuranRevival link" FAILS
//   --mutate=nosave   the choice is not remembered on the device         -> "the choice is remembered" FAILS
//   --mutate=nodef    the select starts on QuranRevival                  -> "the select starts on MMSA" FAILS
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const P = "app/people.html";
const MUT = {
  ignore: [P, "buildInviteLink(token, inviteAppEl.value, location.href)", "buildInviteLink(token, \"msa\", location.href)"],
  nosave: [P, "localStorage.setItem(\"mmsa.inviteApp\", inviteAppEl.value);", ""],
  nodef: [P, "inviteAppEl.value = inviteAppOf(localStorage.getItem(\"mmsa.inviteApp\"));", "inviteAppEl.value = \"qr\";"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
if (MUTATE) { const [f, a] = MUT[MUTATE]; if (fs.readFileSync(f, "utf8").split(a).length !== 2) { console.log(`  FAIL  mutation anchor missing or not unique: ${MUTATE}`); process.exit(1); } }
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
async function scenario(name, fn) { try { await fn(); } catch (e) { fail++; console.log(`  FAIL  [${name}] stopped: ${String(e?.message ?? e).split("\n")[0].slice(0, 160)}`); } }
const TOKEN = "06798f57-e689-4c34-9ca2-cee3ea52c347";
const SEED = `DATA.inviteTokens = [{ _id: "${TOKEN}", tenantId: DATA.tenantInvites[0].tenantId, email: "invited@example.com" }];`;
const browser = await chromium.launch();
async function open(width = 1280, lang = null) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height: 900 }, extraSeedJs: SEED });
  ctx.setDefaultTimeout(5000);
  await ctx.addInitScript(() => { window.__copied = []; try { Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.__copied.push(t); } }, configurable: true }); } catch (e) {} });
  if (MUTATE) { const [f, a, b] = MUT[MUTATE]; await ctx.route(`**/${f.replace(/^app\//, "")}*`, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: fs.readFileSync(f, "utf8").split(a).join(b) })); }
  const { page, errors } = await openPage(ctx, "/app/people.html");
  await page.waitForSelector(".getLinkBtn", { state: "visible", timeout: 12000 });
  return { ctx, page, errors };
}
const copyLink = async (page) => { await page.evaluate(() => { window.__copied = []; }); await page.click(".getLinkBtn"); await page.waitForFunction(() => window.__copied.length > 0, null, { timeout: 4000 }).catch(() => {}); return page.evaluate(() => window.__copied.at(-1) ?? null); };
try {
  await scenario("owner on a computer", async () => {
    const { ctx, page, errors } = await open();
    check("the select starts on MMSA", (await page.inputValue("#inviteApp")) === "msa");
    check("the select offers MMSA and QuranRevival", (await page.locator("#inviteApp option").allTextContents()).join("|") === "MMSA (the full Madrasah)|QuranRevival");
    check("by default the copied link is MMSA's", (await copyLink(page)) === `${new URL(page.url()).origin}/app/accept-invite.html?token=${TOKEN}`);
    await page.selectOption("#inviteApp", "qr");
    check("choosing QuranRevival copies a QuranRevival link", (await copyLink(page)) === `https://quranrevival.github.io/app/accept-invite.html?token=${TOKEN}`);
    await page.reload();
    await page.waitForSelector(".getLinkBtn", { state: "visible" });
    check("the choice is remembered on this device", (await page.inputValue("#inviteApp")) === "qr");
    await page.selectOption("#inviteApp", "msa");
    check("choosing MMSA again copies MMSA's link", /\/app\/accept-invite\.html\?token=/.test((await copyLink(page)) ?? "") && !(await copyLink(page)).includes("quranrevival"));
    check("no page errors", errors.filter((e) => !/ERR_CERT|archive\.org|api\.quran/.test(e)).length === 0, errors.slice(0, 2).join("|"));
    await ctx.close();
  });
  for (const [w, lang] of [[390, null], [320, "bn"]]) await scenario(`width ${w} ${lang || "en"}`, async () => {
    const { ctx, page } = await open(w, lang);
    const m = await page.evaluate(() => { const s = document.querySelector("#inviteApp"), r = s.getBoundingClientRect(); return { w: r.width, h: r.height, over: r.right > innerWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1 }; });
    check(`at ${w}px (${lang || "en"}) the choice fits on the screen and is tappable`, m.w > 0 && m.h >= 36 && !m.over, JSON.stringify(m));
    await ctx.close();
  });
} finally { await browser.close(); }
console.log(`\n==== Invite link (browser): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
