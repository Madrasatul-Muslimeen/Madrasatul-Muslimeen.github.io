// J200 (the Owner, 2 Jan 2027): a page whose top menu has the Quick button shows no floating 🧰 (quick-task-browser
// covers that). The 🧰 is still drawn on pages without that menu, so the suites that measure WHERE it sits run the
// Qur'an page with the button taken out of the menu.
import fs from "node:fs";
export async function noQuickButton(ctx) {
  const src = fs.readFileSync(new URL("../../app/js/nav.js", import.meta.url), "utf8");
  const from = 'cats.push(`<button type="button" class="nav-quick"';
  if (!src.includes(from)) throw new Error("no-quick-button: nav.js no longer draws the Quick button this way");
  await ctx.route("**/js/nav.js", (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: src.replace(from, 'void (`<button type="button" class="nav-quick"') }));
}
