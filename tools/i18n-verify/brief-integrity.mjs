// THE STANDING BRIEF MUST NOT POINT AT THINGS THAT DO NOT EXIST.
//
// CLAUDE.md is read in full at the start of every session and is treated as
// authority. Its own text records that it has been wrong about itself more than
// once:
//
//   - the version line "has drifted twice already -- it read v08.02 while main
//     was on 08.04, and v08.19 while main was on 08.21. Check it against
//     app/js/version.js every session";
//   - it pointed at a deployment document that is not on main, which the Owner
//     would have followed to nothing;
//   - v07.124-128 were found missing from CHANGELOG.md, having only ever lived
//     in the brief, so the next round to trim it would have destroyed them.
//
// "Check it every session" is a thing a session has to remember. This does not.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = path.resolve(process.argv[2] || process.cwd());
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const brief = read("CLAUDE.md");
// 29 Sep 2026: the brief's history (earlier milestones and their notes) moved
// to docs/governance/brief-history.md, unchanged, so CLAUDE.md -- loaded by
// every session and Builder run -- stays small. Everything the brief used to
// name is still checked: the path, held-branch, wiring-commit and CHANGELOG
// checks read BOTH files. Only the milestone-line check reads CLAUDE.md alone,
// because the current milestone lives there.
// 2 Jan 2027: the standing lessons, the file table and the recorded decisions moved out too; they are still the brief.
const briefAndHistory = [brief, ...["brief-history", "standing-lessons", "repository-files", "recorded-decisions"]
  .map((n) => read(`docs/governance/${n}.md`))].join("\n");
const changelog = read("CHANGELOG.md");

let passed = 0, failed = 0;
function check(name, fn) {
  try {
    const r = fn();
    if (r && typeof r.then === "function") throw new TypeError("check() is synchronous; an async body would hide its own failures.");
    passed++; console.log(`  PASS  ${name}`);
  } catch (err) { failed++; console.log(`  FAIL  ${name}\n        ${err.message}`); }
}

