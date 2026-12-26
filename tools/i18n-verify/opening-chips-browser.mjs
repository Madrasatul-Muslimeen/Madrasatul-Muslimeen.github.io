// PCF MSA J192 (the Owner, 26 Dec 2026): "All surahs except Tawbah: Aʿūdhu and Bismillah appear as two chips, closed; tapping a
// chip opens it. Al-Fātiḥah: the Bismillah stays open, with no ayah number on it. Numbering: only the number on the Bismillah is
// hidden. The verses after it start from 1 to 7, and saved records don't change. Tawbah: keep just the Aʿūdhu chip."
// His ticks: the circle and the marks under the text are kept, but empty; "Al-Fātiḥah: Bismillah unnumbered" stays a choice.
// Run from the repository root with serve.js on :8080.  Expected values are written by hand.
//
// Mutations (each makes a named check FAIL):
//   --mutate=open      the blocks start open                               -> "closed" checks FAIL
//   --mutate=notoggle  the chip does nothing                               -> "a tap opens" checks FAIL
//   --mutate=forget    a re-render forgets which block was opened          -> "stays open after a re-render" FAILS
//   --mutate=tawbah    At-Tawbah gets a Bismillah chip                     -> "Tawbah: the Aʿūdhu chip alone" FAILS
//   --mutate=digit     the unnumbered Bismillah keeps a digit              -> "no number" checks FAIL
//   --mutate=header    Read on calls it 1:— again                          -> "Read on header" FAILS
//   --mutate=nolight   a closed chip does not light while it is recited     -> "lights while recited" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  open: ["app/quranrevival.html", '${openingOpen.has(`${surahNum}:${id}`) ? "" : " hidden"}', ""],
  notoggle: ["app/quranrevival.html", "const id = chip.dataset.openingToggle, key", "return; const id = chip.dataset.openingToggle, key"],
  forget: ["app/quranrevival.html", "if (open) openingOpen.add(key); else openingOpen.delete(key);", ""],
  tawbah: ["app/js/opening-blocks.js", "return n === 1 || n === 9 ?", "return n === 1 ?"],
  digit: ["app/js/ayah-renderer.js", 'return ayah.ayah === 1 && "displayAyah" in ayah && ayah.displayAyah === null;', "return false;"],
  header: ["app/quranrevival.html", "isUnnumberedBismillah(g.surah, a.ayah) ? ", "false ? "],
  nolight: ["app/quranrevival.html", "?? pick(`[data-opening-toggle=\"${id}\"]`)", ""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function start({ lang, width, countOn = true }) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height: width >= 768 ? 1000 : 844 } });
  await ctx.addInitScript((on) => { try { localStorage.setItem("mm_fatiha_bismillah_unnumbered", on ? "1" : "0"); } catch (e) {} }, countOn);
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    const body = fs.readFileSync(file, "utf8");
    if (!body.includes(a)) throw new Error(`mutation text not found: ${a}`);
    await ctx.route(new RegExp(file.replace(/[.]/g, "\\.") + "(\\?.*)?$"), (r) => r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8", body: body.split(a).join(b) }));
  }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  return { ctx, page };
}
const set = (page, id, v) => page.evaluate(([i, val]) => { const s = document.getElementById(i); s.value = String(val); s.dispatchEvent(new Event("change", { bubbles: true })); }, [id, v]);
const openSurah = async (page, n, ayah = "1") => {
  // once only: a second press of the Read tab leaves the Read view
  if (!(await page.evaluate(() => (document.getElementById("ayahPanels")?.getClientRects().length ?? 0) > 0))) {
    const reachable = await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; });
    if (!reachable) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
    await page.click("#tabReadBtn"); await page.waitForTimeout(500);
  }
  await set(page, "surahSelect", n); await page.waitForTimeout(2500);
  await set(page, "unitTypeSelect", "ayah"); await page.waitForTimeout(500);
  await set(page, "ayahSelect", ayah); await page.waitForTimeout(700);
};
const chips = (page) => page.evaluate(() => [...document.querySelectorAll("[data-opening-toggle]")].filter((e) => e.getClientRects().length).map((e) => ({ id: e.dataset.openingToggle, open: e.getAttribute("aria-expanded") })));
const shown = (page, id) => page.evaluate((i) => [...document.querySelectorAll(`[data-opening-block="${i}"]`)].some((e) => e.getClientRects().length > 0), id);
const tap = (page, id) => page.evaluate((i) => [...document.querySelectorAll(`[data-opening-toggle="${i}"]`)].find((e) => e.getClientRects().length)?.click(), id);
const badge = (page, key) => page.evaluate((k) => { const b = [...document.querySelectorAll(`#ayahPanels [data-ayah-num-badge="${k}"]`)].find((e) => e.getClientRects().length); return b ? { text: b.textContent.trim(), w: b.getBoundingClientRect().width } : null; }, key);
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

