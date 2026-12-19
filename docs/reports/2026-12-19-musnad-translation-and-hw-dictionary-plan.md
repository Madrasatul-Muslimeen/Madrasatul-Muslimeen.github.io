# Musnad Ahmad translation, and the Hadith word dictionary: plan (Hadith Lead 17L, 19 Dec 2026)

**Owner's answers (19 Dec):** translation route **C** (sources first, free or not; the Owner decides what to take; gaps translated FULL, never partial); Hadith word dictionary: **yes**.

## A. Musnad Ahmad translation: what exists (searched 19 Dec; unverified claims marked)
- Our free source (fawazahmed0 hadith-api@1) holds 10 editions only: abudawud, bukhari, dehlawi, ibnmajah, malik, muslim, nasai, nawawi, qudsi, tirmidhi. **No Musnad.** (Checked from editions.json.)
- English, paid: Darussalam "English Translation of Musnad Imam Ahmad bin Hanbal" (print, 6 volumes, ~hadith 1-9344 so far; team led by Dr Muhammad Mustafa Azami; the set is not complete for all ~27,000). Print only; no licence to put it in the app.
- English, free: sunnah.com/ahmad (Nasir Khattab); the search snippet said ~4% complete. Unverified; no stated licence for reuse.
- Bangla: hadithbd.com has some Musnad PDFs (Bangladesh Islamic Centre); the Islamic Foundation published only a 2-volume thematic selection; a full Bangla translation is reported as under way. Not complete.
- Arabic: the app already holds it (OpenITI, 26,855 hadith).
- **Finding: no complete translation exists anywhere, free or paid.** So full coverage needs gap translation.

## B. Plan (nothing built; the Owner decides each step)
1. **Verify and list** (me, no building): open sunnah.com/ahmad, hadithbd.com and Darussalam's pages; record exact coverage (which hadith numbers), licence/terms, and whether any can be used in the app. Report a table to the Owner.
2. **Owner chooses** which sources to take (and any to buy/ask permission for). Reuse follows hadith-translation-terms-rule.md and credits on every card.
3. **Gap translation, FULL**: once the covered range is known, I translate every uncovered Musnad hadith (English and Bangla) under the Owner's rule (Rabb, Allah, Rasulullah Sallallahu A'laihi Wa Sallam), each labelled "draft, not checked by a scholar", in chapter-sized batches, saved as data files like output/translations (one chunk per 500). It is ~27,000 hadith x 2 languages: a long, many-session job. The Owner should know the usage cost; I recommend English first, then Bangla, in the order of the book's chapters, with the Owner able to stop at any time.
4. **Show in the app**: the Books reader already folds a translation under the Arabic; Musnad gets its own edition entry, source named on each card, drafts marked.

## C. Hadith word dictionary (yes; the Dua words are the pattern)
1. Inventory: which Arabic words of the 15 OpenITI books have no Qur'an root (count, by frequency).
2. Roots/families/forms: derive from the Qur'an root data where the word matches; for the rest use a free Arabic morphology source (checked for licence first), as dua-word-grammar.py and dua-wiktionary.mjs did.
3. Meanings: Wiktionary via kaikki.org, shown as "suggested, to be checked".
4. Output: one lazy-loaded data file; the Hadith Word Card's Root, Family and Forms levels read it; every card says it is a draft.
5. Marks on book-hadith words wait on the Owner's key-shape choice (`hadithword:<book>:<number>:<place>`?).

## D. Dictionary step 1 done: the inventory (measured 19 Dec, all 15 OpenITI books, same tokeniser and Qur'an-root lookup the app uses)
- 4,743,165 words in all (Musnad Ahmad alone 1,580,305). 98,347 distinct forms.
- Only about 40% of words have a Qur'an root (36% to 45% per book). **About 60% (2,866,669 words, 78,258 distinct forms) open the Hadith Word Card with no root.**
- It is a short list in practice: the commonest 5,000 of those forms cover 89.7% of those words, 20,000 cover 96.0%, 50,000 cover 99.0%.
- So the dictionary can start with the top ~5,000 forms (about 90% of hadith words) and grow in steps.
