// PCF MSA J106 n106m (the Owner: "A, Draft them in stages", 13 Dec 2026): lists a book's sub-chapter (bab) titles that
// sit INSIDE its chapter files (the `paths` of each shard), one line each: "<chapter id>:<p>|<Arabic title>".
// <p> is the chapter's own path index exactly as the app builds it (loadOpenitiChapter: each shard's paths are
// concatenated in shardFiles order and offset), so a draft name keyed "ch-N:p" lands on the bab row the reader sees.
// Only paths deeper than one heading are babs (a one-heading path is the chapter itself, as chapterBabs() reads it).
// Usage, from the repository root: node tools/hadith-data-pull/list-bab-titles.mjs <versionUri>
import fs from "node:fs";
const uri = process.argv[2];
if (!uri) throw new Error("usage: list-bab-titles.mjs <versionUri>");
const dir = `tools/hadith-data-pull/output/openiti-release/split/${uri}`;
const index = JSON.parse(fs.readFileSync(`${dir}/index.json`, "utf8"));
const out = [];
for (const c of index.chapters) {
  const paths = [];
  for (const f of c.shardFiles) paths.push(...JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8")).paths);
  const used = new Set();
  let off = 0;
  for (const f of c.shardFiles) {
    const s = JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"));
    for (const h of s.hadiths) used.add(h.p + off);
    off += s.paths.length;
  }
  paths.forEach((p, i) => { if (p.length > 1 && used.has(i)) out.push(`${c.id}:${i}|${String(p[p.length - 1]).replace(/\s+/g, " ").trim()}`); });
}
process.stdout.write(out.join("\n") + "\n");
