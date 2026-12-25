// The Musnad Ahmad translation job (the Owner, 20 Dec 2026: "start the translation job. Make sure every Hadith's translation is rechecked
// twice, no 'forget' or 'skipped' is tolerated"). BUILD-TIME ONLY. English and Bangla drafts of all 26,855 hadith, each one translated,
// then re-read twice, and nothing shown to a reader until its whole chunk has passed all three steps.
//
// HOW "NOTHING IS SKIPPED" IS ENFORCED (by the machine, not by care):
//   - `manifest` lists EVERY passage of the book (27,554: 26,855 hadith and 699 chapter-text passages) with its Arabic's hash. A passage that
//     is not translated says WHY in the manifest (kind "chapter-text": a heading, translated in its own job); nothing is simply absent.
//   - the hadith are cut into chunks of 50, in the book's own order. A pass is applied to a WHOLE chunk or not at all: a file that misses
//     one hadith, or one field, is refused by name.
//   - pass 0 = translate; pass 1 = re-read each translation against the Arabic and fix; pass 2 = re-read again from the other end
//     (does every clause, name and number of the Arabic appear? the Owner's wording rules). Pass 1 needs pass 0 complete; pass 2 needs pass 1.
//   - every text is linted (empty, Arabic left untranslated, "God"/"Lord", the honorific, a translation far too short for its Arabic ...).
//   - `finish` stamps a chunk complete only if all three passes and the lint are clean; `check` re-verifies everything, including that the
//     Arabic still hashes to what was translated, and exits 1 on any hole.
//   - `publish` writes display files ONLY from complete chunks.
//
// Usage (repository root):
//   node tools/hadith-data-pull/musnad-translation.mjs manifest              build output/musnad-translation/manifest.json
//   node tools/hadith-data-pull/musnad-translation.mjs status                table of every chunk's state, and totals
//   node tools/hadith-data-pull/musnad-translation.mjs next [pass]           the first chunk that still needs a pass (default: any)
//   node tools/hadith-data-pull/musnad-translation.mjs show <chunk> [pass]   the Arabic (and the current translations, for pass 1 and 2)
//   node tools/hadith-data-pull/musnad-translation.mjs apply <chunk> <pass> <file.json>
//        pass 0: { "<n>": { "en": "...", "bn": "..." } }  for EVERY hadith of the chunk
//        pass 1/2: { "<n>": { "en": "ok" | {"fixed": "new text"}, "bn": "ok" | {"fixed": "new text"}, "note": "..." } }  for EVERY hadith
//   node tools/hadith-data-pull/musnad-translation.mjs finish <chunk>
//   node tools/hadith-data-pull/musnad-translation.mjs check [chunk]         exit 1 on any problem
//   node tools/hadith-data-pull/musnad-translation.mjs publish               display files, complete chunks only
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const BOOK = "0241IbnHanbal.Musnad.Shamela0025794-ara1";
const SRC = path.join(here, "output", "openiti-release", "split", BOOK);
const OUT = process.env.MUSNAD_OUT || path.join(here, "output", "musnad-translation"); // MUSNAD_OUT: tests only
const MANIFEST = path.join(OUT, "manifest.json");
const CHUNKS = path.join(OUT, "chunks");
const SIZE = 50;
const sha = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 10);
const chunkId = (i) => `c${String(i).padStart(4, "0")}`;
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const writeJson = (p, o) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(o, null, 1) + "\n"); };
const today = () => new Date().toISOString().slice(0, 10);
const fail = (m) => { console.error(m); process.exit(1); };

/** The Arabic as a reader sees it: the source's footnote markers "(1)" removed, the leading "- " dropped. */
const plain = (t) => String(t).replace(/\s*\(\d+\)\s*/g, " ").replace(/^\s*-\s*/, "").replace(/\s+/g, " ").trim();

let sourceCache = null;
function sourcePassages() {
  if (sourceCache) return sourceCache;
  const files = fs.readdirSync(SRC).filter((f) => /^ch-.*\.json$/.test(f));
  const all = [];
  for (const f of files) for (const h of readJson(path.join(SRC, f)).hadiths ?? []) all.push({ n: h.n, number: h.number ?? null, kind: h.kind, text: h.text ?? "" });
  all.sort((a, b) => a.n - b.n);
  return (sourceCache = all);
}

