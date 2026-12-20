#!/usr/bin/env python3
"""Hadith word dictionary, step 2 (the Owner, 19 Dec 2026). BUILD-TIME ONLY: runs on the build machine, never in the app.
README.
  pip install camel-tools && camel_data -i morphology-db-msa-r13 && camel_data -i disambig-mle-calima-msa-r13
  (CAMeL Tools: MIT code; calima-msa-r13 is GPL-2, fine at build time because no part of it ships. The same tool and licence
   position as dua-word-grammar.py.)
  Usage (repository root, after hadith-dictionary-forms.mjs):  python3 tools/hadith-data-pull/hadith-dictionary-build.py
For each of the commonest Qur'an-rootless hadith word forms (output/hadith-words/dictionary-forms.json) it keeps the analyser's
best analysis for the form ALONE (each form is disambiguated on its own, never as part of a list; no sentence context, so it can still be wrong: the card says it is a computer's suggestion) and
writes output/hadith-words/dictionary.json = { schemaVersion: 1, tool, count, entries: { "<form>": [lemma, root, pos, gloss] } }
  lemma = the dictionary form with vowels; root = letters joined by '.', a weak-letter placeholder filled from the dictionary form where exactly one letter fits, or "" when the tool gives none or it cannot be resolved; pos = part of speech;
  gloss = the tool's English gloss, trimmed.
"""
import json, re
from pathlib import Path
from camel_tools.morphology.database import MorphologyDB
from camel_tools.morphology.analyzer import Analyzer
from camel_tools.disambig.mle import MLEDisambiguator


# The weak letters a "#" may be filled with (same rule as dua-word-grammar.py::clean_root). Not alif: in a hollow verb the alif stands
# for و or ي, so a root read from it would be wrong; such a root is left out.
WEAK = set("ويىأإءئؤ")
MARKS = re.compile(r"[\u064B-\u0652\u0670]")


def clean_root(root, lemma=""):
    """CAMeL writes a root as "ف.#.ض": "#" stands for a weak letter. It is filled back from the dictionary form when that form holds
    exactly one weak letter between the root's other letters; otherwise the root is left out rather than guessed. NTWS (a foreign
    stem), Latin tags and anything under three letters give no root."""
    parts = [x for x in (root or "").split(".") if x]
    if len(parts) < 3 or any(re.search(r"[A-Za-z]", x) for x in parts):
        return ""
    if "#" not in parts:
        return "".join(parts)
    letters = MARKS.sub("", lemma or "")
    pattern = "".join("([" + "".join(sorted(WEAK)) + "])" if x == "#" else re.escape(x) for x in parts)
    found = [m for m in re.finditer(pattern, letters)]
    if len(found) != 1:
        return ""
    groups = iter(found[0].groups())
    return "".join(next(groups).replace("ى", "ي").replace("أ", "ء").replace("إ", "ء").replace("آ", "ء").replace("ئ", "ء").replace("ؤ", "ء") if x == "#" else x for x in parts)

OUT = Path(__file__).resolve().parent / "output" / "hadith-words"
forms = json.loads((OUT / "dictionary-forms.json").read_text(encoding="utf8"))["forms"]
db = MorphologyDB.builtin_db("calima-msa-r13")
mle = MLEDisambiguator.pretrained("calima-msa-r13")  # the pretrained model, as dua-word-grammar.py loads it
words = [f for f, _ in forms]
entries = {}
skipped = 0
for w in words:
    d = mle.disambiguate([w])[0]  # each form alone, never as part of a list
    if not d.analyses:
        continue
    best = d.analyses[0].analysis
    # Refuse a non-analysis and a foreign stem, as dua-word-grammar.py does: "backoff" is no analysis at all (the word echoed back,
    # gloss NO_ANALYSIS), and a root of NTWS means a foreign stem that gave nonsense ("والجات" -> "the GATT"). Unlike the Dua words
    # this list is NORMALISED text (ى folded to ي, hamza seats to alef), so CAMeL's "spvar" (spelling variant) source is the
    # EXPECTED answer for a correct word (علي -> عَلَى, صلي -> صَلَّى), and dropping it would drop 381 of the commonest 1,500 forms.
    if best.get("source") == "backoff" or "NTWS" in (best.get("root") or "") or best.get("gloss") == "NO_ANALYSIS":
        skipped += 1
        continue
    lemma = re.sub(r"_\d+$", "", best.get("lex") or "")
    if not lemma:
        skipped += 1
        continue
    root = clean_root(best.get("root"), lemma)
    gloss = (best.get("gloss") or "").replace("_", " ")
    gloss = re.sub(r"\s+", " ", gloss).strip()
    entries[w] = [lemma, ".".join(root), best.get("pos") or "", gloss]
(OUT / "dictionary.json").write_text(json.dumps({"schemaVersion": 1, "tool": "CAMeL Tools calima-msa-r13 (MLE)", "count": len(entries), "entries": entries}, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
rooted = sum(1 for e in entries.values() if e[1])
print(f"{len(entries)} of {len(words)} forms analysed ({skipped} refused: no analysis or a foreign stem); {rooted} with a root")