/** Every backticked token in the brief that is unmistakably a repository path. */
function briefPaths() {
  const out = new Set();
  for (const m of briefAndHistory.matchAll(/`([^`\s]+)`/g)) {
    const token = m[1];
    if (/^(app\/js\/[\w.-]+\.(js|json)|tools\/[\w./-]+\.(mjs|js|json|py|rules)|docs\/[\w./-]+\.(md|html|json|rules)|tests\/[\w./-]+\.[\w]+)$/.test(token)) {
      out.add(token);
    }
  }
  return [...out];
}

const paths = briefPaths();

check("POSITIVE CONTROL: the scanner really finds repository paths in the brief", () => {
  // One broken regex here makes every assertion below vacuous.
  assert.ok(paths.length >= 20, `found only ${paths.length} paths in CLAUDE.md; the scanner has stopped working`);
  assert.ok(paths.some((p) => p.startsWith("app/js/")), "no app/js path found");
  assert.ok(paths.some((p) => p.startsWith("tools/")), "no tools path found");
  assert.ok(paths.some((p) => p.startsWith("docs/")), "no docs path found");
});

// The brief legitimately names files that are DELIBERATELY NOT ON `main` --
// the keyed Activity writer's material, held on a development branch and said
// so in the brief's own header. Those are not dead pointers, so rather than
// skipping them this check does the stronger thing: it confirms they really
// are on the branch the brief names. A file that is on neither is dead either
// way.
const HELD_ELSEWHERE = {
  "tests/firestore/activity-v1.proposed.rules": "claude/pensive-knuth-2pu3jj",
};
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

check("every repository path the brief names exists on main", () => {
  const dead = paths.filter((p) => !fs.existsSync(path.join(root, p)) && !(p in HELD_ELSEWHERE));
  assert.deepEqual(dead, [],
    `the brief points at ${dead.length} file(s) that do not exist: ${dead.join(", ")}`);
});

check("...and the ones the brief says are held on a branch really are on it", () => {
  for (const [file, branch] of Object.entries(HELD_ELSEWHERE)) {
    if (fs.existsSync(path.join(root, file))) {
      throw new Error(`${file} is on main now -- drop it from HELD_ELSEWHERE, and check the brief still describes it correctly`);
    }
    try {
      git("cat-file", "-e", `origin/${branch}:${file}`);
    } catch {
      throw new Error(`the brief says ${file} is on ${branch}; it is on neither that branch nor main`);
    }
  }
});

check("the brief's own version claim matches app/js/version.js", () => {
  // STRENGTHENED 18 Sep 2026, on the Owner's own catch, after the drift this
  // check exists for happened a THIRD time in a new shape.
  //
  // The regex used to hard-code the phrase "on `main`", so the check could only
  // ever compare the milestone version against the WORKING TREE. That is fine
  // while the working tree IS main, and silently wrong the moment it is a
  // branch: a session that bumped version.js on a branch wrote "v08.26 on
  // `main`" and this check passed, because the working tree really did say
  // 08.26. It had no way to notice that `main` said 08.25 and that the line was
  // asserting a merge which had not happened.
  //
  // A version bump on a branch is not a version on `main`. So: parse whichever
  // ref the line actually names, and when that ref is not `main`, REQUIRE the
  // line to state main's own version as well and check it against `main`
  // itself. Both halves are verified against something real.
  const actual = read("app/js/version.js").match(/APP_VERSION\s*=\s*"([\d.]+)"/);
  assert.ok(actual, "APP_VERSION not found in app/js/version.js");
  const claimed = brief.match(/\*\*Current milestone:\s*v(\d+\.\d+)\s+on\s+`([^`]+)`/);
  assert.ok(claimed, "CLAUDE.md has no 'Current milestone: vNN.NN on `<ref>`' line to check");
  const [, claimedVersion, claimedRef] = claimed;
  assert.equal(claimedVersion, actual[1],
    `the brief says v${claimedVersion} and app/js/version.js says ${actual[1]} -- this exact drift has happened twice before`);

  // Resolve what `main` ACTUALLY says, every time -- this is the fact the old
  // check never consulted.
  const onMainRaw = git("show", "origin/main:app/js/version.js").match(/APP_VERSION\s*=\s*"([\d.]+)"/);
  assert.ok(onMainRaw, "APP_VERSION not found in origin/main:app/js/version.js");
  const onMain = onMainRaw[1];

  if (claimedRef === "main") {
    // A claim ABOUT main is checked AGAINST main. The first attempt at this
    // strengthening returned early here and compared only the working tree,
    // which still let the original defect through: on a branch whose tree
    // reads 08.26, "v08.26 on `main`" passed while main said 08.25. Proven by
    // mutation -- that exact wording was reinstated and the check stayed green.
    //
    // The one legitimate exception is a session working ON main whose bump is
    // committed locally or not yet pushed: there the working tree IS the
    // future main, and the comparison above already covers it.
    const head = git("rev-parse", "--abbrev-ref", "HEAD");
    assert.ok(head === "main" || onMain === claimedVersion,
      `the brief says v${claimedVersion} is on \`main\`, but origin/main:app/js/version.js says ${onMain} ` +
      `and this tree is on \`${head}\`, not main -- a version bump on a BRANCH is not a version on main`);
    return;
  }
  // The milestone names a BRANCH. Its own claim about main must be stated and
  // must be true -- this is the half that was missing.
  const mainClaim = brief.match(/\*\*Current milestone:[\s\S]{0,240}?`main`\s+is\s+still\s+v(\d+\.\d+)/);
  assert.ok(mainClaim,
    `the milestone line names the branch \`${claimedRef}\` rather than main, so it MUST also state main's own version ` +
    '("`main` is still vNN.NN") -- otherwise a reader cannot tell what is actually shipped');
  assert.equal(mainClaim[1], onMain,
    `the brief says main is still v${mainClaim[1]}; origin/main:app/js/version.js says ${onMain} -- ` +
    "the milestone line is claiming a merge state that is not real");
});