function buildManifest() {
  const all = sourcePassages();
  const ids = new Set(all.map((p) => p.n));
  if (ids.size !== all.length) fail("duplicate passage numbers in the source");
  const items = []; let idx = 0;
  for (const p of all) {
    if (p.kind === "hadith") { items.push([p.n, p.number, "hadith", chunkId(Math.floor(idx / SIZE) + 1), sha(p.text)]); idx++; }
    else items.push([p.n, p.number, p.kind, null, sha(p.text)]);
  }
  const hadith = items.filter((i) => i[2] === "hadith").length;
  const m = {
    schemaVersion: 1, book: BOOK, chunkSize: SIZE,
    note: "Every passage of the book, in order. [n, the book's number, kind, chunk (null = not translated here), sha1(first 10) of the Arabic as the source holds it]. Kind \"hadith\" is translated; kind \"chapter-text\" is a heading, translated in its own job. Generated by musnad-translation.mjs manifest.",
    counts: { passages: items.length, hadith, notTranslated: items.length - hadith, chunks: Math.ceil(hadith / SIZE) },
    items,
  };
  writeJson(MANIFEST, m);
  console.log(`manifest: ${items.length} passages = ${hadith} hadith in ${m.counts.chunks} chunks of ${SIZE} + ${m.counts.notTranslated} not translated here (chapter-text)`);
}

const loadManifest = () => { if (!fs.existsSync(MANIFEST)) fail("no manifest: run `manifest` first"); return readJson(MANIFEST); };
const chunkPath = (c) => path.join(CHUNKS, `${c}.json`);
const loadChunk = (c) => (fs.existsSync(chunkPath(c)) ? readJson(chunkPath(c)) : { chunk: c, items: {}, complete: null });
function hadithOf(m, c) { return m.items.filter((i) => i[3] === c); }
function arabicOf(ns) { const want = new Set(ns); const out = new Map(); for (const p of sourcePassages()) if (want.has(p.n)) out.set(p.n, p.text); return out; }

