// User Guide (the Owner, 27 Dec 2026 Sydney): Home ▸ 📖 User Guide in MSA and QR; the Owner edits in MSA only; each section's
// "Show in QR" mark decides what QuranRevival shows, from the same saved copy. Pure checks, no browser.
// Run: node tools/i18n-verify/user-guide.mjs [--mutate=<name>] (each mutation must fail a check by name)
import fs from "node:fs";
import path from "node:path";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MODEL = "app/js/user-guide-model.js", PAGE = "app/js/user-guide.js", HTML = "app/user-guide.html";
const WIN = "app/js/user-guide-window.js", SW = "app/js/sw-register.js";
const QR_APP = "apps/qr/site/app/js/user-guide-app.js", MSA_APP = "app/js/user-guide-app.js", QRJSON = "app/apps/qr.json";
const MUT = {
  qrall: [MODEL, 'return app === "qr" ? all.filter((s) => s.qr === true) : all;', "return all;"],
  editinqr: [PAGE, 'if (GUIDE_APP === "msa" && await store.canSaveGuide(', "if (await store.canSaveGuide("],
  script: [MODEL, '"a", "blockquote",', '"a", "script", "blockquote",'],
  onattr: [MODEL, 'GUIDE_ALLOWED_ATTR = Object.freeze(["href"]);', 'GUIDE_ALLOWED_ATTR = Object.freeze(["href", "onclick"]);'],
  jsurl: [MODEL, "export const GUIDE_URI = /^(?:https?:\\/\\/|mailto:)/i;", "export const GUIDE_URI = /^/i;"],
  unsafe: [PAGE, "b.innerHTML = sanitizeGuideHtml(html);", "b.innerHTML = html;"],
  qrmark: [MODEL, "qr: s.qr === true", "qr: Boolean(s.qr)"],
  saveraw: [PAGE, "html: sanitizeGuideHtml(box.querySelector(\".ug-body\").innerHTML),", "html: box.querySelector(\".ug-body\").innerHTML,"],
  third: [WIN, "Math.round(vw / 3)", "Math.round(vw / 2)"],
  leftside: [WIN, "return { x: vw - width, y: 0, w: width, h: vh };", "return { x: 0, y: 0, w: width, h: vh };"],
  tabletwin: [WIN, 'const COMPUTER = "(hover: hover) and (pointer: fine) and (min-width: 1024px)";', 'const COMPUTER = "(min-width: 600px)";'],
  nohandles: [WIN, "for (const h of fw.HANDLES) {", "for (const h of []) {"],
  nofull: [WIN, "fullBtn = btn(\"⛶\", w(\"full\"), toggleFull);", "fullBtn = btn(\"⛶\", w(\"full\"), () => {});"],
  nowire: [SW, "  wireUserGuideLinks();\n", ""],
  nosearchqr: [PAGE, "const shown = sectionsFor(guide, GUIDE_APP);", "const shown = guide.sections;"],
  accents: [MODEL, '.replace(/[\\u0300-\\u036f]/g, "").replace(/[ʿʾ‘’\'`]/g, "")', ""],
  rulesall: ["docs/proposals/user-guide-read.DEPLOYMENT-candidate.rules", "allow read: if signedIn() || docId == 'userGuide';", "allow read: if true;"],
  rulesshut: ["docs/proposals/user-guide-read.DEPLOYMENT-candidate.rules", "allow read: if signedIn() || docId == 'userGuide';", "allow read: if signedIn();"],
  rulesw: ["docs/proposals/user-guide-read.DEPLOYMENT-candidate.rules", "allow read: if signedIn() || docId == 'userGuide';\n      allow write: if isAdmin();", "allow read: if signedIn() || docId == 'userGuide';\n      allow write: if signedIn() || isAdmin();"],
  signedoutread: [PAGE, "      if (!user) { if (canEdit) { canEdit = false; if (!editing) render(); } return; }\n      if (GUIDE_APP", "      if (GUIDE_APP"],
  uid: ["app/js/user-guide-store.js", "schemaVersion: CURRENT_SCHEMA_VERSION, updatedAt: serverTimestamp(),", "schemaVersion: CURRENT_SCHEMA_VERSION, updatedAt: serverTimestamp(), createdBy: uid,"],
  qrsays: [QR_APP, 'export const GUIDE_APP = "qr";', 'export const GUIDE_APP = "msa";'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const files = ["firestore.rules", "docs/proposals/user-guide-read.DEPLOYMENT-candidate.rules", WIN, SW, MODEL, PAGE, HTML, QR_APP, MSA_APP, QRJSON, "app/js/user-guide-data.js", "app/js/user-guide-store.js", "app/js/i18n/bn.js"];
const src = Object.fromEntries(files.map((f) => [f, fs.readFileSync(f, "utf8")]));
if (MUTATE) {
  const [f, a, b] = MUT[MUTATE];
  if (src[f].split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
  src[f] = src[f].replace(a, b);
}
let pass = 0, fail = 0;
const check = (n, ok) => { if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n}`); } };
async function load(f) {
  const tmp = `/tmp/user-guide-${path.basename(f)}-${process.pid}.mjs`;
  fs.writeFileSync(tmp, src[f].replace(/from\s+"\.\/(.*?)"/g, (m, p) => `from "${new URL(`../../app/js/${p}`, import.meta.url).href}"`));
  try { return await import(`${tmp}?${Date.now()}`); } finally { fs.unlinkSync(tmp); }
}
const M = await load(MODEL);
const D = await import(new URL("../../app/js/user-guide-data.js", import.meta.url).href);

// The starting guide: the Owner's document, every section, nothing marked for QR, only allowed tags.
const start = M.cleanGuide({ title: D.GUIDE_TITLE, sections: D.GUIDE_SECTIONS });
check("starting guide has its 18 sections, About the app to Not confirmed", start && start.sections.length === 18
  && start.sections[1].title === "About the app" && start.sections[17].title === "Not confirmed or unfinished");
const arrows = D.GUIDE_SECTIONS.map((x) => x.html).join("");
check("every feature keeps ➤ What is it? / What it does? / How to do it?, each on its own line (79 features, as the Owner's v02 file has them)",
  (arrows.match(/<p>➤ <strong>What is it\?<\/strong>/g) || []).length === 79 && (arrows.match(/<p>➤ <strong>What it does\?<\/strong>/g) || []).length === 79
  && (arrows.match(/<p>➤ <strong>How to do it\?<\/strong>/g) || []).length === 79 && (arrows.match(/➤/g) || []).length === 240);
check("starting guide marks no section for QR", start && start.sections.every((s) => s.qr === false));
const tags = new Set([...D.GUIDE_SECTIONS.map((s) => s.html).join("").matchAll(/<([a-z0-9]+)/g)].map((m) => m[1]));
check("starting guide uses only allowed tags", [...tags].every((t) => M.GUIDE_ALLOWED_TAGS.includes(t)));

// Which sections each app shows.
const g = M.cleanGuide({ title: "T", sections: [{ id: "a", title: "A", html: "<p>a</p>", qr: true }, { id: "b", title: "B", html: "", qr: false }, { id: "c", title: "C", html: "", level: 3, qr: "yes" }] });
check("MSA shows every section", M.sectionsFor(g, "msa").map((s) => s.id).join() === "a,b,c");
check("QR shows only the sections marked Show in QR", M.sectionsFor(g, "qr").map((s) => s.id).join() === "a");
check("only a true mark counts (not a stray value)", g.sections[2].qr === false && g.sections[2].level === 3);
check("a bad read keeps what is shown", M.cleanGuide(null, start) === start && M.cleanGuide({ sections: [] }, start) === start && M.cleanGuide({ sections: "x" }, start) === start);
const dup = M.cleanGuide({ sections: [{ id: "s01", title: "x" }, { id: "s01", title: "y" }, { id: "<b>", title: "z" }] });
check("section ids stay unique and plain", new Set(dup.sections.map((s) => s.id)).size === 3 && dup.sections.every((s) => /^[a-z0-9_-]+$/i.test(s.id)));
check("over-long titles are cut", M.cleanGuide({ sections: [{ id: "a", title: "x".repeat(999) }] }).sections[0].title.length === M.GUIDE_LIMITS.title);

// Add, delete and move.
const L = [{ id: "s01" }, { id: "s02" }, { id: "s03" }];
check("move up and down swap neighbours", M.moveSection(L, 1, -1).map((s) => s.id).join() === "s02,s01,s03" && M.moveSection(L, 1, 1).map((s) => s.id).join() === "s01,s03,s02");
check("a move past either end changes nothing", M.moveSection(L, 0, -1).map((s) => s.id).join() === "s01,s02,s03" && M.moveSection(L, 2, 1).map((s) => s.id).join() === "s01,s02,s03");
const add = M.addSection(L, 0);
check("add puts a new unmarked section after the one tapped", add.at === 1 && add.sections[1].id === "s04" && add.sections[1].qr === false && add.sections.length === 4);
check("add at the very top", M.addSection(L, -1).at === 0);
check("delete removes only that section", M.deleteSection(L, 1).map((s) => s.id).join() === "s01,s03");

// The cleaner: no scripts, no event attributes, links only to http(s) or mail.
check("no dangerous tag is allowed", !["script", "style", "iframe", "object", "embed", "form", "img", "svg"].some((t) => M.GUIDE_ALLOWED_TAGS.includes(t)));
check("only href is allowed as an attribute", M.GUIDE_ALLOWED_ATTR.length === 1 && M.GUIDE_ALLOWED_ATTR[0] === "href");
check("links: http(s) and mail only, never javascript: or data:", M.GUIDE_URI.test("https://x.org") && M.GUIDE_URI.test("mailto:a@b.c")
  && !M.GUIDE_URI.test("javascript:alert(1)") && !M.GUIDE_URI.test("data:text/html,x") && !M.GUIDE_URI.test("JaVaScRiPt:x"));
let seen = null;
const fake = { sanitize: (h, cfg) => { seen = cfg; return `ok:${h}`; } };
check("the cleaner hands DOMPurify the guide's own lists", M.sanitizeGuideHtml("<b>x</b>", fake) === "ok:<b>x</b>"
  && seen.ALLOWED_TAGS.join() === M.GUIDE_ALLOWED_TAGS.join() && seen.ALLOWED_ATTR.join() === "href" && seen.ALLOWED_URI_REGEXP === M.GUIDE_URI && seen.ALLOW_DATA_ATTR === false);
const plain = M.sanitizeGuideHtml('<p onclick="x()">Hi <script>alert(1)</script><img src=x onerror=y> & <b>you</b></p>', null);
check("without DOMPurify, plain escaped text only", plain === "<p>Hi &amp; you</p>");

// The page: bodies cleaned before shown and before saved; edit tools only in MSA; QR's own file says qr.
check("every shown body goes through the cleaner", src[PAGE].includes("b.innerHTML = sanitizeGuideHtml(html);") && (src[PAGE].match(/innerHTML\s*=/g) || []).length === 1);
check("every saved body goes through the cleaner", src[PAGE].includes('html: sanitizeGuideHtml(box.querySelector(".ug-body").innerHTML),'));
check("✎ Edit only in MSA (QR is read only, even for the Owner)", /if \(GUIDE_APP === "msa" && await store\.canSaveGuide\(/.test(src[PAGE]) && (src[PAGE].match(/canEdit = true/g) || []).length === 1);
check("MSA's file says msa, QR's overlay says qr", /GUIDE_APP = "msa";/.test(src[MSA_APP]) && /GUIDE_APP = "qr";/.test(src[QR_APP]));
check("saving is the older app's Admin role, the rule for appSettings", /snap\.data\(\)\.role === "admin"/.test(src["app/js/user-guide-store.js"]) && /LEGACY\.APP_SETTINGS, GUIDE_DOC_ID/.test(src["app/js/user-guide-store.js"]));
check("the page loads the app's own DOMPurify before its script", src[HTML].indexOf('src="vendor/purify.min.js" defer') > 0 && src[HTML].indexOf('src="vendor/purify.min.js"') < src[HTML].indexOf('src="./js/user-guide.js"'));
// The Owner, 27 Dec 2026 ("Yes, anyone can read"): anyone reads appSettings/userGuide, nothing else of appSettings opens, Admin writes.
const block = (src["docs/proposals/user-guide-read.DEPLOYMENT-candidate.rules"].match(/match \/appSettings\/\{docId\} \{([\s\S]*?)\n    \}/) || [])[1] || "";
// firestore.rules stays what production carries until the Owner publishes; the change waits in the candidate file, which is
// firestore.rules with exactly this one rule (and its comment) changed.
const OLD = "      allow read: if signedIn();\n      allow write: if isAdmin();\n    }\n\n    // userPrefs/{uid}";
const cand = src["docs/proposals/user-guide-read.DEPLOYMENT-candidate.rules"];
check("the candidate is firestore.rules with only the appSettings read line (and its comment) changed",
  cand.replace(/\n    \/\/ userGuide \(the Owner, 27 Dec 2026[^\n]*\n[^\n]*\n[^\n]*\n/, "\n").replace("allow read: if signedIn() || docId == 'userGuide';", "allow read: if signedIn();") === src["firestore.rules"] && src["firestore.rules"].includes(OLD));
check("rules: anyone reads appSettings/userGuide, the rest stays signed-in only", /^\s*allow read: if signedIn\(\) \|\| docId == 'userGuide';$/m.test(block) && (block.match(/allow read/g) || []).length === 1);
check("rules: only Admin writes appSettings (the guide included)", /^\s*allow write: if isAdmin\(\);$/m.test(block) && (block.match(/allow (write|create|update|delete)/g) || []).length === 1);
const authBlock = (src[PAGE].match(/onAuthStateChanged\(init\.auth, async \(user\) => \{([\s\S]*?)\n    \}\);/) || [])[1] || "";
check("signed-out readers load the saved copy too (the read comes before the signed-in check)", authBlock.indexOf("store.readGuide(init.db)") >= 0 && authBlock.indexOf("store.readGuide(init.db)") < authBlock.indexOf("if (!user)"));
const save = (src["app/js/user-guide-store.js"].match(/export async function saveGuide\(([^)]*)\) \{([\s\S]*?)\n\}/) || []).slice(1).join("|");
check("the public guide carries no account id (no uid, createdBy or envelope create; one whole-document write)",
  !/\buid\b|createdBy|createDocument|updateDocument/i.test(save) && /await setDoc\(doc\(db, LEGACY\.APP_SETTINGS, GUIDE_DOC_ID\), \{/.test(save) && !/merge:/.test(save)
  && /store\.saveGuide\(fb\.db, next\);/.test(src[PAGE]));
check("QR builds the page", JSON.parse(src[QRJSON]).pages.includes("user-guide.html"));
check("Bangla has the menu link", src["app/js/i18n/bn.js"].includes('"📖 User Guide": "📖 ব্যবহারের নির্দেশিকা"'));

// The Home menu: right after Version History on every page that has it (MSA and QR's pages alike).
const pages = fs.readdirSync("app").filter((f) => f.endsWith(".html")).map((f) => `app/${f}`);
const withVh = pages.filter((p) => fs.readFileSync(p, "utf8").includes("data-version-history>"));
const ok = withVh.filter((p) => /data-version-history>🆕 Version History<\/a>\n\s*<a href="user-guide\.html\?navBack=1" class="nav-legacy-link nav-guide-link" data-user-guide>📖 User Guide<\/a>/.test(fs.readFileSync(p, "utf8")));
check(`Home ▸ 📖 User Guide follows Version History on all ${withVh.length} pages`, withVh.length >= 20 && ok.length === withVh.length);
check("QR's pages carry it (Qur'an page, Mapping My Journey)", ["app/quranrevival.html", "app/journey-map.html"].every((p) => ok.includes(p)));

// Search: every word of the sections this app shows (QR: only its marked ones), accents and case aside.
check("search finds āyah from ayah, any case", M.findMatches("One āyah, then ĀYAH", "ayah").length === 2);
check("search finds Aʿūdhu from audhu, and marks the whole word", JSON.stringify(M.findMatches("Say Aʿūdhu now", "audhu")) === "[[4,10]]");
check("search waits for two letters", M.findMatches("a b", "a").length === 0);
check("search runs over only the sections this app shows", src[PAGE].includes("const shown = sectionsFor(guide, GUIDE_APP);") && /for \(const box of document\.querySelectorAll\("#ugList \.ug-sec"\)\)/.test(src[PAGE]));
check("search marks with its own elements, never HTML text", /el\("mark", "ug-hit", node\.data\.slice\(a, b\)\)/.test(src[PAGE]));

// Phones and tablets: the plain link, full screen. A computer: a window a third of the screen wide, resizable, ⛶, ✕.
const W = await load(WIN);
const r = W.sideRect(1920, 1080);
check("computer: one third of the screen wide, full height, at the right edge", r.w === 640 && r.h === 1080 && r.x === 1280 && r.y === 0);
check("a narrow computer keeps the window's minimum width", W.sideRect(960, 700).w === 340 && W.sideRect(960, 700).x === 620);
check("phones and tablets (touch, or under 1024px) keep the full-screen page", /const COMPUTER = "\(hover: hover\) and \(pointer: fine\) and \(min-width: 1024px\)";/.test(src[WIN]));
check("resizable from all four sides and four corners", src[WIN].includes("for (const h of fw.HANDLES) {") && src[WIN].includes('fw.startDrag(e, h, ctx)'));
check("⛶ fills the screen and ⧉ puts it back", src[WIN].includes('fullBtn = btn("⛶", w("full"), toggleFull);') && /rect = \{ x: 0, y: 0, w: innerWidth, h: innerHeight \}/.test(src[WIN]) && src[WIN].includes('"⧉"'));
check("✕ and Esc close it", src[WIN].includes('btn("✕", w("close"), closeUserGuideWindow)') && src[WIN].includes('e.key === "Escape"'));
check("every page wires the Home link (registerServiceWorker, called by all)", src[SW].includes('import { wireUserGuideLinks } from "./user-guide-window.js";') && src[SW].includes("  wireUserGuideLinks();\n"));
check("the window file has no imports (its code loads only when opened)", !/^import /m.test(src[WIN]) && src[WIN].includes('await import("./float-window.js")'));

// Every screen size: tap targets 44px, wrapping rows, tables scroll sideways, rem text that grows with larger text.
check("tap targets are at least 44px", (src[HTML].match(/min-height: 44px/g) || []).length >= 5);
check("rows and tools wrap on a phone", (src[HTML].match(/flex-wrap: wrap/g) || []).length >= 3);
check("wide tables scroll inside their section", /\.ug-body table \{[^}]*overflow-x: auto/.test(src[HTML]));
check("long words wrap", /overflow-wrap: anywhere/.test(src[HTML]));

console.log(`\n${pass} passed, ${fail} failed${MUTATE ? ` (mutation ${MUTATE})` : ""}`);
process.exit(fail ? 1 : 0);
