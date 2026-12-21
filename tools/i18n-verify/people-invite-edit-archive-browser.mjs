// The People page's invite list: Name column, Edit (name, role), Archive/Restore (the Owner, 21 Dec 2026: "People: Archive. Edit: all.").
// Run from the repository root with the server on :8080:  node tools/i18n-verify/people-invite-edit-archive-browser.mjs
import { chromium, newContext, openPage } from "./harness.mjs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch();
for (const width of [1280, 390]) {
  try {
    const ctx = await newContext(browser, { appLang: null, banner: false, viewport: { width, height: 900 } });
    ctx.setDefaultTimeout(5000);
    const { page } = await openPage(ctx, "/app/people.html");
    await page.waitForSelector("#inviteBody tr", { state: "visible", timeout: 12000 });
    const heads = (await page.locator("#inviteBox thead th").allTextContents()).join("|");
    check(`${width}: the invite list has a Name column beside Email`, /^Name\|Email\|/.test(heads), heads);
    const row = page.locator("#inviteBody tr", { hasText: "invited@example.com" });
    await row.locator(".editInvBtn").click();
    await page.fill(".editInvName", "Renamed Person");
    await page.selectOption(".editInvRole", "student");
    await page.click(".saveInvBtn");
    await page.waitForSelector("#inviteBody tr:has-text('Renamed Person')");
    const t2 = await page.locator("#inviteBody tr", { hasText: "invited@example.com" }).innerText();
    check(`${width}: Edit saves the name and role`, t2.includes("Renamed Person") && /Student/i.test(t2), t2);
    await page.locator("#inviteBody tr", { hasText: "invited@example.com" }).locator(".archiveInvBtn").click();
    await page.waitForFunction(() => ![...document.querySelectorAll("#inviteBody tr")].some((r) => r.textContent.includes("invited@example.com")));
    check(`${width}: Archive hides the invite (never deletes it)`, true);
    await page.check("#showArchivedPeople");
    await page.waitForSelector("#inviteBody tr:has-text('invited@example.com')");
    const t3 = await page.locator("#inviteBody tr", { hasText: "invited@example.com" }).innerText();
    check(`${width}: with "Show archived" it is back, marked archived, with Restore`, /Archived/i.test(t3) && /Restore/.test(t3), t3);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(`${width}: no sideways overflow`, over <= 0, String(over));
    await ctx.close();
  } catch (e) { fail++; console.log(`  FAIL  [${width}] stopped: ${String(e?.message ?? e).split("\n")[0].slice(0, 200)}`); }
}
await browser.close();
console.log(`==== People invite edit/archive: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
