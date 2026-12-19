#!/usr/bin/env python3
"""Hadith word dictionary, step 2 (the Owner, 19 Dec 2026). BUILD-TIME ONLY: runs on the build machine, never in the app.
README.
  pip install camel-tools && camel_data -i morphology-db-msa-r13 && camel_data -i disambig-mle-calima-msa-r13
  (CAMeL Tools: MIT code; calima-msa-r13 is GPL-2, fine at build time because no part of it ships. The same tool and licence
   position as dua-word-grammar.py.)
  Usage (repository root, after hadith-dictionary-forms.mjs):  python3 tools/hadith-data-pull/hadith-dictionary-build.py
For each of the commonest Qur'an-rootless hadith word forms (output/hadith-words/dictionary-forms.json) it keeps the analyser's
best analysis for the form ALONE (no sentence context, so it can be wrong: the card says it is a computer's suggestion) and
writes output/hadith-words/dictionary.json = { schemaVersion: 1, tool, count, entries: { "<form>": [lemma, root, pos, gloss, alt] } }
  lemma = the dictionary form with vowels; root = letters joined by '.', or "" when the tool gives none; pos = part of speech;
  gloss = the tool's English gloss, trimmed; alt = how many OTHER roots the form could also have (0 = unambiguous).
"""
import json, re
from pathlib import Path
from camel_tools.morphology.database import MorphologyDB
from camel_tools.morphology.analyzer import Analyzer
from camel_tools.disambig.mle import MLEDisambiguator

OUT = Path(__file__).resolve().parent / "output" / "hadith-words"
forms = json.loads((OUT / "dictionary-forms.json").read_text(encoding="utf8"))["forms"]
db = MorphologyDB.builtin_db("calima-msa-r13")
mle = MLEDisambiguator(Analyzer(db))
words = [f for f, _ in forms]
entries = {}
for w, d in zip(words, mle.disambiguate(words)):
    if not d.analyses:
        continue
    best = d.analyses[0].analysis
    roots = {a.analysis.get("root") for a in d.analyses if a.analysis.get("root")}
    root = best.get("root") or ""
    if not root or "NTWS" in root or root in ("N/A",):
        root = ""
    gloss = (best.get("gloss") or "").replace("_", " ")
    gloss = re.sub(r"\s+", " ", gloss).strip()
    entries[w] = [best.get("lex") or "", root.replace("#", "").strip("."), best.get("pos") or "", gloss, max(0, len(roots) - 1)]
(OUT / "dictionary.json").write_text(json.dumps({"schemaVersion": 1, "tool": "CAMeL Tools calima-msa-r13 (MLE)", "count": len(entries), "entries": entries}, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
rooted = sum(1 for e in entries.values() if e[1])
print(f"{len(entries)} of {len(words)} forms analysed; {rooted} with a root; {sum(1 for e in entries.values() if e[4] == 0)} unambiguous")
