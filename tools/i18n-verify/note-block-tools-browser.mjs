// The Owner, 1 Jan 2027: the Note in a PC block (tools in the block's title bar, formatting as menus, one meta line), and
// 📎 Attach takes a range or a whole sūrah. Run from the repository root with serve.js on :8080.
//   node tools/i18n-verify/note-block-tools-browser.mjs
import { chromium, newContext, openPage } from "./harness.mjs";

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
let failed = 0, passed = 0;
const check = (n, ok, d = "") => { if (ok) { passed++; console.log(`  PASS  ${n}`); } else { failed++; console.log(`  FAIL  ${n} ${JSON.stringify(d)}`); } };
const HIDE = { content: "#qr-write-failure-banner{display:none!important}" }; // the stub refuses the Note's filing; the banner covers the editor

async function run(w, h, lang) {
  const at = `${lang} ${w}`;
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width: w, height: h }, pcBlocks: true });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForSelector('[data-pcb="surah"]', { timeout: 25000 }); await page.waitForTimeout(700);
  await page.evaluate(() => document.getElementById("tabNoteBtn").click());
  await page.waitForSelector("#noteOpener:not([hidden])");
  const f = page.frameLocator("#noteOpener iframe");
  await f.locator("[data-edit-body]").waitFor({ timeout: 20000 }); await page.waitForTimeout(1500);
  const fr = page.frames().find((x) => /new=1/.test(x.url()));
  await page.addStyleTag(HIDE); await fr.addStyleTag(HIDE);
  const tool = (k) => page.locator(`[data-pcb="wheel"] .pcb-bar [data-no-tool="${k}"]`);
  const active = () => page.evaluate(() => document.activeElement?.dataset?.noTool ?? "");

  check(`${at}: Folders, Attach, Search, Done and ⋯ are in block 3's title bar`, (await page.locator('[data-pcb="wheel"] .pcb-bar .no-tool:visible').count()) === 5);
  check(`${at}: the Note's own row of tools (and its second Back) is gone`, (await f.locator("[data-nn-tool]:visible, [data-pane-menu-btn]:visible, [data-pane-back]:visible").count()) === 0);
  const m = await fr.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { tb: r("[data-edit-toolbar]"), title: r("[data-edit-title]"), meta: r("[data-pane-meta]"), ver: r("[data-win-ver]"), body: r("[data-edit-body]"), vh: innerHeight }; });
  check(`${at}: formatting is one row above the title; Created and Version share one line`, m.tb.height <= 60 && m.tb.bottom <= m.title.top + 1 && m.meta.top < m.ver.bottom && m.ver.top < m.meta.bottom, m);
  check(`${at}: the writing area reaches the bottom of the block`, m.vh - m.body.bottom <= 40, [m.vh, m.body.bottom]);

  const insert = f.locator('[data-tb-tab="3"]');
  await insert.click();
  check(`${at}: a group's tools drop under its button`, (await f.locator(".tb-pop").isVisible()) && (await insert.getAttribute("aria-expanded")) === "true");
  await insert.press("Escape");
  check(`${at}: Escape closes the group and keeps editing, focus on its button`, (await f.locator(".tb-pop").isHidden()) && (await fr.evaluate(() => document.activeElement?.dataset?.tbTab)) === "3" && (await f.locator("[data-edit-body]").count()) === 1);
  await f.locator('[data-tb-tab="0"]').click(); await f.locator('[data-cmd="bold"]').click();
  check(`${at}: using a tool closes the group`, await f.locator(".tb-pop").isHidden());

  await tool("more").press("Enter"); await page.waitForTimeout(400);
  check(`${at}: ⋯ opens the Note's menu, by keyboard, focus inside it`, (await f.locator("[data-pane-menu]").isVisible()) && (await tool("more").getAttribute("aria-expanded")) === "true" && (await fr.evaluate(() => !!document.activeElement?.closest("[data-pane-menu]"))));
  await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  check(`${at}: Escape closes the menu, focus back on ⋯, the Note stays`, (await f.locator("[data-pane-menu]").isHidden()) && (await active()) === "more" && (await tool("more").getAttribute("aria-expanded")) === "false" && (await page.locator("#noteOpener").isVisible()), await active());

  const attach = async (v, presses = 1) => {
    await tool("attach").click(); await page.fill("#noteOpener [data-no-attach-input]", v);
    for (let i = 0; i < presses; i++) { await page.click("#noteOpener [data-no-attach-go]"); await page.waitForTimeout(800); }
    const open = await page.locator("#noteOpener [data-no-attach]").isVisible();
    const said = open ? await page.locator("#noteOpener [data-no-attach-err]").textContent() : "";
    if (open) await page.click("#noteOpener [data-no-attach-cancel]");
    return { open, said, n: await f.locator("[data-edit-body] .mm-ref").count() };
  };
  let r = await attach("2:1-5");
  check(`${at}: a range adds one block per āyah`, !r.open && r.n === 5, r);
  r = await attach("1");
  check(`${at}: a whole sūrah by its number`, !r.open && r.n === 12, r);
  r = await attach("3:1-20");
  check(`${at}: a long one is said first, nothing added`, r.open && r.said.length > 10 && r.n === 12, r);
  r = await attach("3:1-20", 2);
  check(`${at}: the second press adds it`, !r.open && r.n === 32, r);
  r = await attach("2");
  check(`${at}: one too long for a Note is refused`, r.open && r.said.length > 10 && r.n === 32, r);
  r = await attach("2:9-3");
  check(`${at}: a range written backwards is refused`, r.open && r.n === 32, r);
  check(`${at}: the focus comes back to 📎`, (await active()) === "attach", await active());

  await tool("edit").click(); await page.waitForTimeout(900);
  const done = (await f.locator("[data-edit-body]").count()) === 0;
  await tool("edit").click(); await page.waitForTimeout(900);
  check(`${at}: ✓ Done then ✏️ Edit from the title bar`, done && (await f.locator("[data-edit-body]").count()) === 1);
  await f.locator("[data-edit-body] > p:last-child").click(); await page.keyboard.type("Typed words");
  await fr.evaluate(() => { window.__mark = 1; });
  await page.locator('[data-pcb="wheel"] [data-pcb-do="full"]').click(); await page.waitForTimeout(500);
  check(`${at}: full screen keeps the typing (the Note is not reloaded)`, (await f.locator("[data-edit-body]").innerText()).includes("Typed words") && (await fr.evaluate(() => window.__mark)) === 1);
  await page.locator('[data-pcb="wheel"] [data-pcb-do="full"]').click();
  await page.locator('[data-pcb="wheel"] [data-pcb-do="back"]').click(); await page.waitForTimeout(1500);
  check(`${at}: ← closes the Note and its buttons leave the bar`, (await page.locator("#noteOpener").isHidden()) && (await page.locator(".no-tool:visible").count()) === 0);
  await ctx.close();
}

