# The Musnad Ahmad translation job: plan, rules, scale, who reviews (Hadith Lead 17L, 20 Dec 2026)

**The Owner's order (20 Dec 2026):** "I checked those [the 20-hadith pilot], go ahead and start the translation job. Make sure every Hadith's translation is rechecked twice, no 'forget' or 'skipped' is tolerated. Also suggest me who can do a third review." Earlier (19 Dec): route C, sources first, **gaps translated FULL, not partial**.

## What is being made
English and Bangla drafts of **all 26,855 hadith** of Musnad Ahmad (the app's OpenITI text), each **translated, re-read (review 1), re-read again (review 2)**, all marked *draft, not checked by a scholar* until a human has reviewed. The 699 chapter headings of the book are not hadith; they are listed in the manifest as "not translated here" and are their own small job.

## How "nothing is skipped" is enforced (by the tool, not by care)
`tools/hadith-data-pull/musnad-translation.mjs`, proven by `tools/i18n-verify/musnad-translation-pipeline.mjs` (26 checks, 7 of 7 deliberate breaks caught):
- the **manifest** lists every one of the 27,554 passages of the book with its Arabic's hash, and `check` fails if the source and the manifest ever disagree;
- the hadith are cut into **538 chunks of 50**, in the book's order; a step is applied to a **whole chunk or not at all**: one missing hadith, one empty field, refuses the whole file and names the hadith;
- **translate → review 1 → review 2, in that order**; a later step is refused until the earlier one covers the whole chunk; a "fixed" text must really differ; the earlier text is kept in the chunk's history;
- every text is **linted**: empty, Arabic left untranslated in English, "God"/"Lord" (the Owner's Allah/Rabb rule), a short honorific such as (saw), the full *Sallallahu A'laihi Wa Sallam* missing for any صلى الله عليه وسلم in the Arabic, a translation far shorter than its Arabic;
- **`finish`** marks a chunk complete only when all three steps and the lint are clean; **`check`** re-verifies everything (including that the Arabic still matches what was translated) and exits 1 on any hole; **`publish`** writes display files from complete chunks only, so no unreviewed text can reach a reader;
- `status` and `next` show exactly where the job stands.

## The two re-reads are different on purpose
- **Review 1, accuracy:** read the Arabic, then each translation, sentence by sentence; fix wrong words, names, negations, pronouns, numbers.
- **Review 2, completeness and rules:** go from the translation back to the Arabic: does **every** clause, narrator, number, quoted saying and Qur'an verse of the Arabic appear? the Owner's wording rules? Done by a **separate session** that did not write the translation, so it does not simply trust it.
A model re-reading a model's work removes slips and omissions; it does not remove an error both would make. That is what the third review (a person) is for.

## Style (from the pilot the Owner checked)
Allah, Rabb, never God/Lord (God only for ilah); Rasulullah Sallallahu A'laihi Wa Sallam, النبي as Nabi Sallallahu A'laihi Wa Sallam, in full, never (saw)/(সা.); Companions (RA) in English and (র.আ) in Bangla; other prophets "peace be upon him" / (আ.); عز وجل "the Mighty and Majestic"; the chain of narrators as "Chain: A; B; C." (its *haddathana / akhbarana* verbs are summarised, as in the pilot); a Qur'an verse is translated and given its reference; names transliterated. **Two things the pilot did not settle, flagged for the Owner:** the honorific after رحمه الله (the pilot wrote none), and whether the chain's transmission verbs (haddathana, akhbarana, 'an) should be kept word for word.

## Scale, honestly
About 1.58 million Arabic words; 26,855 hadith; two languages; three passes. A first look at one real chunk (the book's first 50, which are long) puts a chunk at roughly **40,000 words-of-output-equivalent for the translation and about as much reading for each re-read**: on the order of **tens of millions of tokens for the whole book**. In practice that is many weeks of sessions at a rate the Owner's plan allows, not a task for one sitting. It is built to be **stopped and resumed at any chunk**; `status` says what is done. Order: the book's own order from hadith 1, unless the Owner names chapters to do first.

## Who can do the third review (suggestion)
No one needs to read all 26,855. A person reviews a **sample** plus every item the machine flags, and the error rate found decides what happens next (fix, widen the sample, or stop).
1. **A hadith-qualified reader of Arabic**, for meaning: a teacher with a specialisation in hadith (*takhassus fi al-hadith*, or an ijazah in hadith) from a madrasah the Owner trusts. This is the person who must see the translation against the Arabic.
2. **A Bangla language reader with Islamic knowledge**, for the Bangla: an alim who writes good Bangla, or an editor from an Islamic publishing house or from the Islamic Foundation Bangladesh's translation and editing staff; they check that it reads as correct, natural Bangla and uses the right Islamic terms.
3. **An English reader with Arabic**, for the English, if the English is to be used publicly: a translator or editor with a hadith background (a publisher's translation team, or a qualified teacher at the madrasah).
4. **The Owner's own Scholars Database** is the first place to look for a name the Owner already trusts.
I would not name a person I cannot verify. The Owner chooses them; I prepare the review sheet (the pilot's table works), the sample (every 25th hadith, plus every hadith review 2 changed, plus every lint warning), and report the error rate by type.

## Where it lives
Data: `tools/hadith-data-pull/output/musnad-translation/` (manifest, one file per chunk). Display files (complete chunks only): `tools/hadith-data-pull/output/translations/musnad-ahmad/<en|bn>/<k>.json`. Showing them in the Books reader is app code, a separate round for the Architect's review, after the first chunks are checked.


## Owner decisions, 25 Dec 2026 (binding on every translator and reviewer)

1. **After رحمه الله:** kept as a transliteration, not translated. English: "Rahimullah" (the Owner's spelling); Bangla: রহিমুল্লাহ।. (The usual spelling is Rahimahullah / রহিমাহুল্লাহ; the Owner is asked to confirm, and until they say otherwise the Owner's spelling stands.) This replaces "may Allah have mercy on him" in c0001 n=22.
2. **The chain of narrators is kept word for word** in both languages: haddathana, akhbarana, 'an and the rest are translated, not summarised ("Chain: A; B; C." is retired). Chunks c0001-c0004 were done the old way and must be redone for the chain before they are finished.
3. **No reader may see any AI translation except the Owner.** Every translation is hidden by default, and the Owner has a tick for each translation (per hadith, in both languages) that allows readers to see it. Nothing in the app may show a translation, and no translation file may be linked from any page, until the Owner ticks it.

### Open: how to really hide them
Files committed to this repository are served by GitHub Pages, so anyone who guesses a file's address can fetch it, even though no page links to it. Hidden in the app is not hidden from the web. Options (the Owner chooses; B needs Firestore Rules, an Owner Control Gate):
- A: keep the translations out of the served site (a private repository or private storage), and publish only ticked ones into the site.
- B: store them in Firestore, readable only by the Owner, with an "approved for readers" field the Owner ticks; the Rules let readers read a translation only when it is ticked.
Until the Owner chooses, the pipeline's `publish` command must not be run.
