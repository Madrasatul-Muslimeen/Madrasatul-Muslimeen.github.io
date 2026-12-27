// PCF MSA J196 stage 2b -- the other acts that count as an attempt, in a real browser: Mark as read, an āyah listened to
// the end, a saved writing sheet, a mark put on a word. A silent sound file stands in for the recitation. Needs `node serve.js`.
import { chromium, newContext, openPage } from "./harness.mjs";

let pass = 0, fail = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

/** Half a second of silence, as a WAV. */
const wav = (() => {
  const n = 4000, b = Buffer.alloc(44 + n, 128);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write("data", 36); b.writeUInt32LE(n, 40);
  return b;
})();
const attempts = (page, prefix) => page.evaluate((p) => (window.__stubWriteData ?? []).filter((w) => w.col === "records")
  .flatMap((w) => Object.entries(w.data).flatMap(([k, v]) => k.startsWith(`attempts.${p}`) ? [[k.slice(9), v]] : k === "attempts" ? Object.entries(v).filter(([kk]) => kk.startsWith(p)) : []))
  .map(([k, v]) => [k, JSON.stringify(v)]), prefix);
const waitAttempt = async (page, prefix) => {
  for (let i = 0; i < 60; i++) { const a = await attempts(page, prefix); if (a.length) return a; await page.waitForTimeout(100); }
  return [];
};
const click = (page, sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);

async function open(w, h) {
  const ctx = await newContext(browser, { appLang: "en", viewport: { width: w, height: h } });
  await ctx.route(/\.(mp3|ogg|m4a)(\?.*)?$/i, (r) => r.fulfill({ status: 200, contentType: "audio/wav", headers: { "access-control-allow-origin": "*" }, body: wav }));
  await ctx.addInitScript(() => localStorage.setItem("mm_fatiha_bismillah_unnumbered", "0"));
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); if (!b.getBoundingClientRect().width) document.getElementById("tabStudyBtn").click(); });
  await page.waitForTimeout(150);
  await click(page, "#tabReadBtn");
  await page.waitForSelector('#readView [data-ayah-num-badge="1:1"]', { timeout: 8000 });
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}

for (const [w, h] of [[360, 740], [1280, 800]]) {
  const { ctx, page, errors } = await open(w, h);

  await click(page, "#readCompleteBtn");
  const read = await waitAttempt(page, "ayah:1:1::approach_0");
  check(`${w}: Mark as read counts one attempt at Reading`, read.length === 1 && /::approach_0[13]$/.test(read[0][0]) && /"how":"read"/.test(read[0][1]), JSON.stringify(read));

  await page.evaluate(() => { window.__stubWriteData = []; });
  await click(page, "#readPlayBtn");
  const heard = await waitAttempt(page, "ayah:1:1::approach_0");
  check(`${w}: an āyah played to the end counts one attempt at Listening`, heard.length === 1 && /::approach_0[78]$/.test(heard[0][0]) && /"how":"listened"/.test(heard[0][1]), JSON.stringify(heard));
  await page.evaluate(() => { window.__stubWriteData = []; });
  await click(page, "#readPlayBtn");
  await page.waitForTimeout(1500);
  check(`${w}: the same āyah heard again the same day is not counted`, (await attempts(page, "ayah:1:1::approach_0")).length === 0);

  await click(page, '#readQuickMenuSlot [data-qm-writing], #readView [data-qm-writing]');
  await page.waitForSelector('[data-ws="save"]', { state: "attached", timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1200);
  await page.evaluate(() => { window.__stubWriteData = []; });
  await click(page, '[data-ws="save"]');
  const written = await waitAttempt(page, "");
  check(`${w}: saving the writing sheet counts one attempt at Arabic Writing`, written.length === 1 && /::approach_05$/.test(written[0][0]) && /"how":"writing"/.test(written[0][1]), JSON.stringify(written));
  await ctx.close();

  const second = await open(w, h);
  const p = second.page;
  await click(p, '[data-word-occurrence="quran-word-occurrence:v1:1:1:1"]');
  await p.waitForSelector("#quranWordCardMount [data-word-mark]", { timeout: 10000 }).catch(() => {});
  await p.evaluate(() => { window.__stubWriteData = []; });
  await click(p, '#quranWordCardMount [data-word-mark]:nth-of-type(2)');
  const marked = await waitAttempt(p, "qword:1:1:1::");
  check(`${w}: a mark put on a word counts one attempt at Word-by-Word`, marked.length === 1 && /::approach_04$/.test(marked[0][0]) && /"how":"mark"/.test(marked[0][1]), JSON.stringify(marked));
  await p.waitForSelector("#quranWordCardMount [data-word-attempts]", { timeout: 4000 }).catch(() => {});
  const line = await p.evaluate(() => document.querySelector("#quranWordCardMount [data-word-attempts]")?.textContent ?? "");
  check(`${w}: the Word card shows the count and the date`, /Attempts: 1 · last \d/.test(line), line);
  await p.evaluate(() => { window.__stubWriteData = []; });
  await click(p, '#quranWordCardMount [data-word-mark][aria-pressed="true"]');
  await p.waitForTimeout(1200);
  check(`${w}: taking the mark off is not an attempt`, (await attempts(p, "qword:")).length === 0);

  const real = [...errors, ...second.errors].filter((e) => !/ERR_(TUNNEL_CONNECTION_FAILED|CERT_AUTHORITY_INVALID|FAILED)/.test(e));
  check(`${w}: no page errors`, !real.length, real.join("; "));
  await second.ctx.close();
}
await browser.close();
console.log(`\n==== attempts, other acts (J196 2b): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
