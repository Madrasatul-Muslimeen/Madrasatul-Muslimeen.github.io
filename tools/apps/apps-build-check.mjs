// PCA J110 step 1: proves the one-source build is safe for MSA and does what
// each settings file says for any other app. Run from the repository root:
//   node tools/apps/apps-build-check.mjs
// No browser, no network. Every negative check has its positive control, and
// the mutations at the end show each guard can fail.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { buildApp, readSettings } from "./build-app.mjs";

const SRC = process.cwd();
if (!fs.existsSync(path.join(SRC, "app/apps/msa.json"))) {
  console.error("run from the repository root (app/apps/msa.json not found here)");
  process.exit(2);
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "apps-build-"));
const ONLY = ["app", "index.html", "404.html", ".nojekyll", "tools/hadith-data-pull/output/asma-cited-hadith.json"]; // the data folders are copied as they are; no rule reads them (checked below)
let pass = 0, fail = 0;
function check(name, fn) {
  let ok;
  try {
    const r = fn();
    if (r && typeof r.then === "function") throw new Error("check bodies must be synchronous");
    ok = r !== false;
    if (!ok) console.log(`  FAIL ${name}`);
  } catch (e) {
    ok = false;
    console.log(`  FAIL ${name}: ${e.message.split("\n").join("\n       ")}`);
  }
  if (ok) { pass++; console.log(`  PASS ${name}`); } else fail++;
}
const throws = (fn, re) => {
  try { fn(); } catch (e) { if (re && !re.test(e.message)) throw new Error(`threw, but not as expected: ${e.message}`); return true; }
  throw new Error("did not throw");
};
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
function listFiles(root, rels) {
  const out = [];
  const walk = (rel) => {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) return;
    const st = fs.statSync(abs);
    if (st.isDirectory()) { for (const n of fs.readdirSync(abs).sort()) walk(path.posix.join(rel, n)); }
    else out.push(rel);
  };
  rels.forEach(walk);
  return out.sort();
}
// Byte-for-byte comparison of two trees over the given roots; returns the differences.
function compareTrees(a, b, roots, skip = () => false) {
  const fa = listFiles(a, roots).filter((f) => !skip(f)), fb = listFiles(b, roots).filter((f) => !skip(f));
  const diffs = [];
  const sb = new Set(fb);
  for (const f of fa) {
    if (!sb.has(f)) diffs.push(`missing ${f}`);
    else if (sha(path.join(a, f)) !== sha(path.join(b, f))) diffs.push(`differs ${f}`);
  }
  const sa = new Set(fa);
  for (const f of fb) if (!sa.has(f)) diffs.push(`extra ${f}`);
  return diffs;
}
const inSettings = (f) => f.startsWith("app/apps/");
const read = (root, f) => fs.readFileSync(path.join(root, f), "utf8");
function parsesAsModule(file) {
  const tmp = path.join(TMP, "parse-" + path.basename(file) + ".mjs");
  fs.copyFileSync(file, tmp);
  execFileSync(process.execPath, ["--check", tmp], { stdio: "pipe" });
  return true;
}

console.log("1. MSA built from its own settings is today's MSA, byte for byte");
const msaOut = path.join(TMP, "msa");
const msa = buildApp({ id: "msa", out: msaOut, only: ONLY });
check("the msa build writes no file through a rule", () => msa.written === 0 && msa.changedFiles.length === 0 && msa.addedFiles.length === 0);
check("positive control: the comparison sees app/ and index.html (over 200 files)", () => listFiles(SRC, ONLY).filter((f) => !inSettings(f)).length > 200);
check("every file of app/ and index.html is identical in the msa build (app/apps/ excepted)", () => {
  const d = compareTrees(SRC, msaOut, ONLY, inSettings);
  if (d.length) throw new Error(d.slice(0, 10).join("; "));
  return true;
});
check("the settings folder app/apps/ is never copied into an app", () => !fs.existsSync(path.join(msaOut, "app/apps")));
check("positive control: one changed byte in the build is seen", () => {
  const f = path.join(msaOut, "app/js/nav.js");
  const keep = fs.readFileSync(f);
  fs.writeFileSync(f, Buffer.concat([keep, Buffer.from(" ")]));
  const d = compareTrees(SRC, msaOut, ONLY, inSettings);
  fs.writeFileSync(f, keep);
  return d.length === 1 && d[0] === "differs app/js/nav.js";
});
check("msa.json's site lists the data folders the app reads at its root", () => {
  const s = readSettings(SRC, "msa");
  return ["index.html", "app", "mushaf", "tools/quran-data-pull/output", "tools/hadith-data-pull/output"].every((p) => s.site.includes(p));
});
check("no rule reaches the data folders (so copying them as they are is exact)", () => {
  const src = fs.readFileSync(path.join(SRC, "tools/apps/build-app.mjs"), "utf8");
  return /const ruleFiles = listSite\(src, \["index\.html", "app"\]\);/.test(src);
});

