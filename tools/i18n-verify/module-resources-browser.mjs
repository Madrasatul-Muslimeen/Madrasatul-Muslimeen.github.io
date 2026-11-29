// The Resources menu button on the Arabic Language page (the Owner, 29 Nov 2026): "Enable a Menu button here for 'Resources' ... add links of
// PDF, Videos, Audios under it ... 'ALS - Why Learning Arabic?' ... https://www.youtube.com/watch?v=SmbVPUiPdp0".
// Run from the repository root with serve.js on :8080:  node tools/i18n-verify/module-resources-browser.mjs [--mutate=NAME]
// The RESULT is asserted (the link on screen, the write to the tenant document), not that an element exists. A mutation serves ONE deliberate break:
//   --mutate=noeditgate  everyone may edit                                   -> "a student sees the links but no add form and no ✎ / 🗑" FAILS
//   --mutate=hidenow     🗑 hides on the first tap                           -> "the first tap on 🗑 only asks" FAILS
//   --mutate=nosave      the add is not stored on the tenant document        -> "adding a PDF is stored on the tenant document" FAILS
//   --mutate=noerror     a refused/failed action shows nothing               -> "a refused link shows why" and "a failed save is shown" FAIL
//   --mutate=nodraft     what was typed is lost when a save fails            -> "what was typed stays after a failed save" FAILS
//   --mutate=newtab      the link opens in the same tab                      -> "the Owner's link opens in a new tab" FAILS
//   --mutate=defaultoff  the Arabic page does not turn the button on         -> "the Resources button is on the Arabic page" FAILS
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const UI = "app/js/module-resources-ui.js", TS = "app/js/topic-study.js", AR = "app/arabic-study.html";
const MUT = {
  noeditgate: [TS, 'const resourcesCanEdit = () => !!myMemberships.find((m) => m.tenantId === activeTenantId) && currentPreview().effRoles.some((r) => r === "owner" || r === "prime");', "const resourcesCanEdit = () => true;"],
  hidenow: [UI, "if (pendingHideId !== id) {", "if (false) {"],
  nosave: [TS, "const clean = await saveModuleResources(db, activeTenantId, next, updateDocument);", "const clean = moduleResourcesFromTenantDoc({ [MODULE_RESOURCES_FIELD]: next });"],
  noerror: [UI, '${error ? `<p class="res-error" role="alert" id="resError">${escapeHtml(error)}</p>` : ""}', ""],
  nodraft: [UI, 'value="${escapeHtml(draft?.title ?? editing?.title ?? "")}"', 'value="${escapeHtml(editing?.title ?? "")}"'],
  newtab: [UI, 'target="_blank" rel="noopener noreferrer"', ""],
  defaultoff: [AR, "resources: true }", "}"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
if (MUTATE) { const [file, a] = MUT[MUTATE]; if (fs.readFileSync(file, "utf8").split(a).length !== 2) { console.log(`  FAIL  mutation anchor missing or not unique: ${MUTATE} (${file})`); process.exit(1); } }
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name}${detail ? `  ${detail}` : ""}`); }
};
// A scenario that cannot finish (a button that is not there, a timeout) is a NAMED failure, not an abort that hides the checks after it.
async function scenario(name, fn) { try { await fn(); } catch (e) { fail++; console.log(`  FAIL  [${name}] stopped: ${String(e?.message ?? e).split("\n")[0].slice(0, 160)}`); } }
const OWNER_URL = "https://www.youtube.com/watch?v=SmbVPUiPdp0", OWNER_TITLE = "ALS - Why Learning Arabic?";
// The stub never mutates its DATA (it records writes): so a test that saves twice must carry the first write over, as real Firestore does.
const SEED = (extra = "") => `window.__tenantDoc = () => DATA.tenants[0]; ${extra}`;
const SEED_LONG = SEED(`DATA.tenants[0].moduleResources = { arabic: [
  { id: "long1", title: ${JSON.stringify("Averyveryverylongtitlewithoutanyspacesatall".repeat(3))}, url: ${JSON.stringify("https://example.org/" + "x".repeat(300) + ".pdf")}, kind: "pdf" },
  { id: "aud1", title: "Listening practice, lesson 3 (audio, about twelve minutes) with a long name that has to wrap", url: "https://example.org/a.mp3" } ] };`);
const VIEW_AS_STUDENT = `try { localStorage.setItem("qr.sessionContext", JSON.stringify({ tenantId: "t1", personId: "p1", roles: ["owner", "prime"], viewAsRole: "student", selectedPersonId: "p1" })); } catch (e) {}`;

async function open(browser, { lang = null, width = 1280, seed = SEED(), mutate = true } = {}) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height: 900 }, extraSeedJs: seed });
  ctx.setDefaultTimeout(4000);
  if (MUTATE && mutate) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/${file.replace(/^app\//, "")}*`, async (r) => r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8", body: fs.readFileSync(file, "utf8").split(a).join(b) }));
  }
  const { page, errors } = await openPage(ctx, "/app/arabic-study.html");
  await page.waitForSelector("#app", { state: "visible", timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const writes = (page) => page.evaluate(() => (window.__stubWriteData || []).filter((w) => w.col === "tenants" && w.data && w.data.moduleResources).map((w) => w.data.moduleResources));
const carryOver = (page) => page.evaluate(() => { const w = (window.__stubWriteData || []).filter((x) => x.col === "tenants" && x.data.moduleResources).pop(); if (w) window.__tenantDoc().moduleResources = w.data.moduleResources; });
const panelText = (page) => page.evaluate(() => document.querySelector("#resourcesPanel")?.innerText ?? "");
const links = (page) => page.evaluate(() => [...document.querySelectorAll("#resourcesPanel a.res-link")].map((a) => ({ t: a.textContent, href: a.getAttribute("href"), target: a.target, rel: a.rel })));
const box = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, r: r.right }; }, sel);

