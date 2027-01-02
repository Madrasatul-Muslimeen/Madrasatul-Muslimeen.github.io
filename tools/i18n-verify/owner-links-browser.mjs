// The Owner-only Home link to the feature discussions file (app/js/owner-links.js): shown to the Platform Owner, to
// nobody else. Run from the repo root with serve.js on :8080. --mutate=gate drops the platformAdmin test: (b) must FAIL.
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
};
const MUTATE = process.argv.includes("--mutate=gate");
const seed = (admin) => `\nDATA.userIndex = [{ _id: UID, tenantIds: [TENANT_ID], defaultTenantId: TENANT_ID, platformAdmin: ${admin} }];\n`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const width of [360, 1280]) {
  for (const admin of [true, false]) {
    for (const path of ["/app/quranrevival.html", "/app/records.html"]) {
      const ctx = await newContext(browser, { banner: false, viewport: { width, height: 860 }, extraSeedJs: seed(admin) });
      if (MUTATE) await ctx.route("**/app/js/owner-links.js*", async (r) => {
        const s = fs.readFileSync("app/js/owner-links.js", "utf8"), a = "if (!(await isPlatformOwner(user.uid))) return;";
        if (!s.includes(a)) throw new Error("mutation anchor missing");
        await r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: s.replace(a, "") });
      });
      const { page, errors } = await openPage(ctx, path);
      await page.waitForTimeout(3500);
      await page.locator(".nav-cat-home > summary").click();
      const r = await page.evaluate(() => {
        const a = document.querySelector("#navOwnerLinks a");
        return { count: document.querySelectorAll("#navOwnerLinks").length, visible: !!a && a.getBoundingClientRect().height > 0,
          href: a?.href, rel: a?.rel, wide: document.documentElement.scrollWidth - innerWidth };
      });
      const tag = `${width} ${path}`;
      if (admin) check(`(a) ${tag}: the Owner sees one link, opening in a new tab`, r.count === 1 && r.visible && r.href.includes("BJUwQ8hfgnu4FJFo7stqY1") && r.rel.includes("noopener") && r.wide <= 0, JSON.stringify(r));
      else check(`(b) ${tag}: anyone else sees no link`, r.count === 0, JSON.stringify(r));
      check(`${tag} ${admin ? "owner" : "other"}: no page error`, errors.length === 0, errors);
      await ctx.close();
    }
  }
}
await browser.close();
console.log(`owner-links-browser: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