check("the nine reachable lines the brief names are all present", () => {
  for (const p of ["legacy/index.html", "legacy-v07/index.html", "legacy-v08/index.html", "legacy-v09/index.html", "legacy-v10/index.html", "legacy-v11/index.html", "legacy-v12/index.html", "legacy-v13/index.html", "legacy-v14/index.html", "legacy-v15/index.html", "legacy-v16/index.html", "legacy-v17/index.html", "app/index.html"]) {
    assert.ok(fs.existsSync(path.join(root, p)), `${p} is named in the brief's own table and is missing`);
  }
});

// 29 Sep 2026: legacy-v08/ is app/ as RELEASED at v08.103 (commit 54f93098),
// with ONE documented change -- js/sw-register.js no longer registers the live
// app's service worker -- plus its README-ARCHIVE.txt. Compared file by file,
// by git blob hash, so an edit to the archive (or a file dropped or added)
// fails here instead of going quiet. The exception is asserted too: the
// disabled registration must still be disabled.
// 10 Oct 2026: legacy-v09/ is app/ as RELEASED at v09.151 (merge commit f027a24e),
// archived on the Owner's word (decision 98) with the same one change and the same
// README. One function checks both archives, so the second cannot be weaker.
// J108: legacy-v12's release and source commit, in ONE place, so the Architect can repoint it (e.g. to a later v12 merge).
const LEGACY_V12_RELEASE = "v12.139", LEGACY_V12_SOURCE = "d74628954c5e267969e637dc2932ca38282c265c";
const LEGACY_ARCHIVES = [
  { dir: "legacy-v08", release: "v08.103", source: "54f930989cde81317d3c01b2adaaebe66b16f0eb" },
  { dir: "legacy-v09", release: "v09.151", source: "f027a24efa240ace2304c4570cd4885e178eeaad" },
  // 16 Oct 2026: legacy-v10/ is app/ as RELEASED at v10.68 (merge commit 075bc90c),
  // archived on the Owner's job PCF MMSA J32, with the same one change and README.
  { dir: "legacy-v10", release: "v10.68", source: "075bc90c4e184e42db6f2736904b5649f4e3478b" },
  // 19 Oct 2026: legacy-v11/ is app/ as RELEASED at v11.39 (merge commit 2bfad051),
  // archived on the Owner's tick PCF MSA J39 7A, with the same one change and README.
  { dir: "legacy-v11", release: "v11.39", source: "2bfad051b7080b2954f434c271fa8e8503fbdb82" },
  // 31 Oct 2026: legacy-v12/ is app/ as at v12.139, the last v12 release (merge commit d746289),
  // archived when v13.01 opened the v13 line (PCF MSA J108), with the same one change and README.
  { dir: "legacy-v12", release: LEGACY_V12_RELEASE, source: LEGACY_V12_SOURCE },
  // 9 Nov 2026: legacy-v13/ is app/ as RELEASED at v13.62, the last v13 release (merge commit b00c01b2),
  // archived when v14.01 opened the v14 line (the Owner, 9 Nov: "the new view QR is building goes to the new version v14"),
  // with the same one change and README.
  { dir: "legacy-v13", release: "v13.62", source: "b00c01b20f7d65a0d046e9f013b9a95747e261f7" },
  // 14 Nov 2026: legacy-v14/ is app/ as RELEASED at v14.42, the last v14 release (merge commit bdd96952),
  // archived when v15.00 opened the v15 line (the Owner's wheel bar, "We will call this v15.00"), with the same one change and README.
  { dir: "legacy-v14", release: "v14.42", source: "bdd969529ae1fc28194f2341ae5a05dfe329c358" },
  // 5 Dec 2026: legacy-v15/ is app/ as RELEASED at v15.69, the last v15 release (merge commit 48a43d02),
  // archived when v16.01 opened the v16 line (the Owner: "this grammar should make the app version 16. And archive v15."), with the same one change and README.
  { dir: "legacy-v15", release: "v15.69", source: "48a43d02bcb5d5b50c318f4ef64ffe1e91596a1c" },
  // 21 Dec 2026: legacy-v16/ is app/ as RELEASED at v16.99, the last v16 release (merge commit 08bc6d7a),
  // archived when v17.01 opened the v17 line (the Owner: "Yes" to opening v17 and archiving v16), with the same one change and README.
  { dir: "legacy-v16", release: "v16.99", source: "08bc6d7a53e5371c498ed38594e005df7f60d5b2" },
  // 28 Dec 2026: legacy-v17/ is app/ as RELEASED at v17.66, the last v17 release (merge commit c2c55f43),
  // archived when v18.01 opened the v18 line (the Owner: "Start this feature modification as a new version."), with the same one change and README.
  { dir: "legacy-v17", release: "v17.66", source: "c2c55f43a04e408f38cd46c0282a6124adebb297" },
];
for (const { dir: archive, release, source } of LEGACY_ARCHIVES) {
check(`${archive}/ is still exactly the ${release} release, apart from its one documented change`, () => {
  let tree;
  try { tree = git("ls-tree", "-r", source, "app"); }
  catch { console.log(`        (commit ${source.slice(0, 8)} is not in this clone -- fetch full history to check the archive)`); return; }
  const expected = new Map(tree.split("\n").map((line) => {
    const [meta, file] = line.split("\t");
    return [file.replace(/^app\//, ""), meta.split(" ")[2]];
  }));
  assert.ok(expected.size > 150, `only ${expected.size} files read from ${source} -- the tree parse has stopped working`);
  const actual = new Set();
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, archive, dir), { withFileTypes: true })) {
      const rel = dir ? `${dir}/${e.name}` : e.name;
      if (e.isDirectory()) walk(rel); else actual.add(rel);
    }
  };
  walk("");
  const EXEMPT = new Set(["README-ARCHIVE.txt", "js/sw-register.js"]);
  const missing = [...expected.keys()].filter((f) => !actual.has(f));
  const extra = [...actual].filter((f) => !expected.has(f) && !EXEMPT.has(f));
  const changed = [...expected.keys()].filter((f) => actual.has(f) && !EXEMPT.has(f) &&
    git("hash-object", path.join(archive, f)) !== expected.get(f));
  assert.deepEqual({ missing, extra, changed }, { missing: [], extra: [], changed: [] },
    `${archive}/ has drifted from the ${release} release it archives`);
  assert.ok(actual.has("README-ARCHIVE.txt"), `${archive}/README-ARCHIVE.txt is missing`);
  const sw = read(`${archive}/js/sw-register.js`);
  assert.match(sw, /export function registerServiceWorker\(\) \{\n(?:\s*\/\/.*\n)*\s*return;\n/,
    `${archive}'s registerServiceWorker() no longer returns at once -- the archive could reach the live app's service worker`);
});
}

