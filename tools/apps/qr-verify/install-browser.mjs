// PCA J117 (the Owner, 16 Nov 2026: "I rcvd a installed prompt on mobile for MSA … Why can't i have it for QR … too?"):
// QuranRevival installs as its own app, and Asma keeps its own install (J31). Against the built QR, on a phone (390):
//   - the front page (/ and /app/) and the four QR reader pages link qr.webmanifest, which the browser parses with
//     QR's name, id /app/, start /app/quranrevival.html, scope /app/, standalone, QR's colours, and three icons that are
//     served (200) as PNGs of the size they claim; the iPhone's home-screen icon link is there and served;
//   - asma.html and asma-about.html still link asma.webmanifest (Asma's own app), and never QR's;
//   - asma.html's visible Install button (the shared app/js/install-card.js) shows "Install Asma" when the browser offers;
//   - qr.webmanifest is never MSA's (no "MSA" in its name; MSA's manifest.webmanifest is not in the build).
// Chrome's installability-errors call is NOT used here: measured on 16 Nov 2026, the headless shell reports no error even
// with the manifest missing, so it cannot fail; the parsed manifest can. Full Chromium's real verdict for the front page
// is in asma-store-browser.mjs section 3 (with its own no-manifest control).
//   node tools/apps/qr-verify/install-browser.mjs        (needs serve-app on QR_BASE, default :8082; run-all.sh starts it)
//   --mutate=nomanifest  qr.webmanifest answers 404     -> "links qr.webmanifest, parsed as QuranRevival" FAILS
//   --mutate=noicon      qr-512.png answers 404          -> "icon … is served" FAILS
//   --mutate=asmaqr      asma.html's link points at QR's -> "asma.html keeps Asma's own install" FAILS
//   --mutate=nocard      QR's Quran page loads no card    -> '/app/quranrevival.html: … "Install QuranRevival" card' FAILS (J163)
//   --mutate=nofront     the front page loads no card     -> '/: … "Install QuranRevival" card' FAILS (J163)
//   --mutate=noearly     no keeper for an early offer      -> "an offer made before the card's file loaded is kept" FAILS (J163)
import "./_root.mjs"; // ported: runs against the built QR app (see _root.mjs)
import fs from "node:fs";

const MUTATE = process.argv.find((a) => a.startsWith("--mutate="))?.split("=")[1] ?? null;
if (MUTATE && !["nomanifest", "noicon", "asmaqr", "nocard", "nofront", "noearly"].includes(MUTATE)) throw new Error(`Unknown mutation "${MUTATE}"`);
const base = process.env.QR_BASE;
const { chromium } = await import("../../i18n-verify/harness.mjs");

