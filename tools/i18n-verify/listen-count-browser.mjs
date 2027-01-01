// PCF MSA J196 -- counting listening (app/js/listen-count.js): once per āyah per day, when it plays to the end.
// The fixture's Approach "memorise" answers as the Listening family; every recitation file is the repo's own 3-second clip.
// Run from the repository root with serve.js on :8080.
//   --mutate=nohook     the player never says an āyah finished  -> "played to the end is counted" fails
//   --mutate=nodedupe   the day's set is not read               -> "a second page the same day does not count again" fails
//   --mutate=noview     a View-as preview counts too            -> "a preview counts nothing" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PG = "app/quranrevival.html", TOOLS = "app/js/approach-tools.js", COUNT = "app/js/listen-count.js", AUDIO = "app/js/audio-player.js";
const MUT = {
  nohook: [AUDIO, "try { onAyahFinished?.(surah, ayahNum, to ?? ayahNum); }", "try {}"],
  nodedupe: [COUNT, "const heard = new Set(week.exists() ? week.data().listenDays?.[day] ?? [] : []);", "const heard = new Set();"],
  noview: [PG, "currentActingPersonId() && !currentPreview().viewAsRole", "currentActingPersonId()"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };

// The arithmetic the Architect asked for: a heavy week (700 āyāt a day, 7 days) in Firestore's own size rules (a string is its UTF-8 bytes + 1).
{
  const keys = Array.from({ length: 700 }, (_, i) => `ayah:2:${(i % 286) + 1}`);
  const day = 11 + keys.reduce((n, k) => n + Buffer.byteLength(k) + 1, 0); // field name "YYYY-MM-DD" + 1
  const week = 11 + day * 7;
  console.log(`  heavy week, listenDays alone: ${week} bytes; index entries: ${700 * 7}`);
  check("a heavy week stays far under Firestore's 1 MiB and 40,000 index entries", week < 150000 && 700 * 7 < 40000, `${week}`);
}

const SEED = `DATA.records.push({ _id: TENANT_ID + "__p1__surah_1", tenantId: TENANT_ID, personId: "p1", chunkKey: "surah_1", entries: {} });`;
const DAY = new Date().toISOString().slice(0, 10);
const HEARD = `DATA.activity = DATA.activity.filter((x) => x._id !== "__WEEK__"); DATA.activity.push({ _id: "__WEEK__", tenantId: TENANT_ID, listenDays: { "${DAY}": ["ayah:1:1"] }, entries: [] });`;
const clip = fs.readFileSync("tools/quran-data-pull/output/audio/audhu.mp3");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--autoplay-policy=no-user-gesture-required"] });

async function open(extra = "", viewAs = null) {
  const ctx = await newContext(browser, { banner: false, appLang: "en", viewport: { width: 390, height: 844 }, extraSeedJs: SEED + extra, pcBlocks: false });
  await ctx.route("**/*.mp3", (r) => r.fulfill({ status: 200, contentType: "audio/mpeg", body: clip }));
  const mutated = MUTATE ? MUT[MUTATE] : null;
  const serve = (path, type) => ctx.route(`**/${path}*`, async (r) => {
    let src = fs.readFileSync(path, "utf8");
    if (path === TOOLS) src = src.replace('approach_01: "recite",', 'memorise: "listen", approach_01: "recite",');
    if (mutated && mutated[0] === path) { const n = src.split(mutated[1]).length - 1; if (n !== 1) throw new Error(`mutation anchor found ${n} times: ${MUTATE}`); src = src.replace(mutated[1], mutated[2]); }
    await r.fulfill({ status: 200, contentType: type, body: src });
  });
  await serve(TOOLS, "application/javascript");
  if (mutated && mutated[0] !== TOOLS) await serve(mutated[0], mutated[0].endsWith(".html") ? "text/html; charset=utf-8" : "application/javascript");
  if (viewAs) await ctx.addInitScript((role) => { localStorage.setItem("qr.sessionContext", JSON.stringify({ tenantId: "t1", personId: "p1", roles: ["owner", "prime"], viewAsRole: role, selectedPersonId: "p1" })); }, viewAs);
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay, .mm-splash-overlay').forEach((e) => e.remove()));
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'), null, { timeout: 20000 });
  await page.waitForTimeout(500);
  await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await page.waitForTimeout(700); // the Owner, 1 Jan 2027: the tools are under Action
  await page.evaluate(() => document.querySelector('[data-approach-card] [data-ac-panel="action"][aria-expanded="false"]')?.click());
  await page.waitForTimeout(800);
  return { ctx, page, errors };
}
const card = '[data-approach-card="over"]';
const press = async (page, sel) => { await page.evaluate((s) => document.querySelector(s)?.click(), `${card} ${sel}`); await page.waitForTimeout(300); };
const writes = (page) => page.evaluate(() => (window.__stubWriteData || []).filter((w) => (w.col === "activity" || w.col === "records") && JSON.stringify(w.data ?? {}).includes("listen")));
const heardText = (page) => page.evaluate((c) => document.querySelector(`${c} [data-ac-heard]`)?.textContent ?? "", card);

try {
  { // played to the end
    const { ctx, page, errors } = await open();
    check("the card says nothing has been listened to yet", /Not listened to yet/.test(await heardText(page)), await heardText(page));
    await press(page, '[data-ac-act="play"]');
    await page.waitForTimeout(12000);
    const w = await writes(page);
    const act = w.find((x) => x.col === "activity"), rec = w.find((x) => x.col === "records");
    check("played to the end is counted on the day", !!act && JSON.stringify(act.data).includes("ayah:1:1"), JSON.stringify(w));
    check("and on the āyah's running total", !!rec && JSON.stringify(rec.data).includes("ayah:1:1") && /"n":1/.test(JSON.stringify(rec.data)), JSON.stringify(w));
    check("entries[] is not written over", !!act && !("entries" in act.data && act.data.entries.length), JSON.stringify(act?.data));
    check("the card then says it was listened to", /1 day/.test(await heardText(page)), await heardText(page));
    const before = (await writes(page)).length;
    await press(page, '[data-ac-act="play"]'); await page.waitForTimeout(10000);
    check("hearing it again the same day writes nothing more", (await writes(page)).length === before, `${before} -> ${(await writes(page)).length}`);
    check("no page errors", errors.filter((e) => !/ERR_CERT|archive\.org/.test(e)).length === 0, errors.join(" | ").slice(0, 300));
    await ctx.close();
  }
  { // stopped before the end
    const { ctx, page } = await open();
    await press(page, '[data-ac-act="play"]'); await page.waitForTimeout(600);
    await press(page, '[data-ac-act="stopplay"]'); await page.waitForTimeout(2500);
    check("stopped before the end counts nothing", (await writes(page)).length === 0, JSON.stringify(await writes(page)));
    await ctx.close();
  }
  { // already heard today (another page or device)
    const probe = await open(); await press(probe.page, '[data-ac-act="play"]'); await probe.page.waitForTimeout(12000);
    const id = (await writes(probe.page)).find((x) => x.col === "activity")?.id; await probe.ctx.close();
    const { ctx, page } = await open(HEARD.replaceAll("__WEEK__", id ?? "none"));
    await press(page, '[data-ac-act="play"]'); await page.waitForTimeout(12000);
    check("a second page the same day does not count again", (await writes(page)).length === 0, JSON.stringify(await writes(page)));
    await ctx.close();
  }
  { // View as
    const { ctx, page } = await open("", "student");
    await press(page, '[data-ac-act="play"]'); await page.waitForTimeout(12000);
    check("a preview counts nothing", (await writes(page)).length === 0, JSON.stringify(await writes(page)));
    await ctx.close();
  }
} catch (e) { check("ran", false, String(e).slice(0, 400)); }
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
