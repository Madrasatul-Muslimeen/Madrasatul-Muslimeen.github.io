// The Musnad translation job's own guard (the Owner, 20 Dec 2026: "every Hadith's translation is rechecked twice, no 'forget' or 'skipped' is
// tolerated"). tools/hadith-data-pull/musnad-translation.mjs must REFUSE every way a hadith, a pass or a rule could be skipped, and the proof is
// here: each case feeds it a broken input and asserts it refuses, and each is paired with the same input made right that it accepts.
// Runs the tool on SYNTHETIC translations (placeholder words in proportion to the Arabic) in a temporary folder: no real translation is written.
// Run from the repository root.   --mutate=<name> breaks the tool in one way (the run must FAIL); --prove runs them all.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const TOOL = "tools/hadith-data-pull/musnad-translation.mjs";
const MUT = {
  partial: [TOOL, "if (missing.length) problems.push(", "if (false) problems.push("],
  order: [TOOL, 'if (pass === 2 && s.p1 < s.n) fail("pass 2 needs pass 1 complete for the whole chunk");', ""],
  godrule: [TOOL, 'for (const w of ["God", "Lord"])', "for (const w of [])"],
  honorific: [TOOL, "if ((en?.match(SAW_EN) || []).length < nSaw)", "if (false)"],
  publishall: [TOOL, "if (!ck.complete) continue;\n    for (const [id, it]", "for (const [id, it]"],
  // two guards stand in front of an early finish; the mutation removes both (a redundant guard is not a missed one)
  finishearly: [[TOOL, 'if (!(s.p0 === s.n && s.p1 === s.n && s.p2 === s.n)) fail(', "if (false) fail("], [TOOL, "if (ck.complete || forFinish) for (const p of [0, 1, 2])", "if (false) for (const p of [0, 1, 2])"]],
  hashblind: [TOOL, "if (it.h !== i[4]) errors.push(`${c}: n=${n} the Arabic has changed since it was translated`);", ""],
};
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const MUTATE = arg("mutate");
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
if (process.argv.includes("--prove")) {
  const missed = []; let caught = 0;
  for (const name of Object.keys(MUT)) {
    const r = spawnSync(process.execPath, [process.argv[1], `--mutate=${name}`], { encoding: "utf8", timeout: 600000 });
    const ff = (r.stdout || "").split("\n").find((l) => l.startsWith("  FAIL  "));
    if (r.status !== 0 && ff && !/mutation anchor missing/.test(ff)) { caught++; console.log(`  CAUGHT  ${name}: ${ff.trim().slice(0, 130)}`); } else { missed.push(name); console.log(`  MISSED  ${name}${ff ? " (" + ff.trim().slice(0, 80) + ")" : ""}`); }
  }
  console.log(`\n==== musnad-translation-pipeline mutations: ${caught} of ${caught + missed.length} caught ====`);
  process.exit(missed.length ? 1 : 0);
}
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};