// ---------------------------------------------------------------- the lint
const AR_LETTER = /[\u0600-\u06FF]/;
const BN_LETTER = /[\u0980-\u09FF]/;
const SAW_AR = /صلى الله عليه وسلم/g;
const SAW_EN = /Sallallahu A'laihi Wa Sallam/gi;
const SAW_BN = /সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম/g;
const BAD_HONORIFIC = /\(\s*(?:saw|pbuh|sa|সা)\.?\s*\)|\bpbuh\b|\bsaw\b|\(সা\.?\)|সাঃ|দঃ|\(স\.\)/i;
export function lint(ar, en, bn, ack = []) {
  const errors = [], warnings = [];
  const words = (s) => (s.match(/[\p{L}\p{N}']+/gu) || []).length;
  if (!en || !en.trim()) errors.push("English is empty");
  if (!bn || !bn.trim()) errors.push("Bangla is empty");
  if (en && AR_LETTER.test(en)) errors.push("English holds Arabic letters (an untranslated part)");
  if (bn && AR_LETTER.test(bn)) warnings.push("Bangla holds Arabic letters (transliterate into Bangla)");
  if (bn && !BN_LETTER.test(bn)) errors.push("Bangla holds no Bangla letters");
  if (en && !/[A-Za-z]/.test(en)) errors.push("English holds no Latin letters");
  if (en && BAD_HONORIFIC.test(en)) errors.push("a short honorific such as (saw)/PBUH: write Sallallahu A'laihi Wa Sallam in full");
  if (bn && BAD_HONORIFIC.test(bn)) errors.push("a short honorific such as (সা.): write সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম in full");
  for (const w of ["God", "Lord"]) if (en && new RegExp(`\\b${w}\\b`).test(en) && !ack.includes(w)) errors.push(`"${w}" in English (the Owner's rule: Allah, Rabb; "God" only for ilah): the reviewer must acknowledge with ack:["${w}"] if the Arabic says ilah/sayyid`);
  const nSaw = (ar.match(SAW_AR) || []).length;
  if (nSaw) {
    if ((en?.match(SAW_EN) || []).length < nSaw) errors.push(`the Arabic has ${nSaw} صلى الله عليه وسلم but the English has fewer "Sallallahu A'laihi Wa Sallam"`);
    if ((bn?.match(SAW_BN) || []).length < nSaw) errors.push(`the Arabic has ${nSaw} صلى الله عليه وسلم but the Bangla has fewer সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম`);
  }
  const wa = words(ar), we = words(en || ""), wb = words(bn || "");
  if (we < wa * 0.25) errors.push(`English far too short (${we} words for ${wa} Arabic): something is omitted`);
  else if (we < wa * 0.4 || we > wa * 2.6) warnings.push(`English length unusual (${we} words for ${wa} Arabic)`);
  if (wb < wa * 0.2) errors.push(`Bangla far too short (${wb} words for ${wa} Arabic): something is omitted`);
  if (en && bn && en.trim() === bn.trim()) errors.push("English and Bangla are identical");
  return { errors, warnings };
}

// ---------------------------------------------------------------- state of a chunk
const passDone = (it, p) => (p === 0 ? !!(it.en && it.bn) : !!it[`r${p}`]);
function chunkState(m, c) {
  const hs = hadithOf(m, c), ck = loadChunk(c);
  const have = (p) => hs.filter((i) => ck.items[i[0]] && passDone(ck.items[i[0]], p)).length;
  const p0 = have(0), p1 = have(1), p2 = have(2);
  return { n: hs.length, p0, p1, p2, complete: !!ck.complete, ck, hs };
}

function cmdStatus(m) {
  const rows = []; let tot = { n: 0, p0: 0, p1: 0, p2: 0, done: 0 };
  for (let i = 1; i <= m.counts.chunks; i++) {
    const c = chunkId(i), s = chunkState(m, c);
    tot.n += s.n; tot.p0 += s.p0; tot.p1 += s.p1; tot.p2 += s.p2; tot.done += s.complete ? s.n : 0;
    if (s.p0 || process.argv.includes("--all")) rows.push(`${c}  translated ${s.p0}/${s.n}  review-1 ${s.p1}/${s.n}  review-2 ${s.p2}/${s.n}  ${s.complete ? "COMPLETE" : "open"}`);
  }
  console.log(rows.join("\n") || "(no chunk started yet)");
  console.log(`\nTOTAL ${tot.n} hadith: translated ${tot.p0}, review-1 ${tot.p1}, review-2 ${tot.p2}, in complete chunks ${tot.done}  (${(100 * tot.done / tot.n).toFixed(2)}%)`);
}

function cmdNext(m, pass) {
  for (let i = 1; i <= m.counts.chunks; i++) {
    const c = chunkId(i), s = chunkState(m, c);
    if (s.complete) continue;
    const need = s.p0 < s.n ? 0 : s.p1 < s.n ? 1 : s.p2 < s.n ? 2 : "finish";
    if (pass === undefined || String(need) === String(pass)) { console.log(`${c} needs ${need === "finish" ? "finish" : "pass " + need}`); return; }
  }
  console.log("nothing left" + (pass !== undefined ? ` for pass ${pass}` : ""));
}

function cmdShow(m, c, pass) {
  const s = chunkState(m, c);
  if (!s.hs.length) fail(`no such chunk ${c}`);
  const ar = arabicOf(s.hs.map((i) => i[0]));
  console.log(`# chunk ${c}: ${s.hs.length} hadith (n ${s.hs[0][0]} to ${s.hs.at(-1)[0]}), pass ${pass}`);
  for (const i of s.hs) {
    const it = s.ck.items[i[0]] ?? {};
    console.log(`\n### n=${i[0]} (hadith ${i[1]})\nAR: ${plain(ar.get(i[0]))}`);
    if (pass >= 1) console.log(`EN: ${it.en ?? "(missing)"}\nBN: ${it.bn ?? "(missing)"}`);
    if (pass >= 2 && it.r1?.note) console.log(`(review-1 note: ${it.r1.note})`);
  }
}

function cmdApply(m, c, pass, file) {
  const s = chunkState(m, c);
  if (!s.hs.length) fail(`no such chunk ${c}`);
  if (s.complete) fail(`${c} is already complete`);
  if (pass === 1 && s.p0 < s.n) fail("pass 1 needs pass 0 complete for the whole chunk");
  if (pass === 2 && s.p1 < s.n) fail("pass 2 needs pass 1 complete for the whole chunk");
  if (s[`p${pass}`] === s.n) fail(`pass ${pass} is already applied to ${c}`);
  const input = readJson(file);
  const ar = arabicOf(s.hs.map((i) => i[0]));
  const ck = s.ck; const problems = [];
  const want = s.hs.map((i) => String(i[0]));
  const missing = want.filter((n) => !(n in input)), extra = Object.keys(input).filter((n) => !want.includes(n));
  if (missing.length) problems.push(`MISSING ${missing.length} hadith: n=${missing.join(",")}`);
  if (extra.length) problems.push(`not in this chunk: n=${extra.join(",")}`);
  const next = {};
  for (const i of s.hs) {
    const n = String(i[0]), e = input[n]; if (!e) continue;
    const it = JSON.parse(JSON.stringify(ck.items[n] ?? { h: i[4] }));
    if (it.h !== i[4]) problems.push(`n=${n}: the Arabic changed since the manifest`);
    const arabic = plain(ar.get(i[0]));
    if (pass === 0) {
      if (typeof e.en !== "string" || typeof e.bn !== "string") { problems.push(`n=${n}: needs both "en" and "bn" as text`); continue; }
      it.en = e.en.trim(); it.bn = e.bn.trim();
    } else {
      const r = { at: today() };
      for (const f of ["en", "bn"]) {
        const v = e[f];
        if (v === "ok") r[f] = "ok";
        else if (v && typeof v === "object" && typeof v.fixed === "string" && v.fixed.trim() && v.fixed.trim() !== it[f]) {
          (it.hist ??= []).push({ pass, f, was: it[f] }); it[f] = v.fixed.trim(); r[f] = "fixed";
        } else problems.push(`n=${n}: "${f}" must be "ok" or {"fixed": "<a different, corrected text>"}`);
      }
      if (e.note) r.note = String(e.note);
      if (Array.isArray(e.ack)) it.ack = [...new Set([...(it.ack ?? []), ...e.ack])];
      it[`r${pass}`] = r;
    }
    const L = lint(arabic, it.en, it.bn, it.ack ?? []);
    for (const x of L.errors) problems.push(`n=${n}: ${x}`);
    next[n] = it;
  }
  if (problems.length) { console.error(`REFUSED (nothing written): ${problems.length} problem(s)\n` + problems.slice(0, 40).join("\n") + (problems.length > 40 ? `\n... and ${problems.length - 40} more` : "")); process.exit(1); }
  Object.assign(ck.items, next); ck.chunk = c;
  writeJson(chunkPath(c), ck);
  console.log(`${c}: pass ${pass} applied to all ${s.hs.length} hadith`);
}

function cmdFinish(m, c) {
  const s = chunkState(m, c);
  if (!(s.p0 === s.n && s.p1 === s.n && s.p2 === s.n)) fail(`${c} cannot finish: translated ${s.p0}/${s.n}, review-1 ${s.p1}/${s.n}, review-2 ${s.p2}/${s.n}`);
  const probs = checkChunk(m, c, true);
  if (probs.errors.length) fail(`${c} cannot finish:\n` + probs.errors.slice(0, 30).join("\n"));
  s.ck.complete = { at: today(), by: "Claude (translated, then re-read twice); not checked by a scholar" };
  writeJson(chunkPath(c), s.ck);
  console.log(`${c}: COMPLETE (${s.n} hadith, ${probs.warnings.length} warning(s))`);
}

function checkChunk(m, c, forFinish = false) {
  const errors = [], warnings = [];
  const s = chunkState(m, c), ck = s.ck;
  const ar = arabicOf(s.hs.map((i) => i[0]));
  const inChunk = new Set(s.hs.map((i) => String(i[0])));
  for (const n of Object.keys(ck.items)) if (!inChunk.has(n)) errors.push(`${c}: n=${n} is not a hadith of this chunk`);
  for (const i of s.hs) {
    const n = String(i[0]), it = ck.items[n];
    if (!it) { if (ck.complete) errors.push(`${c}: n=${n} has no translation but the chunk is marked complete`); continue; }
    if (it.h !== i[4]) errors.push(`${c}: n=${n} the Arabic has changed since it was translated`);
    const L = lint(plain(ar.get(i[0])), it.en, it.bn, it.ack ?? []);
    for (const x of L.errors) errors.push(`${c}: n=${n}: ${x}`);
    for (const x of L.warnings) warnings.push(`${c}: n=${n}: ${x}`);
    if (ck.complete || forFinish) for (const p of [0, 1, 2]) if (!passDone(it, p)) errors.push(`${c}: n=${n} is missing pass ${p}`);
    if (it.r1 && !passDone(it, 0)) errors.push(`${c}: n=${n} has a review but no translation`);
    if (it.r2 && !it.r1) errors.push(`${c}: n=${n} has review-2 but no review-1`);
  }
  return { errors, warnings };
}

function cmdCheck(m, only) {
  const errors = [], warnings = [];
  // the manifest against the source: every passage of the book is accounted for
  const src = sourcePassages();
  if (src.length !== m.counts.passages) errors.push(`the source has ${src.length} passages but the manifest ${m.counts.passages}`);
  const bySrc = new Map(src.map((p) => [p.n, p]));
  for (const it of m.items) { const p = bySrc.get(it[0]); if (!p) errors.push(`manifest n=${it[0]} is not in the source`); else if (sha(p.text) !== it[4]) errors.push(`n=${it[0]}: the Arabic changed since the manifest`); if (it[2] === "hadith" && !it[3]) errors.push(`n=${it[0]} is a hadith with no chunk`); }
  const inManifest = new Set(m.items.map((i) => i[0]));
  for (const p of src) if (!inManifest.has(p.n)) errors.push(`source n=${p.n} (${p.kind}) is missing from the manifest`);
  const hadithN = m.items.filter((i) => i[2] === "hadith").length;
  if (hadithN !== m.counts.hadith) errors.push(`manifest counts ${m.counts.hadith} hadith but lists ${hadithN}`);
  const chunks = only ? [only] : Array.from({ length: m.counts.chunks }, (_, i) => chunkId(i + 1));
  let started = 0;
  for (const c of chunks) { const r = checkChunk(m, c); errors.push(...r.errors); warnings.push(...r.warnings); if (fs.existsSync(chunkPath(c))) started++; }
  if (fs.existsSync(CHUNKS)) for (const f of fs.readdirSync(CHUNKS)) { const c = f.replace(/\.json$/, ""); if (!m.items.some((i) => i[3] === c)) errors.push(`a chunk file ${f} has no chunk in the manifest`); }
  console.log(`check: ${src.length} passages in the source, ${m.counts.hadith} hadith in ${m.counts.chunks} chunks, ${started} chunk file(s); ${errors.length} error(s), ${warnings.length} warning(s)`);
  for (const w of warnings.slice(0, 15)) console.log("  warn  " + w);
  if (warnings.length > 15) console.log(`  ... ${warnings.length - 15} more warnings`);
  for (const e of errors.slice(0, 40)) console.log("  ERROR " + e);
  if (errors.length > 40) console.log(`  ... ${errors.length - 40} more errors`);
  process.exit(errors.length ? 1 : 0);
}

function cmdPublish(m) {
  // display files ONLY from complete chunks, 500 passages a file like the other translations: translations/musnad-ahmad/<lang>/<k>.json
  const files = new Map(); let n = 0;
  for (let i = 1; i <= m.counts.chunks; i++) {
    const c = chunkId(i), ck = loadChunk(c);
    if (!ck.complete) continue;
    for (const [id, it] of Object.entries(ck.items)) {
      const k = Math.floor(Number(id) / 500);
      for (const lang of ["en", "bn"]) { const key = `${lang}/${k}`; if (!files.has(key)) files.set(key, {}); files.get(key)[id] = it[lang]; }
      n++;
    }
  }
  const dir = process.env.MUSNAD_PUBLISH || path.join(here, "output", "translations", "musnad-ahmad");
  for (const [key, obj] of files) writeJson(path.join(dir, `${key}.json`), obj);
  writeJson(path.join(dir, "summary.json"), { schemaVersion: 1, book: BOOK, hadith: n, source: "Draft translations by Claude (Anthropic), each re-read twice by Claude; NOT checked by a scholar", updated: today() });
  console.log(`publish: ${n} hadith from complete chunks into ${files.size} files`);
}

const [cmd, a, b, d] = process.argv.slice(2);
if (cmd === "manifest") buildManifest();
else {
  const m = loadManifest();
  if (cmd === "status") cmdStatus(m);
  else if (cmd === "next") cmdNext(m, a === undefined ? undefined : Number(a));
  else if (cmd === "show") cmdShow(m, a, b === undefined ? 0 : Number(b));
  else if (cmd === "apply") { if (!a || b === undefined || !d) fail("apply <chunk> <pass> <file.json>"); cmdApply(m, a, Number(b), d); }
  else if (cmd === "finish") cmdFinish(m, a);
  else if (cmd === "check") cmdCheck(m, a);
  else if (cmd === "publish") cmdPublish(m);
  else fail("commands: manifest | status | next [pass] | show <chunk> [pass] | apply <chunk> <pass> <file> | finish <chunk> | check [chunk] | publish");
}
