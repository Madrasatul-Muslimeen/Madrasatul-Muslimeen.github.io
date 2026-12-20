// Hadith word dictionary, step 1 (the Owner, 19 Dec 2026: "HW Dict: yes"). BUILD-TIME ONLY.
// Lists the commonest Arabic word forms of the 15 OpenITI books that have NO root in the Qur'an (the words that open the Hadith Word
// Card with nothing at Root, Family and Forms), counted with the app's own tokeniser and Qur'an-root lookup.
// Usage (repository root):  node tools/hadith-data-pull/hadith-dictionary-forms.mjs [top=5000]
// Writes output/hadith-words/dictionary-forms.json = { top, total, forms: [[form, count], ...] }  (a working file for the next step).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tokeniseHadith, quranRootOf } from "../../app/js/hadith-words.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, "output", "hadith-words");
const top = Number(process.argv[2] ?? 5000);
const values = JSON.parse(fs.readFileSync(path.join(OUT, "quran-forms.json"), "utf8")).values;
const split = path.join(here, "output", "openiti-release", "split");
const count = new Map(); let total = 0, noRoot = 0;
for (const b of fs.readdirSync(split).filter((x) => x.endsWith("-ara1")))
  for (const f of fs.readdirSync(path.join(split, b)).filter((x) => /^ch-.*\.json$/.test(x)))
    for (const p of JSON.parse(fs.readFileSync(path.join(split, b, f), "utf8")).hadiths ?? [])
      for (const tok of tokeniseHadith(p.text ?? "")) {
        total++;
        if (!quranRootOf(values, tok.norm)) { noRoot++; count.set(tok.norm, (count.get(tok.norm) ?? 0) + 1); }
      }
const forms = [...count].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, top);
fs.writeFileSync(path.join(OUT, "dictionary-forms.json"), JSON.stringify({ top, total, noRoot, distinct: count.size, forms }));
const cover = forms.reduce((s, [, n]) => s + n, 0);
console.log(`${total} words, ${noRoot} without a Qur'an root, ${count.size} distinct; top ${forms.length} cover ${(100 * cover / noRoot).toFixed(1)}%`);