const browser = await chromium.launch();
try {
  // ---------- the Owner (an owner/prime) on a computer ----------
  await scenario("the Owner on a computer", async () => {
    const { ctx, page, errors } = await open(browser);
    const btn = await box(page, "#resourcesBtn");
    check("the Resources button is on the Arabic page", !!btn && btn.w > 0);
    check("the button is at least 40px tall and says Resources", !!btn && btn.h >= 40 && /Resources/.test(await page.textContent("#resourcesBtn")), JSON.stringify(btn));
    check("the panel is closed until the button is pressed", (await page.getAttribute("#resourcesBtn", "aria-expanded")) === "false" && !(await page.isVisible("#resourcesPanel")));
    await page.click("#resourcesBtn");
    check("pressing the button opens the panel and says so (aria-expanded)", (await page.getAttribute("#resourcesBtn", "aria-expanded")) === "true" && (await page.isVisible("#resourcesPanel")));
    let ls = await links(page);
    check("the Owner's link is listed by its name, to its address", ls.length === 1 && ls[0].t === OWNER_TITLE && ls[0].href === OWNER_URL, JSON.stringify(ls));
    check("the Owner's link opens in a new tab and cannot reach back into the page", ls[0]?.target === "_blank" && /noopener/.test(ls[0]?.rel ?? ""), JSON.stringify(ls[0]));
    check("it is labelled a Video", /Video/.test(await panelText(page)));
    check("an owner sees the add form, ✎ and 🗑", (await page.isVisible("#resForm")) && (await page.locator("[data-res-edit]").count()) === 1 && (await page.locator("[data-res-hide]").count()) === 1);

    // refused input shows why and writes nothing
    await page.fill("#resTitle", "");
    await page.fill("#resUrl", "https://example.org/a.pdf");
    await page.click("#resSubmit");
    check("a link with no name is refused and says why", /name/i.test((await page.textContent("#resError").catch(() => "")) ?? "") && (await writes(page)).length === 0, String(await page.textContent("#resError").catch(() => null)));
    await page.fill("#resTitle", "Bad one");
    await page.fill("#resUrl", "javascript:alert(1)");
    await page.click("#resSubmit");
    check("a javascript: address is refused and says why (a refused link shows why)", /http/i.test((await page.textContent("#resError").catch(() => "")) ?? "") && (await writes(page)).length === 0, String(await page.textContent("#resError").catch(() => null)));
    check("what was typed stays after a refused link", (await page.inputValue("#resTitle")) === "Bad one" && (await page.inputValue("#resUrl")) === "javascript:alert(1)");

    // add a PDF
    await page.fill("#resTitle", "Arabic alphabet sheet");
    await page.fill("#resUrl", "https://example.org/alphabet.pdf");
    await page.click("#resSubmit");
    await page.waitForTimeout(500);
    let w = await writes(page);
    const added = w[0]?.arabic?.find((x) => x.title === "Arabic alphabet sheet");
    check("adding a PDF is stored on the tenant document (one field, the detected type)", w.length === 1 && !!added && added.kind === "pdf" && added.url === "https://example.org/alphabet.pdf" && /^[A-Za-z0-9_-]+$/.test(added.id), JSON.stringify(w));
    ls = await links(page);
    check("the new link shows at once, after the Owner's", ls.length === 2 && ls[0].t === OWNER_TITLE && ls[1].t === "Arabic alphabet sheet", JSON.stringify(ls.map((l) => l.t)));
    check("the form is empty again after a save", (await page.inputValue("#resTitle")) === "");
    await carryOver(page);

    // edit it
    await page.click('[data-res-edit]:near(:text("Arabic alphabet sheet"))').catch(async () => { await page.locator("[data-res-edit]").nth(1).click(); });
    check("✎ puts the link's name and address in the form, for saving changes", (await page.inputValue("#resTitle")) === "Arabic alphabet sheet" && (await page.inputValue("#resUrl")) === "https://example.org/alphabet.pdf" && /Save changes/.test(await page.textContent("#resSubmit")));
    await page.fill("#resTitle", "Arabic alphabet sheet (v2)");
    await page.click("#resSubmit");
    await page.waitForTimeout(500);
    w = await writes(page);
    const edited = w[1]?.arabic ?? [];
    check("saving a change replaces that link (same id, no copy), and keeps the first one", edited.length === 1 && edited[0].title === "Arabic alphabet sheet (v2)" && edited[0].id === added.id, JSON.stringify(w[1]));
    check("the list shows the new name once", (await links(page)).filter((l) => l.t.includes("alphabet")).length === 1 && (await links(page)).some((l) => l.t === "Arabic alphabet sheet (v2)"));
    await carryOver(page);

    // hide: first tap asks, second hides
    const before = (await writes(page)).length;
    await page.locator("[data-res-hide]").nth(1).click();
    check("the first tap on 🗑 only asks (nothing is written)", /\?/.test(await page.locator("[data-res-hide]").nth(1).textContent({ timeout: 1500 }).catch(() => "")) && (await writes(page)).length === before);
    await page.locator("[data-res-hide]").nth(1).click();
    await page.waitForTimeout(500);
    w = await writes(page);
    check("the second tap hides it: stored as hidden, not deleted", w.length === before + 1 && w.at(-1).arabic.some((x) => x.id === added.id && x.hidden === true), JSON.stringify(w.at(-1)));
    check("a hidden link leaves the list but stays under Hidden with Show again", (await links(page)).every((l) => !l.t.includes("alphabet")) && /Hidden/.test(await panelText(page)) && (await page.locator("[data-res-show]").count()) === 1);
    await carryOver(page);
    await page.click("[data-res-show]");
    await page.waitForTimeout(500);
    w = await writes(page);
    check("Show again brings it back", w.at(-1).arabic.some((x) => x.id === added.id && !x.hidden) && (await links(page)).some((l) => l.t.includes("alphabet")));
    await carryOver(page);

    // hide the built-in link, then show it again
    await page.locator("[data-res-hide]").first().click();
    await page.locator("[data-res-hide]").first().click();
    await page.waitForTimeout(500);
    w = await writes(page);
    check("the Owner's own link can be hidden too (stored copy marked hidden) and is shown again from Hidden", w.at(-1).arabic.some((x) => x.id === "als-why-learning-arabic" && x.hidden === true) && (await links(page)).every((l) => l.t !== OWNER_TITLE) && (await page.locator("[data-res-show]").count()) === 1);
    check("no page errors on a computer", errors.filter((e) => !/ERR_CERT|ERR_NAME|net::|Failed to load resource/.test(e)).length === 0, errors.join(" | ").slice(0, 200));
    await ctx.close();
  });

  // ---------- a student (the owner viewing as a student) ----------
  await scenario("a student", async () => {
    const { ctx, page } = await open(browser, { seed: SEED(VIEW_AS_STUDENT) });
    await page.click("#resourcesBtn");
    const ls = await links(page);
    check("a student sees the links but no add form and no ✎ / 🗑", ls.length === 1 && ls[0].t === OWNER_TITLE && !(await page.locator("#resForm").count()) && !(await page.locator("[data-res-edit], [data-res-hide]").count()),
      `${ls.length} links, form ${await page.locator("#resForm").count()}, tools ${await page.locator("[data-res-edit], [data-res-hide]").count()}`);
    await ctx.close();
  });

  // ---------- links the owner stored are read back for everyone (a student), hidden ones are not ----------
  await scenario("stored links read back", async () => {
    const { ctx, page } = await open(browser, { seed: SEED(VIEW_AS_STUDENT + ` DATA.tenants[0].moduleResources = { arabic: [{ id: "k1", title: "Kept link", url: "https://example.org/k.mp3" }, { id: "k2", title: "Hidden link", url: "https://example.org/h.pdf", hidden: true }] };`) });
    await page.click("#resourcesBtn");
    const t = (await links(page)).map((l) => l.t);
    check("what the owner stored is shown to a student; a hidden link is not", t.join("|") === `${OWNER_TITLE}|Kept link`, t.join("|"));
    check("the stored audio link is labelled Audio", /Audio/.test(await panelText(page)));
    await ctx.close();
  });

  // ---------- fits a phone and a computer, English and Bangla, with real-length names ----------
  for (const lang of [null, "bn"]) for (const width of [320, 390, 1280]) await scenario(`fits ${lang ?? "en"} ${width}`, async () => {
    const { ctx, page } = await open(browser, { lang, width, seed: SEED_LONG });
    const tag = `${lang ?? "en"} ${width}`;
    await page.click("#resourcesBtn");
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const de = document.documentElement, p = document.querySelector("#resourcesPanel").getBoundingClientRect();
      const small = [...document.querySelectorAll("#resourcesBtn, #resourcesPanel .res-icon, #resourcesPanel button[type=submit], #resourcesPanel input, #resourcesPanel select")].filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height < 39.5).map((e) => (e.id || e.className || e.tagName) + ":" + Math.round(e.getBoundingClientRect().height));
      const out = [...document.querySelectorAll("#resourcesPanel *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > de.clientWidth + 0.5 || r.left < -0.5); }).map((e) => e.className || e.tagName);
      return { sw: de.scrollWidth, cw: de.clientWidth, pl: p.left, pr: p.right, small, out, n: document.querySelectorAll("#resourcesPanel .res-item").length };
    });
    check(`${tag}: no sideways scroll, the panel is inside the screen`, m.sw <= m.cw && m.pl >= -0.5 && m.pr <= m.cw + 0.5, JSON.stringify(m));
    check(`${tag}: nothing inside the panel runs off the screen (long names wrap)`, m.out.length === 0, m.out.join(","));
    check(`${tag}: every button and field is at least 40px tall`, m.small.length === 0, m.small.join(","));
    check(`${tag}: all three links are listed`, m.n === 3, String(m.n));
    if (lang === "bn") check(`${tag}: the button and the form are in Bangla`, /[ঀ-৿]/.test(await page.textContent("#resourcesBtn")) && /[ঀ-৿]/.test(await page.textContent("#resSubmit")) && !/Resources|Add link/.test((await page.textContent("#resourcesBtn")) + (await page.textContent("#resSubmit"))));
    await ctx.close();
  });

  // ---------- a failed save is SHOWN, and what was typed stays (I15) ----------
  await scenario("a failed save", async () => {
    const { ctx, page } = await open(browser);
    const r = await page.evaluate(async () => {
      const { mountModuleResources } = await import("/app/js/module-resources-ui.js");
      const box = document.createElement("div"); box.id = "probeBox"; document.body.appendChild(box);
      const ui = mountModuleResources({ container: box, save: async () => { throw new Error("offline test"); } });
      ui.update({ moduleId: "probe", settings: {}, canEdit: true });
      box.querySelector("#resourcesBtn").click();
      box.querySelector("#resTitle").value = "Typed name";
      box.querySelector("#resUrl").value = "https://example.org/typed.pdf";
      box.querySelector("#resForm").requestSubmit();
      await new Promise((res) => setTimeout(res, 300));
      return { err: box.querySelector("#resError")?.textContent ?? null, title: box.querySelector("#resTitle")?.value, url: box.querySelector("#resUrl")?.value };
    });
    check("a failed save is shown, with the reason", /Could not save/.test(r.err ?? "") && /offline test/.test(r.err ?? ""), JSON.stringify(r));
    check("what was typed stays after a failed save", r.title === "Typed name" && r.url === "https://example.org/typed.pdf", JSON.stringify(r));
    await ctx.close();
  });

  // ---------- other module pages are unchanged ----------
  await scenario("other pages", async () => {
    const ctx = await newContext(browser, { banner: false, viewport: { width: 1280, height: 900 } });
    const { page } = await openPage(ctx, "/app/deen-study.html");
    await page.waitForTimeout(600);
    check("Deen Study (another module page) has no Resources button", (await page.locator("#resourcesBtn").count()) === 0);
    await ctx.close();
  });
} finally {
  await browser.close();
}
console.log(`\n==== Arabic page Resources (the Owner, 29 Nov 2026)${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