let pass = 0, fail = 0;
const check = (ok, what, detail = "") => {
  if (ok instanceof Promise) throw new Error(`check() was handed a promise: ${what}`);
  ok ? pass++ : fail++;
  console.log(`${ok ? "ok  " : "FAIL"} ${what}${!ok && detail ? ` ${detail}` : ""}`);
};
// Fetched INSIDE the page (so it goes through the browser, as a phone's would; p.request bypasses context routes and
// let the noicon mutation through on the first run): HTTP status and the PNG's own width x height.
const getPng = (p, href) => p.evaluate(async (h) => {
  const r = await fetch(h, { cache: "no-store" });
  const b = new Uint8Array(await r.arrayBuffer());
  const png = b.length > 24 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const u32 = (i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  return { status: r.status, size: png ? `${u32(16)}x${u32(20)}` : "not a PNG" };
}, href);

check(!fs.existsSync("app/manifest.webmanifest"), "MSA's manifest.webmanifest is not in QR's build");

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  if (MUTATE === "nomanifest") await ctx.route("**/qr.webmanifest", (r) => r.fulfill({ status: 404, body: "" }));
  if (MUTATE === "noicon") await ctx.route("**/qr-512.png", (r) => r.fulfill({ status: 404, body: "" }));
  if (MUTATE === "asmaqr") await ctx.route("**/app/asma.html", async (r) => {
    const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace("./asma.webmanifest", "./qr.webmanifest") });
  });
  const cut = (glob, a) => ctx.route(glob, async (r) => {
    const res = await r.fetch(); const b = await res.text();
    if (!b.includes(a)) throw new Error(`mutation text not found: ${MUTATE}`);
    await r.fulfill({ response: res, body: b.split(a).join("") });
  });
  if (MUTATE === "nocard") await cut("**/app/quranrevival.html", 'import("./js/install-card.js");');
  if (MUTATE === "nofront") await cut(base + "/", '<script type="module" src="js/install-card.js"></script>');
  const manifestOf = async (p) => {
    const c = await ctx.newCDPSession(p);
    const m = await c.send("Page.getAppManifest");
    let data = null; try { data = JSON.parse(m.data || ""); } catch { /* none */ }
    return { url: m.url || "", data };
  };
  for (const u of ["/", "/app/index.html", "/app/quranrevival.html", "/app/ldog-study.html", "/app/journey-map.html", "/app/ayah-poster.html"]) {
    const p = await ctx.newPage();
    await p.goto(base + u, { waitUntil: "domcontentloaded" });
    const { url, data: m } = await manifestOf(p);
    check(url.endsWith("/app/qr.webmanifest") && m?.name === "QuranRevival", `${u} links qr.webmanifest, parsed as QuranRevival`, `${url} ${m?.name}`);
    if (u === "/app/quranrevival.html" && m) {
      check(m.id === "/app/" && m.start_url === "/app/quranrevival.html" && m.scope === "/app/" && m.display === "standalone",
        "QR's manifest: id /app/, starts on quranrevival.html, scope /app/, standalone", JSON.stringify([m.id, m.start_url, m.scope, m.display]));
      check(m.theme_color === "#0f4c4c" && m.background_color === "#0d2225" && !/MSA/.test(m.name + m.short_name), "QR's colours, and nothing called MSA");
      const want = { "qr-192.png": "192x192", "qr-512.png": "512x512", "qr-maskable-512.png": "512x512" };
      check((m.icons || []).length === 3 && m.icons.some((i) => i.purpose === "maskable"), "three icons, one maskable");
      for (const ic of m.icons || []) {
        const r = await getPng(p, new URL(ic.src, url).href);
        const name = ic.src.split("/").pop();
        check(r.status === 200 && r.size === want[name] && ic.sizes === want[name], `icon ${name} is served, a ${want[name]} PNG`, `${r.status} ${r.size}`);
      }
    }
    const apple = await p.evaluate(() => document.querySelector('link[rel="apple-touch-icon"]')?.href || "");
    const ar = apple ? await getPng(p, apple) : null;
    check(/qr-apple-touch-icon\.png$/.test(apple) && ar?.status === 200 && ar.size === "180x180", `${u} has the iPhone home-screen icon (180x180, served)`, `${apple} ${JSON.stringify(ar)}`);
    await p.close();
  }
  for (const u of ["/app/asma.html", "/app/asma-about.html"]) {
    const p = await ctx.newPage();
    await p.goto(base + u, { waitUntil: "domcontentloaded" });
    const { url, data: m } = await manifestOf(p);
    check(url.endsWith("/app/asma.webmanifest") && m?.name === "Asma ul Husna", `${u} keeps Asma's own install (asma.webmanifest)`, `${url} ${m?.name}`);
    await p.close();
  }
  // PCA J117 (the Owner: "Do it for Asma too"): Asma's visible Install button, the shared app/js/install-card.js. A browser
  // install offer made by hand is kept for the button ONLY with the card on screen (nothing covering it).
  // UPDATED IN PLACE for PCF MSA J163 (the Owner, 24 Dec 2026: "Install QR as an app" -> "Add the Install card"): this used to
  // assert "the QR reader pages never load the card (QuranRevival keeps the browser's own offer)". Now QR's Quran page and
  // its front page show "Install QuranRevival" too; Asma's pages keep "Install Asma" (a separate app, its own manifest).
  const offer = (p) => p.evaluate(() => {
    const ev = new Event("beforeinstallprompt", { cancelable: true });
    window.__prompted = 0; ev.prompt = () => { window.__prompted++; return Promise.resolve(); }; ev.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  const cardNow = (p) => p.evaluate(() => {
    const c = document.getElementById("mmInstallCard");
    if (!c || c.hidden) return { card: false };
    const q = c.getBoundingClientRect(), go = c.querySelector(".mm-install-go"), g = go.getBoundingClientRect();
    const at = document.elementFromPoint(g.left + g.width / 2, g.top + g.height / 2);
    return { card: true, title: c.querySelector(".mm-install-title").textContent, inside: q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight, btn: g.height, hit: at === go || go.contains(at) };
  });
  for (const [u, name] of [["/app/asma.html", "Asma"], ["/app/quranrevival.html", "QuranRevival"], ["/", "QuranRevival"]]) {
    const p = await ctx.newPage();
    await p.goto(base + u, { waitUntil: "networkidle" });
    await p.waitForFunction(() => [...document.scripts].some((s) => /install-card\.js/.test(s.src + s.textContent)), null, { timeout: 3000 }).catch(() => {});
    await p.waitForTimeout(400);
    await p.waitForFunction(() => !document.querySelector(".app-splash-overlay"), null, { timeout: 20000 }).catch(() => {}); // the first-visit splash (z-index 20000) covers the card for a few seconds on a slow machine; the card is meant to show once it closes
    const before = (await cardNow(p)).card;
    const prevented = await offer(p);
    await p.waitForTimeout(100);
    const r = await cardNow(p);
    check(!before && prevented && r.card && r.title === `Install ${name}` && r.inside && r.btn >= 40 && r.hit, `${u}: the browser's offer is kept for a visible "Install ${name}" card (inside the screen, button >= 40px, nothing covering it)`, JSON.stringify({ before, prevented, ...r }));
    if (r.card) await p.click("#mmInstallCard .mm-install-go");
    check((await p.evaluate(() => window.__prompted)) === 1, `${u}: Install calls the browser's own prompt`);
    await p.close();
  }
  // J163: an offer that comes BEFORE the card's file has loaded (it is loaded only once the page sees QR's manifest) is kept
  // for the card, not lost. The card's file is held back 1.5s; the offer is made while it waits.
  {
    const slow = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    await slow.route("**/js/install-card.js*", async (r) => { const res = await r.fetch(); await new Promise((ok) => setTimeout(ok, 1500)); await r.fulfill({ response: res }); });
    if (MUTATE === "noearly") await slow.route("**/app/quranrevival.html", async (r) => {
      const res = await r.fetch(); const b = await res.text(); const a = 'addEventListener("beforeinstallprompt", (ev) => { if (!window.__mmInstallEarly) window.__mmInstallEarly = ev; }, { once: true });';
      if (!b.includes(a)) throw new Error("mutation text not found: noearly");
      await r.fulfill({ response: res, body: b.split(a).join("") });
    });
    const p = await slow.newPage();
    await p.goto(base + "/app/quranrevival.html", { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => [...document.scripts].some((s) => /qr\\?\.webmanifest/.test(s.textContent)), null, { timeout: 5000 }).catch(() => {});
    const loadedYet = await p.evaluate(() => !!document.getElementById("mmInstallStyle") || performance.getEntriesByType("resource").some((e) => /install-card\.js/.test(e.name) && e.responseEnd > 0));
    const prevented = await offer(p);
    await p.waitForFunction(() => { const c = document.getElementById("mmInstallCard"); return c && !c.hidden; }, null, { timeout: 6000 }).catch(() => {});
    const r = await cardNow(p);
    check(!loadedYet && r.card && r.title === "Install QuranRevival", "/app/quranrevival.html: an offer made before the card's file loaded is kept for the card", JSON.stringify({ loadedYet, prevented, ...r }));
    await slow.close();
  }
  await ctx.close();
} finally {
  await browser.close();
}
console.log(`\n==== QR installs as its own app (PCA J117)${MUTATE ? ` [mutation ${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