console.log("2. The QR draft: every setting lands, nothing of MSA's is left");
const qrOut = path.join(TMP, "qr");
// QR's build strips the comments out of its scripts (apps/qr/strip-site.mjs, audit part 50 part 2), proven there to change nothing else.
// The byte-for-byte checks below are about the RULES, the edits and QR's own files, so they read qrPre: the built app with every
// stripped text as it was before the strip (QR_STRIP_BEFORE keeps them).
process.env.QR_STRIP_BEFORE = path.join(TMP, "qr-before");
const qr = buildApp({ id: "qr", out: qrOut, only: ONLY });
delete process.env.QR_STRIP_BEFORE;
const qrPre = path.join(TMP, "qr-pre");
fs.cpSync(qrOut, qrPre, { recursive: true });
if (fs.existsSync(path.join(TMP, "qr-before"))) fs.cpSync(path.join(TMP, "qr-before"), qrPre, { recursive: true });
const qs = readSettings(SRC, "qr");
check("every page title reads 'QuranRevival — …', none 'MSA — …' (and only QR's pages are in the app)", () => {
  const pages = listFiles(qrOut, ["app"]).filter((f) => f.endsWith(".html"));
  const expected = qs.pages.map((p) => `app/${p}`).sort();
  if (JSON.stringify(pages) !== JSON.stringify(expected)) throw new Error(`pages: ${pages.join(", ")}`);
  const fromSrc = expected.filter((f) => fs.existsSync(path.join(SRC, f)) && read(SRC, f).includes("<title>MMSA — "));
  return pages.every((f) => !read(qrOut, f).includes("<title>MMSA — ")) && fromSrc.length >= 2 && fromSrc.every((f) => read(qrOut, f).includes("<title>QuranRevival — ")) &&
    listFiles(SRC, ["app"]).filter((f) => f.endsWith(".html") && read(SRC, f).includes("<title>MMSA — ")).length >= 25;
});
check("Bangla titles: every 'MMSA — ' key has its 'QuranRevival — ' key", () => {
  const a = read(SRC, "app/js/i18n/bn.js"), b = read(qrOut, "app/js/i18n/bn.js");
  const n = (t, p) => t.split(`"${p} — `).length - 1;
  return n(a, "MMSA") >= 50 && n(b, "MMSA") === 0 && n(b, "QuranRevival") === n(a, "MMSA") + n(a, "QuranRevival");
});
check("the front page's name, heading and short name are QR's", () => {
  const t = read(qrOut, "app/quranrevival.html");
  return t.includes("<title>QuranRevival</title>") && t.includes('<span class="app-name-full">QuranRevival</span>') &&
    t.includes('.app-name-short::before { content: "QuranRevival"; }') && !t.includes('<span class="app-name-full">Madrasatul Muslimeen\'s Study App (MMSA)</span>');
});
check("the offline caches are qr-…, no mm- cache is named, and the clean-up deletes only qr-… caches", () => {
  const t = read(qrOut, "app/sw.js");
  const deletes = [...t.matchAll(/key\.startsWith\("([a-z-]+)"\) && key !== [A-Z_]+\) await caches\.delete/g)].map((m) => m[1]);
  return t.includes("const APP_CACHE = `qr-app-${APP_VERSION}`;") && t.includes('"qr-qf-fonts-v1"') && t.includes('"qr-ext-v1"') &&
    t.includes('"qr-mushaf-v1"') && !/["`]mm-(app|qf-fonts|ext|mushaf)-/.test(t) && deletes.length >= 3 && deletes.every((d) => d.startsWith("qr-"));
});
check("the built scripts still parse (sw.js, bn.js, hidden-modules.js, bookmark-nav.js)", () =>
  ["app/sw.js", "app/js/i18n/bn.js", "app/js/hidden-modules.js", "app/js/bookmark-nav.js"].every((f) => parsesAsModule(path.join(qrOut, f))));