// the tool, optionally broken in one way, copied beside a temporary output folder
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "musnad-"));
let tool = fs.readFileSync(TOOL, "utf8");
if (MUTATE) {
  const edits = Array.isArray(MUT[MUTATE][0]) ? MUT[MUTATE] : [MUT[MUTATE]];
  for (const [, a, b] of edits) { if (!tool.includes(a)) { console.log(`  FAIL  mutation anchor missing: ${MUTATE}`); process.exit(1); } tool = tool.split(a).join(b); }
}
const toolCopy = path.join("tools", "hadith-data-pull", `_musnad-test-${process.pid}.mjs`); // beside the real one so its relative paths hold
fs.writeFileSync(toolCopy, tool);
const OUT = path.join(tmp, "out"), PUB = path.join(tmp, "pub");
const env = { ...process.env, MUSNAD_OUT: OUT, MUSNAD_PUBLISH: PUB };
const run = (...args) => spawnSync(process.execPath, [toolCopy, ...args], { encoding: "utf8", env, timeout: 600000 });
const write = (name, obj) => { const p = path.join(tmp, name); fs.writeFileSync(p, JSON.stringify(obj)); return p; };
try {
  const mk = run("manifest");
  check("the manifest builds and accounts for every passage (hadith + chapter-text)", mk.status === 0 && /27554 passages = 26855 hadith in 538 chunks/.test(mk.stdout), mk.stdout + mk.stderr);
  const man = JSON.parse(fs.readFileSync(path.join(OUT, "manifest.json"), "utf8"));
  check("every hadith is in exactly one chunk; every other passage says it is not translated here", man.items.every((i) => (i[2] === "hadith") === !!i[3]) && man.items.filter((i) => i[2] === "hadith").length === 26855);
  check("a clean check of an untouched job passes", run("check", "c0002").status === 0);

  // the first chunk's hadith, and the Arabic of each (to size synthetic translations)
  const show = run("show", "c0002", "0").stdout;
  const ids = [...show.matchAll(/^### n=(\d+) /gm)].map((m) => m[1]);
  const arWords = Object.fromEntries([...show.matchAll(/### n=(\d+) [^\n]*\nAR: ([^\n]*)/g)].map((m) => [m[1], m[2].split(/\s+/).length]));
  check("show prints the whole chunk: 50 hadith", ids.length === 50, String(ids.length));
  const arOf = (n) => show.split(`### n=${n} `)[1]?.split("### n=")[0] ?? "";
  const nSaw = (n) => (arOf(n).match(/صلى الله عليه وسلم/g) || []).length;
  const saw = (n) => nSaw(n) > 0;
  const en = (n) => "Rasulullah Sallallahu A'laihi Wa Sallam ".repeat(nSaw(n)) + Array.from({ length: Math.max(8, Math.round(arWords[n] * 1.1)) }, (_, i) => "word" + i).join(" ");
  const bn = (n) => "রাসূলুল্লাহ সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম ".repeat(nSaw(n)) + Array.from({ length: Math.max(8, Math.round(arWords[n] * 0.9)) }, () => "শব্দ").join(" ");
  const full0 = Object.fromEntries(ids.map((n) => [n, { en: en(n), bn: bn(n) }]));

  // pass 0: a missing hadith, an empty field, "God", a missing honorific are refused; nothing is written
  const miss = { ...full0 }; delete miss[ids[7]];
  let r = run("apply", "c0002", "0", write("miss.json", miss));
  check("pass 0 with ONE hadith missing is refused by name, and nothing is written", r.status !== 0 && r.stderr.includes(`n=${ids[7]}`) && !fs.existsSync(path.join(OUT, "chunks", "c0002.json")), r.stderr.slice(0, 200));
  const god = { ...full0, [ids[0]]: { en: full0[ids[0]].en + " God", bn: full0[ids[0]].bn } };
  r = run("apply", "c0002", "0", write("god.json", god));
  check('"God" in the English is refused (the Owner\'s rule: Allah, Rabb)', r.status !== 0 && /"God"/.test(r.stderr), r.stderr.slice(0, 200));
  const sawId = ids.find(saw);
  if (sawId) {
    const nohon = { ...full0, [sawId]: { en: "x ".repeat(200), bn: full0[sawId].bn } };
    r = run("apply", "c0002", "0", write("nohon.json", nohon));
    check("a hadith naming Rasulullah صلى الله عليه وسلم without the full honorific in English is refused", r.status !== 0 && /Sallallahu/.test(r.stderr), r.stderr.slice(0, 200));
  } else check("(no hadith with the honorific in this chunk to test)", false);
  r = run("apply", "c0002", "0", write("empty.json", { ...full0, [ids[1]]: { en: "", bn: "ok" } }));
  check("an empty translation is refused", r.status !== 0, r.stderr.slice(0, 160));

  // order: review 1 before translation is refused
  const ok = (note) => Object.fromEntries(ids.map((n) => [n, { en: "ok", bn: "ok", ...(note ? { note } : {}) }]));
  r = run("apply", "c0002", "1", write("early1.json", ok()));
  check("review 1 before the translation is complete is refused", r.status !== 0, r.stderr.slice(0, 160));

  r = run("apply", "c0002", "0", write("full0.json", full0));
  check("pass 0 with every hadith, valid, is accepted", r.status === 0, r.stderr + r.stdout);
  r = run("apply", "c0002", "2", write("early2.json", ok()));
  check("review 2 before review 1 is refused", r.status !== 0, r.stderr.slice(0, 160));
  r = run("finish", "c0002");
  check("finish before the reviews is refused", r.status !== 0, r.stderr.slice(0, 160));

  // review 1: partial refused; a fix must be a different text; "ok" must not carry a text
  const part1 = ok(); delete part1[ids[3]];
  r = run("apply", "c0002", "1", write("part1.json", part1));
  check("review 1 over only 49 of 50 hadith is refused (no hadith may be skipped)", r.status !== 0 && r.stderr.includes(`n=${ids[3]}`), r.stderr.slice(0, 200));
  r = run("apply", "c0002", "1", write("same.json", { ...ok(), [ids[2]]: { en: { fixed: full0[ids[2]].en }, bn: "ok" } }));
  check('a "fixed" text identical to the current one is refused', r.status !== 0, r.stderr.slice(0, 160));
  const fix1 = { ...ok("checked"), [ids[4]]: { en: { fixed: full0[ids[4]].en + " corrected" }, bn: "ok", note: "a fix" } };
  r = run("apply", "c0002", "1", write("ok1.json", fix1));
  check("review 1 over all 50, one fixed, is accepted", r.status === 0, r.stderr + r.stdout);
  const ck1 = JSON.parse(fs.readFileSync(path.join(OUT, "chunks", "c0002.json"), "utf8"));
  check("the fix is applied and the earlier text is kept in the history", ck1.items[ids[4]].en.endsWith("corrected") && ck1.items[ids[4]].hist?.[0]?.was === full0[ids[4]].en);
  r = run("apply", "c0002", "1", write("again1.json", ok()));
  check("applying review 1 a second time is refused", r.status !== 0, r.stderr.slice(0, 160));
  r = run("finish", "c0002");
  check("finish after only review 1 is refused", r.status !== 0, r.stderr.slice(0, 160));

  // nothing published before the chunk is complete
  r = run("publish");
  check("publish before any chunk is complete writes no translation", r.status === 0 && /publish: 0 hadith/.test(r.stdout) && !fs.existsSync(path.join(PUB, "en")), r.stdout + r.stderr);

  r = run("apply", "c0002", "2", write("ok2.json", ok("second look")));
  check("review 2 over all 50 is accepted", r.status === 0, r.stderr + r.stdout);
  r = run("finish", "c0002");
  check("finish after all three steps is accepted", r.status === 0 && /COMPLETE/.test(r.stdout), r.stderr + r.stdout);
  r = run("publish");
  check("publish now writes the 50 hadith of the complete chunk, and only those", r.status === 0 && /publish: 50 hadith/.test(r.stdout), r.stdout + r.stderr);
  r = run("status");
  check("status counts 50 hadith in complete chunks", /in complete chunks 50 /.test(r.stdout), r.stdout.slice(-200));

  // check catches a tampered or damaged chunk
  const p = path.join(OUT, "chunks", "c0002.json");
  const good = fs.readFileSync(p, "utf8");
  const o = JSON.parse(good); o.items[ids[5]].h = "deadbeef00"; fs.writeFileSync(p, JSON.stringify(o));
  r = run("check", "c0002");
  check("check fails when the Arabic no longer matches what was translated", r.status !== 0 && /Arabic has changed/.test(r.stdout), r.stdout.slice(0, 200));
  const o2 = JSON.parse(good); delete o2.items[ids[6]]; fs.writeFileSync(p, JSON.stringify(o2));
  r = run("check", "c0002");
  check("check fails when a complete chunk has lost a hadith", r.status !== 0 && /no translation but the chunk is marked complete/.test(r.stdout), r.stdout.slice(0, 200));
  fs.writeFileSync(p, good);
  check("and passes again when restored", run("check", "c0002").status === 0);
} finally {
  fs.rmSync(toolCopy, { force: true });
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n==== musnad-translation-pipeline: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