for (const lang of ["en", "bn"]) for (const width of [320, 390, 1280]) {
  const tag = `[${lang} ${width}]`;
  const { ctx, page } = await start({ lang, width });
  await openSurah(page, 2);
  const c = await chips(page);
  check(`${tag} Al-Baqarah: two chips, closed`, c.length === 2 && c[0].id === "taawwudh" && c[1].id === "basmalah" && c.every((x) => x.open === "false"), JSON.stringify(c));
  check(`${tag} Al-Baqarah: both blocks closed`, !(await shown(page, "taawwudh")) && !(await shown(page, "basmalah")));
  await tap(page, "basmalah");
  check(`${tag} a tap opens the Bismillah block, and only it`, (await shown(page, "basmalah")) && !(await shown(page, "taawwudh")));
  check(`${tag} the tapped chip says it is open`, (await chips(page)).find((x) => x.id === "basmalah")?.open === "true");
  check(`${tag} opened: no sideways scroll`, await noSideways(page));
  await set(page, "ayahSelect", "2"); await page.waitForTimeout(500);
  await set(page, "ayahSelect", "1"); await page.waitForTimeout(700);
  check(`${tag} the block stays open after a re-render`, await shown(page, "basmalah"));
  await tap(page, "basmalah");
  check(`${tag} a second tap closes it`, !(await shown(page, "basmalah")) && (await chips(page)).every((x) => x.open === "false"));
  if (width === 390) await page.screenshot({ path: `/tmp/claude-0/s/015392984577/scratchpad/opening-chips-baqarah-${lang}.png` });

  await openSurah(page, 9);
  const t = await chips(page);
  check(`${tag} Tawbah: the Aʿūdhu chip alone`, t.length === 1 && t[0].id === "taawwudh", JSON.stringify(t));

  await openSurah(page, 1);
  const f = await chips(page);
  check(`${tag} Al-Fātiḥah: the Aʿūdhu chip alone, closed`, f.length === 1 && f[0].id === "taawwudh" && f[0].open === "false", JSON.stringify(f));
  const one = await badge(page, "1:1");
  check(`${tag} Al-Fātiḥah: the Bismillah is open, its circle has no number`, !!one && one.text === "" && one.w >= 20, JSON.stringify(one));
  check(`${tag} Al-Fātiḥah: its Arabic is on screen`, await page.evaluate(() => [...document.querySelectorAll("#ayahPanels .ayah-arabic")].some((e) => e.getClientRects().length && /بِسْمِ/.test(e.textContent) && !e.closest("[data-opening-block]"))));
  const trBadges = await page.evaluate(() => [...document.querySelectorAll("#ayahPanels .ayah-translation")].map((e) => e.parentElement.querySelector(".ayah-num-badge")?.textContent.trim()).filter((x) => x !== undefined));
  check(`${tag} Al-Fātiḥah: the translation's circle is empty too`, trBadges.every((x) => x === ""), JSON.stringify(trBadges));
  if (width === 390) await page.screenshot({ path: `/tmp/claude-0/s/015392984577/scratchpad/opening-chips-fatiha-${lang}.png` });
  await set(page, "ayahSelect", "2"); await page.waitForTimeout(700);
  const two = await badge(page, "1:2");
  check(`${tag} Al-Fātiḥah: the next verse is numbered ١ and keeps its record key 1:2`, !!two && two.text === "١", JSON.stringify(two));
  await ctx.close();
}

for (const lang of ["en", "bn"]) {
  const { ctx, page } = await start({ lang, width: 390, countOn: false });
  await openSurah(page, 1);
  const one = await badge(page, "1:1");
  check(`[${lang}] count off: the Bismillah is numbered ١`, !!one && one.text === "١", JSON.stringify(one));
  await ctx.close();
}

// Recitation: while a block is CLOSED, its chip is what lights. (A silent clip stands in for archive.org.)
{
  const silent = (() => { const n = 8000, b = Buffer.alloc(44 + n * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40); return b; })();
  const { ctx, page } = await start({ lang: "en", width: 390 });
  await ctx.route("**/archive.org/**", (r) => r.fulfill({ status: 200, contentType: "audio/wav", body: silent, headers: { "access-control-allow-origin": "*" } }));
  await openSurah(page, 2);
  await page.mouse.click(2, 2);
  await page.evaluate(async () => { const m = await import("/app/js/audio-player.js"); window.__lit = []; window.__iv = setInterval(() => { const e = document.querySelector(".opening-now-playing[data-opening-toggle]"); if (e && e.getClientRects().length) window.__lit.push(e.dataset.openingToggle); }, 60); m.unlockAudio(); m.playDrill({ surahNum: 2, fromAyah: 1, toAyah: 2, reciterIds: ["ar"], repeatCount: 1, mode: "each" }).catch(() => {}); });
  await page.waitForTimeout(6000);
  const lit = await page.evaluate(() => { clearInterval(window.__iv); return [...new Set(window.__lit)]; });
  check("a closed chip lights while recited, Aʿūdhu then Bismillah", JSON.stringify(lit) === JSON.stringify(["taawwudh", "basmalah"]), JSON.stringify(lit));
  await ctx.close();
}

// Read on: the header over the unnumbered Bismillah names it, not a number.
for (const lang of ["en", "bn"]) {
  const { ctx, page } = await start({ lang, width: 390 });
  await openSurah(page, 1);
  await set(page, "unitTypeSelect", "surah"); await page.waitForTimeout(500);
  await page.evaluate(() => { const r = document.getElementById("readOnCheck"); if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForTimeout(1800);
  const ref = await page.evaluate(() => [...document.querySelectorAll('[data-meaning-key="1:1"] .meaning-ayah-ref')].map((e) => e.textContent.trim())[0]);
  const word = lang === "en" ? "Bismillah" : "বিসমিল্লাহ";
  check(`[${lang}] Read on header: "… · Bismillah", no 1:— number`, !!ref && ref.includes("· " + word) && !/—|1:1|১:১/.test(ref), String(ref));
  await ctx.close();
}
await browser.close();
console.log(`\n==== J192 opening chips${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
