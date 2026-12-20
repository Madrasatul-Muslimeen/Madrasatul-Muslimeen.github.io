# Hadith Lead 17L, 20 Dec 2026: Bangla strings for the Owner's check, and where the three PRs stand

The Master Architect asked for the new Bangla strings to be listed for the Owner's Bangla check. These are drafts by Claude; the `// ?` convention in `bn.js` marks unchecked ones. **Please read each Bangla line and correct it.**

## New with #2030 (Words on Books-reader hadith)
| English | Bangla (draft) |
|---|---|
| No meaning is listed for this word yet. Nothing is guessed here. | এই শব্দের কোনো অর্থ এখনও তালিকাভুক্ত নেই। এখানে কিছু অনুমান করা হয়নি। |
| Meaning in this passage | এই অনুচ্ছেদে অর্থ |
| Same word in this passage | এই অনুচ্ছেদে একই শব্দ |
| ← Back to the passage | ← অনুচ্ছেদে ফিরে যান |

("Passage" is used because a book passage in the sequentially numbered books, e.g. Muslim, can be a paragraph rather than one whole hadith.)

## New with #2033 (Hadith word dictionary)
| English | Bangla (draft) |
|---|---|
| A computer's suggestion (CAMeL Tools), not checked by a scholar. | কম্পিউটারের অনুমান (CAMeL Tools), কোনো আলেম যাচাই করেননি। |
| Other words in the dictionary with this root | এই ধাতুর অভিধানের অন্য শব্দ |
| Dictionary form | অভিধানের রূপ |
| The word dictionary could not be loaded. Check the connection and open this word again. | শব্দ-অভিধান খোলা যায়নি। সংযোগ দেখে নিন এবং শব্দটি আবার খুলুন। |
| the part-of-speech names shown beside a dictionary form: noun বিশেষ্য, name নাম, number সংখ্যা, adjective বিশেষণ, verb ক্রিয়া, adverb ক্রিয়াবিশেষণ, preposition পূর্বসর্গ, pronoun সর্বনাম, particle অব্যয়, other অন্যান্য | (some of these words already existed in `bn.js`) |

## Where the three PRs stand (20 Dec 2026, about 08:00 UTC)
Merge order: **#2030, #2033, #2039**. The Architect who reviewed #2030 clean (96/0) has handed over; #2030 then changed (passage wording, `from=passage-<n>` so QR's pill says a plain "Back", the 3 keys above), so it needs a re-review by the new Architect. All three are ready, CI green, Codex clean on the latest commits except where Codex failed to run (no finding). Each branch already contains the one before it, merged and conflict-resolved, so they should merge in order without further work.

- #2030 `claude/hadith-words-on-books`: books-words suite 102/0, 8 of 8 mutations caught.
- #2033 `claude/hadith-word-dictionary`: dictionary suite 22/0, 5 of 5 mutations; 4,441 entries, 3,258 with a root; every dictionary line labelled a computer's suggestion.
- #2039 `claude/hadith-book-word-marks`: books-words suite 110/0, 9 of 9 mutations; marks on the words of Musnad Ahmad (`musnad-ahmad`) and Saheeh Bukhari (`saheeh-bukhari`); the Owner's own words verified by the previous Architect (events c698d1bf-198e-8de6-94c5-a0b7d7cfdd33, 28ef9b4d-bb52-806c-9104-c8a760f56efa).

**Still to do (not started):** teacher's Monitor view for the book-word marks (`keys-teacher-view.js` reads only `hadeethenc`); asked the Owner, no answer yet.
