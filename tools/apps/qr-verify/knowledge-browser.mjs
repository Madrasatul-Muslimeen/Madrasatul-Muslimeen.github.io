// QR-only (the Owner, 14 Dec 2026 Sydney: "QuranRevival Knowledge", in the Home menu, with screenshots).
// Checks, at 390 wide in English: app/knowledge.html draws every How to use part and every release from knowledge-data.js
// with no page error, #whats-new opens What's new, every link and button is 40px or taller; the front page links the page
// and its version number opens What's new; Asma's footer links it; Quran Study's Home menu carries it and its version
// number opens What's new (qr-copied-page.js added as QR's worker adds it).
//   node tools/apps/qr-verify/knowledge-browser.mjs          (against QR_BASE, default http://localhost:8082)
//   SHOTS=<dir>  also takes the How to use pictures, <dir>/<id>.jpg for each HOWTO id it has a recipe for (390x844,
//                English, Night). The qr-knowledge-shots workflow runs this after each release with
//                SHOTS=apps/qr/site/app/img/knowledge. A picture whose recipe fails is reported and left as it was.
import { REPO, importBuilt } from "./_root.mjs";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const base = process.env.QR_BASE;
const SHOTS = process.env.SHOTS ? path.resolve(REPO, process.env.SHOTS) : "";
let pass = 0, fail = 0;
const check = (ok, what) => { ok ? pass++ : fail++; console.log(`${ok ? "ok  " : "FAIL"} ${what}`); };
const { HOWTO, RELEASES } = await importBuilt("app/js/knowledge-data.js");
const ids = HOWTO.flatMap((g) => g.items.map((i) => i.id));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addInitScript(() => { try { localStorage.setItem("mm_disable_service_worker", "1"); localStorage.setItem("mm_disable_screensaver", "1"); localStorage.setItem("mm_app_lang", "en"); } catch {} });
let page = await ctx.newPage(); // the pictures swap in a signed-in page (below)
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const small = () => page.evaluate(() => [...document.querySelectorAll("a, button")].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < 40).map((e) => e.textContent.trim().slice(0, 20)));
// What QR's worker does to a copied page (app/sw.js withQrLinks): the checks run with the worker off, so add it here.
const copied = async () => { await page.addScriptTag({ type: "module", url: "/app/js/qr-copied-page.js" }); await page.waitForTimeout(400); };
// A tap the way a reader taps; when something lies over the control, say what (for the log) and press it directly.
const tap = async (sel) => {
  try { await page.click(sel, { timeout: 4000 }); return; } catch { /* covered or out of view: below */ }
  const why = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return "not in the page";
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return "not shown";
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return top && !el.contains(top) ? `covered by ${top.tagName.toLowerCase()}${top.id ? "#" + top.id : ""}${typeof top.className === "string" && top.className ? "." + top.className.trim().split(/\s+/).join(".") : ""}` : `at ${Math.round(r.left)},${Math.round(r.top)}`;
  }, sel);
  console.log(`note ${sel}: ${why}; pressed directly`);
  await page.$eval(sel, (el) => el.click());
};
const study = async (url = "/app/quranrevival.html") => {
  await page.goto(base + url, { waitUntil: "load" });
  await page.waitForSelector("#tabRow", { state: "visible", timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(2500);
  await copied();
};

try {
  // ---- the page itself
  await page.goto(base + "/app/knowledge.html", { waitUntil: "load" });
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => ({
    items: document.querySelectorAll('[data-k-part="howto"] .kn-item h3').length,
    howShown: !document.querySelector('[data-k-part="howto"]').hidden,
    tabs: document.querySelectorAll("[data-k-tab]").length,
    title: document.querySelector("h1")?.textContent,
  }));
  check(r.title === "QuranRevival Knowledge", `the page is titled QuranRevival Knowledge (${r.title})`);
  check(r.items === ids.length && r.howShown, `How to use shows all ${ids.length} parts (${r.items})`);
  check((await small()).length === 0, `every link and button is 40px or taller (${(await small()).join(", ")})`);
  // What it is for (PCF MSA J137): every part carries one plain purpose line in the data, drawn under its title and
  // above its picture and steps, inside its card, readable (4.5:1 or more) in Night and in Light.
  const noPurpose = HOWTO.flatMap((g) => g.items).filter((i) => !(typeof i.purpose === "string" && i.purpose.trim().length >= 30)).map((i) => i.id);
  check(noPurpose.length === 0, `J137 every How to use part has a What it is for line in knowledge-data.js (missing: ${noPurpose.join(", ") || "none"})`);
  const purposeOnPage = async () => page.evaluate(() => {
    const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
    const bgOf = (e) => { for (; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(.*, 0\)$/.test(b) && b !== "transparent") return b; } return "rgb(255, 255, 255)"; };
    const bad = [];
    let drawn = 0, minRatio = 99;
    for (const it of document.querySelectorAll('[data-k-part="howto"] .kn-item:not(.kn-soon)')) {
      const p = it.querySelector(":scope > .kn-purpose"), h = it.querySelector(":scope > h3"), ol = it.querySelector(":scope > ol");
      if (!p) { bad.push(`${it.id}: none`); continue; }
      drawn++;
      const r = p.getBoundingClientRect(), c = it.getBoundingClientRect();
      if (!p.textContent.startsWith("What it is for: ") || p.textContent.length < 46) bad.push(`${it.id}: text "${p.textContent.slice(0, 30)}"`);
      if (!(h.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING) || !(p.compareDocumentPosition(ol) & Node.DOCUMENT_POSITION_FOLLOWING)) bad.push(`${it.id}: not between the title and the steps`);
      const img = it.querySelector(":scope > img");
      if (img && !(p.compareDocumentPosition(img) & Node.DOCUMENT_POSITION_FOLLOWING)) bad.push(`${it.id}: below its picture`);
      if (!r.height || r.left < c.left - 0.5 || r.right > c.right + 0.5) bad.push(`${it.id}: outside its card`);
      const a = lum(getComputedStyle(p).color), b = lum(bgOf(p));
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      minRatio = Math.min(minRatio, ratio);
      if (ratio < 4.5) bad.push(`${it.id}: contrast ${ratio.toFixed(2)}`);
    }
    return { drawn, bad, minRatio: Math.round(minRatio * 100) / 100 };
  });
  for (const [look, vw] of [["Night", 390], ["Light", 390], ["Night", 1280], ["Light", 320]]) {
    await page.setViewportSize({ width: vw, height: 844 });
    await page.evaluate((l) => { try { localStorage.setItem("mm_card_look", l === "Light" ? "light" : "night"); } catch {} }, look);
    await page.reload({ waitUntil: "load" });
    await page.waitForTimeout(300);
    check(await page.evaluate(() => document.documentElement.getAttribute("data-card-look")) === look.toLowerCase(), `J137 positive control: the page is in ${look}`);
    const pu = await purposeOnPage();
    check(pu.drawn === ids.length && pu.bad.length === 0, `J137 ${look} ${vw}: every part shows What it is for under its title, inside its card, contrast ${pu.minRatio}:1 or more (${pu.drawn}/${ids.length}; ${pu.bad.slice(0, 4).join("; ") || "ok"})`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await tap('[data-k-tab="whatsnew"]');
  const w = await page.evaluate(() => ({ n: document.querySelectorAll('[data-k-part="whatsnew"] .kn-release').length, hash: location.hash, cur: document.querySelector(".kn-current")?.textContent }));
  check(w.n === RELEASES.length && w.hash === "#whats-new", `What's new shows ${RELEASES.length} releases and sets #whats-new (${w.n}, ${w.hash})`);
  check(/^You have v\d+\.\d+\.$/.test(w.cur || ""), `What's new says the version on this device (${w.cur})`);
  await page.goto(base + "/app/knowledge.html#whats-new", { waitUntil: "load" });
  check(await page.evaluate(() => !document.querySelector('[data-k-part="whatsnew"]').hidden), "an address ending #whats-new opens What's new");

  // ---- the ways in
  await page.goto(base + "/", { waitUntil: "load" });
  const f = await page.evaluate(() => ({ k: document.getElementById("qfKnowledge")?.href, v: document.getElementById("qfVersion")?.href, vt: document.getElementById("qfVersion")?.textContent }));
  check(f.k && new URL(f.k).pathname === "/app/knowledge.html", `the front page links QuranRevival Knowledge (${f.k})`);
  check(f.v && f.v.endsWith("/app/knowledge.html#whats-new") && /\d/.test(f.vt), `the front page's version number opens What's new (${f.vt})`);
  await page.goto(base + "/app/asma.html", { waitUntil: "load" });
  check(await page.evaluate(() => [...document.querySelectorAll("footer a")].some((a) => new URL(a.href).pathname === "/app/knowledge.html")), "Asma's footer links QuranRevival Knowledge");
  check(await page.evaluate(() => !!document.querySelector('[data-qa-update] a[href="./knowledge.html#whats-new"]')), "Asma's new-version note has What's new");
  await study();
  const h = await page.evaluate(() => ({ a: document.querySelector("#topNav .nav-cat-home [data-qr-knowledge]")?.getAttribute("href"), v: document.getElementById("appVersion")?.getAttribute("role") }));
  check(h.a === "./knowledge.html", `Quran Study's Home menu carries QuranRevival Knowledge (${h.a})`);
  check(h.v === "link", "Quran Study's version number is a way to What's new");
  check(errors.length === 0, `no page errors (${errors.slice(0, 3).join(" | ")})`);

  // ---- the pictures
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    // Quran Study shows its study screens only to a signed-in reader: sign in as a STUDENT with the suites' Firebase stub
    // (as student-browser.mjs does), named "Student" with a made-up address so no real account shows in a picture.
    const { newContext } = await import("../../i18n-verify/harness.mjs");
    const { stubFor } = await import("../../i18n-verify/firebase-stub.mjs");
    const seed = 'DATA.tenantMemberUids[0].roles = ["student"];\nDATA.tenantPeople[0].roles = ["student"];\n';
    const sctx = await newContext(browser, { appLang: "en", viewport: { width: 390, height: 844 }, extraSeedJs: seed });
    const stub = stubFor({ banner: true, extraSeedJs: seed }).replaceAll('email: "smahk9@gmail.com", displayName: "Owner"', 'email: "student@example.com", displayName: "Student"').replaceAll('"Ahsan"', '"Student"').replaceAll('"আহসান"', '"ছাত্র"').replaceAll('"Maryam"', '"Child"').replaceAll('"মারইয়াম"', '"শিশু"');
    // Every Firebase module (auth, firestore, ...) gets the renamed stub; firebase-app.js keeps the harness's re-export.
    await sctx.route("https://www.gstatic.com/firebasejs/**", (r) => /firebase-app\.js$/.test(r.request().url()) ? r.fallback() : r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: stub }));
    await sctx.route("**/archive.org/**", (r) => r.abort());
    page = await sctx.newPage();
    const read = async () => { await study(); await tap("#tabStudyBtn"); await tap("#tabReadBtn"); await page.waitForTimeout(3000); };
    // The stub cannot save a new Note, so the Notes picture would show two save errors no reader sees: hide just those messages.
    const hideStubSaveErrors = async () => {
      for (const f of page.frames()) {
        await f.evaluate(() => {
          const bad = /could not be made just now|did not go through/;
          for (const el of document.querySelectorAll("body *")) {
            if (el.offsetParent === null || !bad.test(el.textContent)) continue;
            if ([...el.children].some((c) => bad.test(c.textContent))) continue;
            let box = el;  // the whole message box (its Ref line and ✕ too), never a larger panel
            const extra = (n) => n.textContent.replace(el.textContent, "").trim().length;  // text that is not the message itself
            while (box.parentElement && box.parentElement !== document.body && extra(box.parentElement) < 80 && !box.parentElement.querySelector("iframe, input, textarea, h1, h2, h3")) box = box.parentElement;
            box.style.display = "none";
          }
        }).catch(() => {});
      }
      await page.waitForTimeout(300);
    };
    const RECIPES = {
      front: async () => { await page.goto(base + "/", { waitUntil: "load" }); },
      "home-menu": async () => { await study(); await tap("#topNav .nav-cat-home > summary"); },
      approach: async () => { await study(); },
      "study-menu": async () => { await study(); await tap("#tabStudyBtn"); },
      read,
      mushaf: async () => { await read(); await tap("#readMushafBtn"); await page.waitForTimeout(2500); },
      where: async () => { await read(); await tap("#readLocBtn"); },
      search: async () => { await read(); await tap("#readSearchBtn"); },
      "word-card": async () => { await read(); await page.$$eval(".ayah-word-clickable", (els) => { const shown = els.filter((e) => e.offsetParent); shown[shown.length - 1]?.click(); }); await page.waitForTimeout(2500); },
      notes: async () => { await study(); await tap("#tabStudyBtn"); await tap("#tabNoteBtn"); await page.waitForTimeout(2500); await hideStubSaveErrors(); },
      writing: async () => { await study(); await tap("#tabStudyBtn"); await tap("#tabWritingBtn"); await page.waitForTimeout(2500); },
      vocabulary: async () => { await study(); await tap("#tabStudyBtn"); await tap("#tabVocabularyBtn"); await page.waitForTimeout(2500); },
      options: async () => { await study(); await tap("#tabStudyBtn"); await tap("#tabStudyOptionsBtn"); await page.waitForTimeout(1000); },
      journey: async () => { await study("/app/journey-map.html#folders"); },
      asma: async () => { await page.goto(base + "/app/asma.html", { waitUntil: "load" }); await page.waitForTimeout(1500); },
      "asma-groups": async () => { await page.goto(base + "/app/asma.html", { waitUntil: "load" }); await page.waitForTimeout(1000); await page.getByRole("button", { name: "Groups", exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1500); },
    };
    let took = 0;
    // The Word card is taken straight after Read: the Mushaf picture leaves the page-by-page view on, where words are not buttons.
    const order = ids.filter((id) => id !== "word-card");
    if (ids.includes("word-card")) order.splice(order.indexOf("read") + 1, 0, "word-card");
    for (const id of order) {
      if (!RECIPES[id]) { console.log(`note no picture recipe for ${id}`); continue; }
      try {
        await RECIPES[id]();
        await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(SHOTS, `${id}.jpg`), type: "jpeg", quality: 70 });
        took++;
        console.log(`shot ${id}`);
      } catch (e) {
        console.log(`note picture ${id} not taken: ${e.message.split("\n")[0]}`);
      }
    }
    console.log(`pictures: ${took} of ${ids.length} taken into ${path.relative(REPO, SHOTS)}`);
  }
} finally {
  await browser.close();
}
console.log(`==== knowledge-browser: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