check("the theme colour reaches every page head once", () => {
  const pages = listFiles(qrOut, ["app", "index.html"]).filter((f) => f.endsWith(".html"));
  return pages.length >= 7 && pages.every((f) => {
    const t = read(qrOut, f), m = t.match(/<meta name="theme-color" content="#0f4c4c">/g) || [];
    return m.length === 1 && t.indexOf(m[0]) < t.indexOf("</head>");
  });
});
// PCF MSA J120 O1: MSA's install line (manifest link, home-screen icon, theme colour) and its manifest are MSA's own.
check("QR's pages carry none of MSA's install line, and MSA's manifest is not in QR (positive control: MSA's pages carry it)", () => {
  const ms = readSettings(SRC, "msa");
  const srcPages = listFiles(SRC, ["app"]).filter((f) => f.endsWith(".html") && read(SRC, f).includes(ms.installHead));
  const pages = listFiles(qrOut, ["app", "index.html"]).filter((f) => f.endsWith(".html"));
  return srcPages.length === ms.manifest.pages.length && srcPages.length >= 30 && pages.length >= 7 &&
    pages.every((f) => !read(qrOut, f).includes(ms.installHead) && !read(qrOut, f).includes('href="./manifest.webmanifest"')) &&
    !fs.existsSync(path.join(qrOut, "app", ms.manifest.file)) && fs.existsSync(path.join(SRC, "app", ms.manifest.file));
});
// PCA J117: Hadith, Dua and Health install as their own apps (msa.json "ownInstalls"); their manifests and lines are MMSA's own.
check("QR carries none of Hadith/Dua/Health's own install manifests or lines (positive control: the source has all three)", () => {
  const own = readSettings(SRC, "msa").ownInstalls?.pages || [];
  const all = listFiles(qrOut, ["app", "index.html"]).filter((f) => /\.(html|webmanifest)$/.test(f));
  return own.length === 3 && own.every((o) => fs.existsSync(path.join(SRC, "app", o.file)) && read(SRC, `app/${o.page}`).includes(o.head)) &&
    own.every((o) => !fs.existsSync(path.join(qrOut, "app", o.file)) && all.every((f) => !read(qrOut, f).includes(o.head)));
});
check("QR's Get-ready script names QR's caches (qr-app, qr-quran, qr-hadith, qr-ext), none of MSA's", () => {
  const t = read(qrOut, "app/js/offline-ready.js");
  return t.includes("`qr-app-${APP_VERSION}`") && t.includes('"qr-quran-v1"') && t.includes('"qr-hadith-v1"') && t.includes('"qr-ext-v1"') && !/["`]mm-[a-z-]+-/.test(t);
});
check("files no rule touches are copied exactly (only the expected files differ)", () => {
  const d = compareTrees(SRC, qrPre, ONLY, inSettings).filter((x) => x.startsWith("differs "));
  const changed = new Set([...qr.changedFiles, ...qr.overlaid.replaced]);
  const unexpected = d.filter((x) => !changed.has(x.slice(8)));
  if (unexpected.length) throw new Error(unexpected.join("; "));
  const same = [...changed].filter((f) => !d.includes("differs " + f));
  if (same.length) throw new Error("changed but identical to the source: " + same.join(", "));
  return d.length === changed.size;
});
// 38 -> 34 (25 Oct 2026, the Owner: "Range is missing here"): QR's four Range-bookmark edits (#4a-#4d, QR J03) moved
// into app/quranrevival.html itself, so MSA offers Range too and QR no longer needs to edit it in.
// 35 -> 36 (15 Nov 2026, v15.02, J120): app/js/sw-register.js#1 keeps MSA's front-door worker registration out of QR's build.
// 36 -> 37 (13 Dec 2026, the Owner: LDOG off QR): app/ldog-study.html#redirect sends any visit to QR's front page.
// 37 -> 38 (13 Dec 2026, the Owner: only Writing works in QR): app/js/hidden-modules.js#open-approaches.
// 38 -> 39 (13 Dec 2026, the Owner: Explore blocked in QR for now): app/js/hidden-modules.js#explore-locked.
// 39 -> 40 (14 Dec 2026, the Owner: QR's ONE Ayah view): app/js/hidden-modules.js#one-ayah-view.
// 40 -> 39 (14 Dec 2026, the Owner: "Any changes in MSA-QR related to USER must update the QR and vice versa"): the ONE Ayah view is on in MSA too, so that edit went.
check("every one of QR's edits is in the built file (and there are 39)", () => {
  const edits = JSON.parse(read(SRC, qs.edits));
  const missing = edits.filter((e) => !read(qrPre, e.file).includes(e.to));
  if (missing.length) throw new Error(missing.map((e) => e.id).join(", "));
  return edits.length === 39;
});
// The Owner, 13 Dec 2026 ("take LDOG module to take off/ hide/ unaccessible for users"): QR shows no LDOG card or menu link,
// hides it from Continue, and its page sends any visit back to the front page. MSA keeps LDOG (msa.json hides only the four).
check("QR has no way into LDOG: no front-page card, hidden from the menu and Continue, its page sends visits to the front page", () => {
  const front = read(qrPre, "app/index.html"), root = read(qrPre, "index.html"), hid = read(qrPre, "app/js/hidden-modules.js"), page = read(qrPre, "app/ldog-study.html");
  return !front.includes("ldog-study.html") && !root.includes("ldog-study.html") && /HIDDEN_FROM_QR = \[[^\]]*"ldog"/.test(hid)
    && page.indexOf('<script>location.replace("index.html");</script>') > -1 && page.indexOf('<script>location.replace("index.html");</script>') < page.indexOf("<script", page.indexOf("<head>") + 7) + 1
    && !JSON.parse(read(SRC, "app/apps/msa.json")).hiddenModules.includes("ldog");
});
// The Owner, 13 Dec 2026 ("hide/ block all approaches except 'Writing' to function"): QR's list of working Approaches is the
// Arabic Writing one alone; MSA's is null (nothing locked), and the page reads the list and gates every way into an Approach.
check("QR opens only the Writing Approach; MSA locks none, and quranrevival.html gates the ways in", () => {
  const msaHid = read(SRC, "app/js/hidden-modules.js"), qrHid = read(qrPre, "app/js/hidden-modules.js"), page = read(qrPre, "app/quranrevival.html");
  if (!msaHid.includes("export const OPEN_APPROACHES = null;")) throw new Error("MSA's hidden-modules.js does not leave every Approach open");
  if (!qrHid.includes('export const OPEN_APPROACHES = ["approach_05"];')) throw new Error("QR's hidden-modules.js does not open only approach_05");
  const gates = ["function openApproachCard(approachId, backLabel, back, opts = {}) {\n      if (isApproachLocked(approachId))", "const id = currentTrackableId && !isApproachLocked(currentTrackableId) ? currentTrackableId : firstOpenApproachId();", "function changeCurrentTrackable(id) {\n      if (isApproachLocked(id))", "if (isApproachLocked(approachId)) { showApproachLockedCard(); return; } // QR: locked Approaches open the coming-soon card\n      if (unit === \"ayah\"", 'import { OPEN_APPROACHES, EXPLORE_LOCKED, ONE_AYAH_VIEW } from "./js/hidden-modules.js";', "currentTrackableId = firstOpenApproachId();"];
  const missing = gates.filter((g) => !page.includes(g));
  if (missing.length) throw new Error(`missing: ${missing.map((g) => g.slice(0, 60)).join(" | ")}`);
  return true;
});
// The Owner, 13 Dec 2026 ("block everything on 'Explore' for all users in QR for now"): QR locks Explore; MSA does not.
check("QR locks Explore (MSA does not), and quranrevival.html stops Explore from opening until every Word Card level is at 50%", () => {
  const msaHid = read(SRC, "app/js/hidden-modules.js"), qrHid = read(qrPre, "app/js/hidden-modules.js"), page = read(qrPre, "app/quranrevival.html");
  if (!msaHid.includes("export const EXPLORE_LOCKED = false;")) throw new Error("MSA's hidden-modules.js locks Explore");
  if (!qrHid.includes("export const EXPLORE_LOCKED = true;")) throw new Error("QR's hidden-modules.js does not lock Explore");
  const gates = ['function setStageView(view) {\n      if (view === "explore" && EXPLORE_LOCKED && !wordLevelsHalfway) {', "async function openExplore() {\n      if (EXPLORE_LOCKED && !wordLevelsHalfway) return;", "every((r) => Number(r.total?.total) > 0 && Number(r.total.known ?? 0) / Number(r.total.total) >= 0.5)"];
  const missing = gates.filter((g) => !page.includes(g));
  if (missing.length) throw new Error(`missing: ${missing.map((g) => g.slice(0, 60)).join(" | ")}`);
  return true;
});
// The Owner, 14 Dec 2026 ("enable this view as an 'ONE Ayah' view"; then "Any changes in MSA-QR related to USER must update the QR and vice versa"): both apps have the ONE Ayah view.
check("MSA and QR both turn on the ONE Ayah view, and quranrevival.html locks it, shows ⓘ and opens 🔍 as a search field", () => {
  const msaHid = read(SRC, "app/js/hidden-modules.js"), qrHid = read(qrPre, "app/js/hidden-modules.js"), page = read(qrPre, "app/quranrevival.html");
  if (!msaHid.includes("export const ONE_AYAH_VIEW = true;")) throw new Error("MSA's hidden-modules.js does not turn the ONE Ayah view on");
  if (!qrHid.includes("export const ONE_AYAH_VIEW = true;")) throw new Error("QR's hidden-modules.js does not turn the ONE Ayah view on");
  const gates = ['id="readInfoBtn"', "if (oneAyahLocked()) return false;", "if (oneAyahLocked()) return null;", "i.hidden = !(ONE_AYAH_VIEW && view === \"plain\")", "(ONE_AYAH_VIEW ? openReadSearchDialog() : openHeadSearch())", "This is 'ONE AYAH' View for enabling you to study and contemplate on ONE AYAH. Click 'READ ON' to scroll to the next Ayah."];
  const missing = gates.filter((g) => !page.includes(g));
  if (missing.length) throw new Error(`missing: ${missing.map((g) => g.slice(0, 60)).join(" | ")}`);
  return true;
});
check("every one of QR's own files is in the built app byte for byte (the Asma app, the front page, the fonts)", () => {
  const own = listFiles(path.join(SRC, qs.overlay), ["app", "index.html", "404.html", ".nojekyll"]);
  return own.length > 40 && own.includes("app/asma.html") && own.includes("app/asma.webmanifest") &&
    own.filter((f) => !(qr.after?.written || []).includes(f)).every((f) => sha(path.join(SRC, qs.overlay, f)) === sha(path.join(qrPre, f)));
});
check("QR's worker carries MSA's one version number and the built app's shell", () => {
  const v = read(SRC, "app/js/version.js").match(/APP_VERSION = "([\d.]+)"/)[1];
  const sw = read(qrOut, "app/sw.js");
  const shell = JSON.parse(sw.match(/const SHELL = (\[[\s\S]*?\]);/)[1]);
  return sw.includes(`const APP_VERSION = ${JSON.stringify(v)};`) && read(qrOut, "app/js/qr-version.js").includes(`APP_VERSION = ${JSON.stringify(v)}`) &&
    shell.length > 100 && shell.includes("quranrevival.html") && shell.every((f) => fs.existsSync(path.join(qrOut, "app", f)));
});
check("QR's worker is QR's own (the upgrade path for today's phones), with no import (it must run as a classic worker too)", () => {
  const sw = read(qrOut, "app/sw.js");
  return /QR: version \$\{APP_VERSION\} is already running/.test(sw) && !/^\s*import\s/m.test(sw) && sw.includes("qr-quran-v1") && parsesAsModule(path.join(qrOut, "app/sw.js"));
});
// Step 5 (the Owner's "A, switch", J110 n110c, 18 Oct 2026): QR is live, and the Firebase domain item is settled.
check("QR's settings say it is live, with the worker note kept and the settled Firebase item gone", () => qs.status === "live" && qs.later.some((l) => /qr-app-<version>/.test(l)) && !qs.later.some((l) => /authorised domains/.test(l)));

console.log("3. A manifest and an icon, from a settings fixture");
const fixture = { ...qs, id: "fixture", pages: null, manifest: { file: "fixture.webmanifest", pages: ["asma-study.html"], data: { name: "Fixture", icons: [{ src: "img/wheel-hub-calligraphy.webp", sizes: "512x512", type: "image/webp" }] } }, icon: "img/wheel-hub-calligraphy.webp" };
const fxOut = path.join(TMP, "fixture");
const fx = buildApp({ settings: fixture, out: fxOut, only: ONLY });
check("the manifest is written with the app's colours", () => {
  const m = JSON.parse(read(fxOut, "app/fixture.webmanifest"));
  return fx.addedFiles.includes("app/fixture.webmanifest") && m.theme_color === "#0f4c4c" && m.background_color === "#0d2225" && m.name === "Fixture";
});
check("the page named gets the manifest link, others do not", () =>
  read(fxOut, "app/asma-study.html").includes('<link rel="manifest" href="./fixture.webmanifest">') && !read(fxOut, "app/notes.html").includes('rel="manifest"'));
check("a page in a sub-folder links the manifest relative to itself", () => {
  const out = path.join(TMP, "fixture-sub");
  buildApp({ settings: { ...fixture, manifest: { ...fixture.manifest, pages: ["health/health-atlas.html"] } }, out, only: ONLY });
  return read(out, "app/health/health-atlas.html").includes('<link rel="manifest" href="../fixture.webmanifest">');
});
check("the icon link is relative from a page in a sub-folder", () =>
  read(fxOut, "app/health/health-atlas.html").includes('<link rel="icon" href="../img/wheel-hub-calligraphy.webp">') && read(fxOut, "app/notes.html").includes('<link rel="icon" href="img/wheel-hub-calligraphy.webp">'));
check("a manifest icon that does not exist stops the build", () => throws(() =>
  buildApp({ settings: { ...fixture, manifest: { ...fixture.manifest, data: { icons: [{ src: "img/none.png" }] } } }, out: path.join(TMP, "fx2"), only: ONLY }), /manifest icon app\/img\/none\.png does not exist/));

console.log("4. Mutations: each guard can fail");
// A copy of the source's app/ and index.html, to change without touching the real one.
const mutSrc = path.join(TMP, "src");
for (const p of ["app", "index.html", "tools/apps", "apps"]) fs.cpSync(path.join(SRC, p), path.join(mutSrc, p), { recursive: true });
const mutate = (rel, from, to, fn) => {
  const f = path.join(mutSrc, rel), keep = fs.readFileSync(f, "utf8");
  if (!keep.includes(from)) throw new Error(`mutation anchor not found in ${rel}: ${from}`);
  fs.writeFileSync(f, keep.replace(from, to));
  try { return fn(); } finally { fs.writeFileSync(f, keep); }
};
const buildMut = (id) => buildApp({ id, src: mutSrc, out: path.join(TMP, "mut-" + id), only: ONLY });
check("control: the copied source builds msa and qr", () => buildMut("msa") && buildMut("qr"));
check("msa.json naming a title prefix the source does not hold stops even the msa build", () =>
  mutate("app/apps/msa.json", '"titlePrefix": "MMSA"', '"titlePrefix": "MMSAx"', () => throws(() => buildMut("msa"), /page titles: found 0/)));
check("a cache name renamed in sw.js stops the qr build", () =>
  mutate("app/sw.js", 'const MUSHAF_CACHE_NAME = "mm-mushaf-v1";', 'const MUSHAF_CACHE_NAME = "mmx-mushaf-v1";', () => throws(() => buildMut("qr"), /offline cache "mushaf"/)));
check("a new place writing MSA's full name, no rule covering it, stops the qr build", () =>
  mutate("app/notes.html", "</body>", "<p>Madrasatul Muslimeen's Study App (MMSA)</p></body>", () => throws(() => buildMut("qr"), /notes\.html still says "Madrasatul Muslimeen's Study App \(MMSA\)"/)));
check("...but the same words in a comment do not", () =>
  mutate("app/notes.html", "</body>", "<!-- Madrasatul Muslimeen's Study App (MMSA) --></body>", () => !!buildMut("qr")));
check("a new hard-coded MSA cache name elsewhere in app/ stops the qr build", () =>
  mutate("app/js/nav.js", "export const LEGACY_APP_URL", 'const X = "mm-app-x";\nexport const LEGACY_APP_URL', () => throws(() => buildMut("qr"), /nav\.js still says "mm-app-"/)));
check("a reader page that lost MSA's install line stops even the msa build (PCF MSA J120 O1)", () => {
  const line = readSettings(SRC, "msa").installHead + "\n";
  return mutate("app/notes.html", line, "", () => throws(() => buildMut("msa"), /MSA's install line .*found \d+ of .*expected \d+/));
});
check("the Qur'an cache renamed in sw.js stops the qr build (PCF MSA J120 O2)", () =>
  mutate("app/sw.js", 'const QURAN_CACHE_NAME = "mm-quran-v1";', 'const QURAN_CACHE_NAME = "mmx-quran-v1";', () => throws(() => buildMut("qr"), /offline cache "quran"/)));
check("the recitation cache renamed in sw.js, or named by the page module, stops the qr build (PCF MSA J120 O6)", () =>
  mutate("app/sw.js", 'const AUDIO_CACHE_NAME = "mm-audio-v1";', 'const AUDIO_CACHE_NAME = "mmx-audio-v1";', () => throws(() => buildMut("qr"), /offline cache "audio"/)) &&
  mutate("app/js/recitation-offline.js", 'export const RECITATION_CACHE = "mm-audio-v1";', 'export const RECITATION_CACHE = "mmx-audio-v1";', () => throws(() => buildMut("qr"), /offline cache "audio" in recitation-offline\.js/)));
check("the printed-pages cache renamed in sw.js, or named by the page module, stops the qr build (printed Mushaf, PR 3)", () =>
  mutate("app/sw.js", 'const PRINTED_CACHE_NAME = "mm-printed-v1";', 'const PRINTED_CACHE_NAME = "mmx-printed-v1";', () => throws(() => buildMut("qr"), /offline cache "printed"/)) &&
  mutate("app/js/printed-offline.js", 'export const PRINTED_CACHE = "mm-printed-v1";', 'export const PRINTED_CACHE = "mmx-printed-v1";', () => throws(() => buildMut("qr"), /offline cache "printed" in printed-offline\.js/)));
check("msa.json's caches list missing a cache sw.js keeps stops even the msa build", () =>
  mutate("app/apps/msa.json", '"audio", "printed"]', '"audio"]', () => throws(() => buildMut("msa"), /"caches" .* is not the list build-app\.mjs counts/)));
check("a hidden module nav.js cannot hide stops the build", () =>
  mutate("app/apps/qr.json", '"naturelife",', '"naturelife", "hadith",', () => throws(() => buildMut("qr"), /hidden module "hadith"/)));
check("the hidden-modules list changed in the source stops the build", () =>
  mutate("app/js/hidden-modules.js", '["general", "naturelife", "lifeskill", "health"]', '["general", "naturelife", "lifeskill"]', () => throws(() => buildMut("msa"), /modules hidden from this app: found 0/)));
check("a front page that does not exist stops the build", () =>
  mutate("app/apps/qr.json", '"frontPage": "quranrevival.html"', '"frontPage": "qr-front.html"', () => throws(() => buildMut("qr"), /front page app\/qr-front\.html does not exist/)));
const curVer = `APP_VERSION = "${read(SRC, "app/js/version.js").match(/APP_VERSION = "([\d.]+)"/)[1]}"`;
check("a live QR below minVersion 11.39 is refused (a phone on frozen QR 11.38 would never update)", () =>
  mutate("app/js/version.js", curVer, 'APP_VERSION = "11.38"', () => throws(() => buildMut("qr"), /below QR's minVersion 11\.39/)));
check("control: the same live QR at 11.39 builds", () =>
  mutate("app/js/version.js", curVer, 'APP_VERSION = "11.39"', () => !!buildMut("qr")));
check("control: a draft QR at 11.38 builds (the floor binds only once live)", () =>
  mutate("app/apps/qr.json", '"status": "live"', '"status": "draft"', () => mutate("app/js/version.js", curVer, 'APP_VERSION = "11.38"', () => !!buildMut("qr"))));
check("a file the worker saves at install but the build lacks stops the build", () => {
  const f = path.join(mutSrc, "apps/qr/site/app/js/asma-about.js"), keep = fs.readFileSync(f);
  fs.rmSync(f);
  try { return throws(() => buildMut("qr"), /install list names files the build does not have: js\/asma-about\.js/); } finally { fs.writeFileSync(f, keep); }
});
check("writing an app over its own source is refused", () => throws(() => buildApp({ id: "qr", src: mutSrc, out: mutSrc, only: ONLY }), /refusing/));
check("...and so is an output folder that is, or sits inside, a source path (--out=app, --out=index.html, --out=app/js)", () =>
  ["app", "index.html", "app/js", "app/apps"].every((o) => throws(() => buildApp({ id: "qr", src: mutSrc, out: path.join(mutSrc, o), only: ONLY }), /refusing/)) &&
  fs.existsSync(path.join(mutSrc, "app/js/nav.js")) && fs.existsSync(path.join(mutSrc, "index.html")));
check("control: an output folder beside the source paths (build/qr) is allowed", () => !!buildApp({ id: "qr", src: mutSrc, out: path.join(mutSrc, "build/qr"), only: ONLY }));
check("an app without an address is refused", () =>
  mutate("app/apps/qr.json", '"address": "https://quranrevival.github.io/",', "", () => throws(() => buildMut("qr"), /"address" is missing/)));

console.log("5. An app's own files (overlay) and its hunks on shared files (edits)");
fs.mkdirSync(path.join(mutSrc, "apps/fx/site/app/js"), { recursive: true });
fs.writeFileSync(path.join(mutSrc, "apps/fx/site/app/fx-own.html"), "<!doctype html><title>own</title>\n");
fs.writeFileSync(path.join(mutSrc, "apps/fx/site/app/js/continue-strip.js"), "// fx's own\n");
const fxEdits = [{ id: "nav#1", file: "app/js/nav.js", why: "fixture", from: "export const LEGACY_APP_URL", to: "export const FX = 1;\nexport const LEGACY_APP_URL", exact: 1 }];
fs.writeFileSync(path.join(mutSrc, "apps/fx/edits.json"), JSON.stringify(fxEdits));
// manifest: null since PCA J117 gave QR its own manifest (icons in QR's overlay, which fx's overlay does not have). fx tests
// overlays and edits; manifests have their own fixture above ("fixture.webmanifest").
const fxs = { ...qs, id: "fx", pages: null, afterBuild: null, manifest: null, site: ["index.html", "app"], overlay: "apps/fx/site", edits: "apps/fx/edits.json" };
const buildFx = (over = {}) => buildApp({ settings: { ...fxs, ...over }, src: mutSrc, out: path.join(TMP, "fx"), only: ONLY });
check("an own file is added and an own file replaces the source's", () => {
  const r = buildFx();
  return r.overlaid.added.includes("app/fx-own.html") && r.overlaid.replaced.includes("app/js/continue-strip.js") &&
    read(path.join(TMP, "fx"), "app/js/continue-strip.js") === "// fx's own\n";
});
check("an edit lands once, and the rules still run on the edited file", () => {
  buildFx();
  const t = read(path.join(TMP, "fx"), "app/js/nav.js");
  return t.split("export const FX = 1;").length === 2 && t.includes("export const LEGACY_APP_URL");
});
check("the msa build of the same source is untouched by fx's files", () => {
  const out = path.join(TMP, "fx-msa");
  buildApp({ id: "msa", src: mutSrc, out, only: ONLY });
  return !fs.existsSync(path.join(out, "app/fx-own.html")) && !read(out, "app/js/nav.js").includes("FX = 1");
});
check("an edit whose text is not in the source stops the build", () => {
  fs.writeFileSync(path.join(mutSrc, "apps/fx/edits.json"), JSON.stringify([{ ...fxEdits[0], from: "export const NOT_THERE" }]));
  try { return throws(() => buildFx(), /edit nav#1 .*found 0/); } finally { fs.writeFileSync(path.join(mutSrc, "apps/fx/edits.json"), JSON.stringify(fxEdits)); }
});
check("a file both edited and overlaid stops the build", () => {
  fs.writeFileSync(path.join(mutSrc, "apps/fx/site/app/js/nav.js"), "x");
  try { return throws(() => buildFx(), /both edited and overlaid/); } finally { fs.rmSync(path.join(mutSrc, "apps/fx/site/app/js/nav.js")); }
});
check("a page the settings name but nobody has stops the build", () => throws(() => buildFx({ pages: ["index.html", "nowhere.html"] }), /page app\/nowhere\.html does not exist/));
check("an overlay inside app/ is refused (MSA would serve it)", () => throws(() => buildFx({ overlay: "app/fx" }), /overlay must be outside app\//));

// Printed Mushaf (98L): QR leaves the printed page pictures out and reads them from MSA's address.
check("QR's settings skip the printed Mushaf pictures", () => JSON.stringify(qs.siteSkip) === JSON.stringify(["tools/quran-data-pull/output/mushaf-printed"]));
check("siteSkip leaves a folder out of the built app, and only that folder (positive control: without it the folder IS copied)", () => {
  const dir = path.join(mutSrc, "app/skip-fx"), keepDir = path.join(mutSrc, "app/keep-fx");
  fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(keepDir, { recursive: true });
  fs.writeFileSync(path.join(dir, "a.txt"), "a"); fs.writeFileSync(path.join(keepDir, "b.txt"), "b");
  try {
    buildFx(); const withAll = fs.existsSync(path.join(TMP, "fx/app/skip-fx/a.txt"));
    buildFx({ siteSkip: ["app/skip-fx"] });
    return withAll && !fs.existsSync(path.join(TMP, "fx/app/skip-fx/a.txt")) && fs.existsSync(path.join(TMP, "fx/app/keep-fx/b.txt"));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(keepDir, { recursive: true, force: true }); }
});
check("siteSkip does not skip a folder that merely starts with the same letters", () => {
  const dir = path.join(mutSrc, "app/skip-fx2");
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "c.txt"), "c");
  try { buildFx({ siteSkip: ["app/skip-fx"] }); return fs.existsSync(path.join(TMP, "fx/app/skip-fx2/c.txt")); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

fs.rmSync(TMP, { recursive: true, force: true });
console.log(`\napps-build-check: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