check("the unmerged wiring candidate the brief names still exists at the commit it names", () => {
  const named = briefAndHistory.match(/on\s*\n?`?(claude\/phase4-wiring)`?\s*at\s*\*\*`([0-9a-f]{7,40})`\*\*/);
  if (!named) { console.log("        (the brief no longer names an unmerged wiring branch -- nothing to check)"); return; }
  const [, branch, sha] = named;
  const head = git("rev-parse", `origin/${branch}`);
  assert.ok(head.startsWith(sha),
    `the brief says ${branch} is at ${sha}; origin/${branch} is at ${head.slice(0, 10)}`);
});

check("every version the brief names is also in CHANGELOG.md -- nothing lives only in the brief", () => {
  // The rule that exists because v07.124-128 were found missing from the log,
  // having only ever lived here: a round leaving the brief is appended to
  // CHANGELOG.md FIRST, so trimming the brief can never destroy one.
  const current = read("app/js/version.js").match(/APP_VERSION\s*=\s*"([\d.]+)"/)[1];
  const versions = new Set([...briefAndHistory.matchAll(/\bv(0[789]\.\d{2,3}|10\.\d{2,3})\b/g)].map((m) => m[1]));
  assert.ok(versions.size >= 10, `found only ${versions.size} version references; the scanner has stopped working`);
  // A version AHEAD of the current one is a forward reference ("the next
  // feature round is v08.03"), not a round that has gone missing.
  // Numeric, not text: from v08.100 (Owner, 28 Sep 2026) "08.99" > "08.100"
  // as strings, which would drop every shipped 08.xx from this check.
  const vnum = (v) => v.split(".").map(Number);
  const [curMaj, curMin] = vnum(current);
  const shipped = [...versions].filter((v) => { const [a, b] = vnum(v); return a < curMaj || (a === curMaj && b <= curMin); });
  assert.ok(shipped.length >= 10, `only ${shipped.length} shipped versions named; the comparison has stopped working`);
  // CHANGELOG.md heads a multi-version round with a RANGE ("v08.05-v08.13"),
  // so a version inside one is covered without appearing literally. Expand the
  // ranges before looking for gaps, or seven false positives bury the two real
  // ones -- which is exactly what this check's own first run produced.
  const covered = new Set([...changelog.matchAll(/v(\d\d\.\d{2,3})(?!\d)/g)].map((m) => m[1]));
  for (const m of changelog.matchAll(/v(\d\d)\.(\d{2,3})[\u2013\u2014-]v?(\d\d)\.(\d{2,3})/g)) {
    const [, majA, minA, majB, minB] = m;
    if (majA !== majB) continue;
    for (let i = Number(minA); i <= Number(minB); i++) covered.add(`${majA}.${String(i).padStart(2, "0")}`);
  }
  const missing = shipped.filter((v) => !covered.has(v));
  assert.deepEqual(missing.sort(), [],
    `${missing.length} version(s) appear in the brief and NOT in CHANGELOG.md: ${missing.join(", ")}`);
});