// "Move the ONE AYAH view title to the middle of the Bar": in block 2's title bar, between "Read" and the buttons.
async function title(w, h, lang) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width: w, height: h }, pcBlocks: true });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForSelector('[data-pcb="surah"]', { timeout: 25000 }); await page.waitForTimeout(700);
  await page.click('[data-pcb="surah"] .rc-row[data-rc-kind="surah"]'); await page.waitForTimeout(1500);
  for (let i = 0; i < 3 && !(await page.evaluate(() => document.body.classList.contains("one-ayah-plain"))); i++) { await page.evaluate(() => document.getElementById("readMushafBtn").click()); await page.waitForTimeout(900); }
  const see = () => page.evaluate(() => {
    const bar = document.querySelector('[data-pcb="approaches"] .pcb-bar'), c = bar.querySelector(".pcb-centre"), r = bar.getBoundingClientRect(), q = c.getBoundingClientRect();
    return { text: c.textContent, h: r.height, off: Math.abs((q.left + q.right) / 2 - (r.left + r.right) / 2), clear: q.right <= bar.querySelector('[data-pcb-do="pop"]').getBoundingClientRect().left + 0.5 && q.left >= bar.querySelector(".pcb-title").getBoundingClientRect().right - 0.5, inPage: [...document.querySelectorAll(".oav-label")].some((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden") };
  });
  const s = await see(), want = await page.evaluate(() => document.getElementById("oneAyahLabel").textContent);
  check(`${lang} ${w}: "ONE AYAH View" stands in the middle of block 2's title bar, clear of the buttons, not in the page`, s.text === want && !!want && s.off <= 24 && s.clear && s.h <= 46 && !s.inPage, s);
  await page.click('[data-pcb="approaches"] [data-pcb-do="back"]'); await page.waitForTimeout(700);
  check(`${lang} ${w}: another view of block 2 shows no such title`, (await see()).text === "");
  await ctx.close();
}

for (const [w, h, lang] of [[1366, 768, "en"], [1100, 700, "bn"]]) { await run(w, h, lang); await title(w, h, lang); }
await browser.close();
console.log(`note-block-tools-browser: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
