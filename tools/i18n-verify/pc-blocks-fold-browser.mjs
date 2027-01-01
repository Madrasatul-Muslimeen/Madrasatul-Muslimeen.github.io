// PCF MSA J199 -- a card folded to its bar (a bottom tab or the top nav pressed) never leaves block 2 blank. Run from the repository root
// with serve.js on :8080:  node tools/i18n-verify/pc-blocks-fold-browser.mjs [--prove]
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";

const SRC = fs.readFileSync("app/quranrevival.html", "utf8");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
let failed = [], passed = 0;
const record = (n, ok, d = "") => { if (ok) { passed++; console.log(`  PASS  ${n}`); } else { failed.push(n); console.log(`  FAIL  ${n} ${JSON.stringify(d)}`); } };

async function run(code = null) {
  for (const [w, h, lang] of code ? [[1366, 768, "en"]] : [[1366, 768, "en"], [1100, 700, "bn"]]) {
    const at = `${lang} ${w}`;
    const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width: w, height: h }, pcBlocks: true });
    if (code) await ctx.route("**/app/quranrevival.html*", (r) => r.fulfill({ status: 200, contentType: "text/html", body: code }));
    const { page } = await openPage(ctx, "/app/quranrevival.html");
    const errors = []; page.on("pageerror", (e) => errors.push(e.message));
    await page.waitForSelector('[data-pcb="surah"]', { timeout: 25000 }); await page.waitForTimeout(900);
    const see = () => page.evaluate(() => {
      const b = document.querySelector('[data-pcb="approaches"]'), seen = (e) => !!e && e.getClientRects().length > 0;
      return { card: seen(document.querySelector("#ayahActionSheetOverlay")), list: seen(b.querySelector(".ways-list")), bars: document.querySelectorAll(".mm-col-bar").length };
    });
    const press = async (sel) => { await page.click(sel); await page.waitForTimeout(1200); };
    await press('[data-pcb="surah"] .rc-row[data-rc-kind="surah"][data-rc-n="112"]');
    await press('[data-pcb="approaches"] [data-ayah-marker]');
    const open = (await see()).card;
    await press("#tabApproachBtn"); let s = await see();
    record(`${at}: the Approach tab over an Ayah Card folds it and block 2 shows the Approaches`, open && !s.card && s.list && s.bars === 1, [open, s]);
    await press(".mm-col-bar [data-mm-open]"); s = await see();
    record(`${at}: and its bar brings the card back into block 2`, s.card && !s.list && s.bars === 0, s);
    await press("#topNav summary >> nth=0"); s = await see();
    record(`${at}: the top bar's menu does the same, never a blank block`, !s.card && s.list && s.bars === 1, s);
    record(`${at}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }
}

if (!process.argv.includes("--prove")) await run();
else {
  const a = '&& !ayahActionSheetOverlayEl.hasAttribute("data-mm-min")';
  if (!SRC.includes(a)) record("prove: anchor", false, a);
  else {
    await run(SRC.replace(a, ""));
    const got = [...failed]; failed = []; passed = 0;
    record("prove: a folded card still counted as in block 2 is caught", got.some((n) => n.includes("shows the Approaches")), got);
  }
}
console.log(`${passed} passed, ${failed.length} failed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