check("the brief still tells a session where the authoritative status lives", () => {
  // Cheap, but this pointer has been stale before and it is the one a new
  // session follows before anything else.
  assert.ok(brief.includes("PHASE-5-STATUS.md"), "the brief no longer points at PHASE-5-STATUS.md");
  assert.ok(fs.existsSync(path.join(root, "PHASE-5-STATUS.md")), "PHASE-5-STATUS.md is missing");
});

check("the session handover the brief names as current is on disk and names the version on main", () => {
  // 7 Oct 2026: ARCHITECT.md's handover rules were prose a session had to
  // remember, and a summarised session forgot them until the Owner asked.
  // allocate-version.py now appends every release to this handover, so it can
  // only fall behind if the brief points at an old one or a release skipped the tool.
  const m = /READ THIS SECOND\n(?:>.*\n)*?>.*?\*\*`(docs\/reports\/[^`]+-SESSION-HANDOVER\.md)`\*\*/.exec(brief);
  assert.ok(m, 'the brief has no "READ THIS SECOND" handover block naming a docs/reports/...-SESSION-HANDOVER.md');
  const file = path.join(root, m[1]);
  assert.ok(fs.existsSync(file), `the current handover ${m[1]} does not exist`);
  const ver = /APP_VERSION = "([\d.]+)"/.exec(read("app/js/version.js"))?.[1];
  assert.ok(ver, "could not read APP_VERSION (positive control)");
  const re = new RegExp(`\\bv${ver.replace(".", "\\.")}(?!\\.?\\d)`);
  assert.ok(re.test(fs.readFileSync(file, "utf8")), `${m[1]} never names v${ver}: the handover a new session starts from is behind main -- write a new one, or record the release in it`);
});

console.log(`\n==== Standing brief integrity: ${passed} passed, ${failed} failed ====`);
process.exit(failed === 0 ? 0 : 1);
