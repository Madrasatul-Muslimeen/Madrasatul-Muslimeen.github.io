// PCF MSA J163 (the Owner, 24 Dec 2026: "Install QR as an app" -> "Add the Install card"): QuranRevival's Quran page loads
// the shared Install card ONLY when the page links QR's own manifest (qr.webmanifest, as the QR build does). MMSA's own
// quranrevival.html links manifest.webmanifest, so it must load NO card and show none: MMSA is unchanged.
//   (a) MMSA's page (source, :8080): no install-card.js is requested, no card appears even when the browser offers;
//   (b) positive control: the SAME page with its manifest link pointed at qr.webmanifest loads the card and shows
//       "Install QuranRevival" when the browser offers (so (a) is not passing because the loader is broken).
// QR's own side (the built app) is checked by tools/apps/qr-verify/install-browser.mjs.
// Mutation (rewrites the SERVED page, never the file on disk):
//   MUT=always   the loader ignores the manifest test  -> "(a) MMSA's Quran page loads no install card" FAILS
// Run from the repository root with serve.js on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
const MUT = process.env.MUT || "";
let pass = 0, fail = 0, mutApplied = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const LOADER = 'if (qrManifest && /(^|\\/)qr\\.webmanifest$/.test(qrManifest.getAttribute("href") || "")) {';
import fs from "node:fs";
if (!fs.existsSync("build/qr/app/qr.webmanifest")) throw new Error("build QR first: node tools/apps/build-app.mjs qr");
const QR_MANIFEST = fs.readFileSync("build/qr/app/qr.webmanifest", "utf8");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const [label, asQr] of [["(a) MMSA", false], ["(b) positive control, manifest pointed at qr.webmanifest", true]]) for (const width of [390, 1280]) {
  const ctx = await newContext(browser, { banner: false, viewport: { width, height: 844 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  // the source tree has no qr.webmanifest (the QR build writes it from app/apps/qr.json), so serve the built one
  if (asQr) await ctx.route("**/app/qr.webmanifest", (r) => r.fulfill({ status: 200, contentType: "application/manifest+json", body: QR_MANIFEST }));
  const asked = [];
  ctx.on("request", (r) => { if (/install-card\.js/.test(r.url())) asked.push(r.url()); });
  if (asQr || MUT) await ctx.route("**/app/quranrevival.html", async (route) => {
    const res = await route.fetch(); let b = await res.text();
    if (asQr) b = b.replace('<link rel="manifest" href="./manifest.webmanifest" />', '<link rel="manifest" href="./qr.webmanifest" />');
    if (MUT === "always") { const n = b.split(LOADER).length - 1; mutApplied = Math.max(mutApplied, n); b = b.split(LOADER).join("if (true) {"); }
    route.fulfill({ response: res, body: b });
  });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForTimeout(1200);
  const href = await page.evaluate(() => document.querySelector('link[rel="manifest"]')?.getAttribute("href"));
  await page.evaluate(() => { const ev = new Event("beforeinstallprompt", { cancelable: true }); ev.prompt = () => Promise.resolve(); ev.userChoice = Promise.resolve({ outcome: "dismissed" }); window.dispatchEvent(ev); });
  await page.waitForTimeout(400);
  const card = await page.evaluate(() => { const c = document.getElementById("mmInstallCard"); return c && !c.hidden ? c.querySelector(".mm-install-title").textContent : null; });
  const tag = `${label} ${width}:`;
  if (!asQr) check(`${tag} MMSA's Quran page loads no install card and shows none (manifest ${href})`, href === "./manifest.webmanifest" && asked.length === 0 && card === null, JSON.stringify({ href, asked: asked.length, card }));
  else check(`${tag} the card loads and shows "Install QuranRevival"`, href === "./qr.webmanifest" && asked.length > 0 && card === "Install QuranRevival", JSON.stringify({ href, asked: asked.length, card }));
  await ctx.close();
}
await browser.close();
if (MUT && mutApplied === 0) { console.log(`  FAIL  mutation text not found: ${MUT}`); fail++; }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
