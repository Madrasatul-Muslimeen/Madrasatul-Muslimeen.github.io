# Rule for the Hadith Study module: how a translation names Allah, His Rabb-ship and the Prophet

**Given by the Owner on 8 Nov 2026 (about 1:45 am Sydney, in the MSA Hadith Lead session), in their own words:**

> "Always translate RABB as RABB, never as Lord. Allah as Allah, never as God, only Ilaha can be translated as God.
> Mentioning prophet as Rasulullah Sallallahu A'laihi Wa Sallam. Rule for HADITH STUDY MODULE."

It joins the Owner's earlier rule `saw128` (28 Oct 2026): in English, after "Rasulullah" always write "Sallallahu A'laihi Wa Sallam".

## The rule, in four lines

1. **Rabb** stays **Rabb**. Never "Lord". ("my Rabb", "Rabb of the worlds".)
2. **Allah** stays **Allah**. Never "God".
3. **Ilah / Ilaha** is the only word that may be translated "God" ("There is no god but Allah" renders La ilaha illa Allah).
4. When the text means our Prophet, write **Rasulullah Sallallahu A'laihi Wa Sallam**, not "the Prophet" or "the Messenger of Allah".

## What it binds

- **Everything the Hadith module writes itself**: buttons, notes, labels, demos, explanations, help text, in English and Bangla. Checked 8 Nov 2026: `app/js/hadith-*.js`, `app/js/dua-*.js` and `app/hadith-*.html` contain no "Lord" or "God" and no "the Prophet" label.
- **Demos** shown to the Owner (the first colour demo wrote "my Lord"; fixed in v1.02).

## What it does NOT yet reach, and is a decision, not a quiet edit

The translations the app displays are **sourced text** (HadeethEnc, and the English folds of the Arabic books). They are shown exactly as sourced (the `saw128` carve-out for quoted sources). Counted on 8 Nov 2026 in HadeethEnc's English (2,328 hadith): **"Lord" 776 times, "God" 22, "Prophet" 6,078, "Messenger of Allah" 3,391.**

Making those follow the rule means changing what a reader sees of a source's words. A blind find-and-replace is unsafe: "the Prophet" can name another prophet (Musa, Ibrahim); "Lord" and "God" sometimes translate a different Arabic word; a reader may need the sourced wording to check against the source.

**Proposed way, for the Owner to approve before anything is built:** a display-time fold (like the Bangla chapter fold, `standardTranslationFolds`), never an edit of the data files:
- Rabb and Allah: replace only where the Arabic of the same hadith has رب or الله, and keep "God" where the Arabic has إله.
- The Prophet: replace only when the sentence's narrator or speaker is our Prophet (the Arabic has النبي or رسول الله), and leave another prophet's name alone.
- A small "as sourced" toggle on the card, so the original wording is always one tap away.
- A check that counts every "Lord" and "God" left on a card against the Arabic, with a mutation that restores each.

## 13 Dec 2026: every form of the title, and "lord" in small letters (v16.42)

The Owner, 13 Dec 2026, for every Hadith book: "'Apostle of Allah' replace by 'Rasulullah Sallallahu A'laihi Wa Sallam' and 'Lord' be replaced by 'Rabb'", then "Yes, change only where it means Allah. Yes, All forms." and that a salutation already after the title is dropped so it is not said twice.

Built in the same display-time fold (`app/js/hadith-terms.js`), still never an edit of the data files, still behind the "As sourced" switch:
- Every form of the title, in any case: "the apostle of Allah", "Allah's Apostle", "Messenger of Allah", "Allah's Messenger's" (the possessive kept), "Prophet of Allah", and a call to him, which is now the full formula too ("O Rasulullah Sallallahu A'laihi Wa Sallam"). The salutation after it goes, in every spelling the sources use: (ﷺ), [SAW], (s.a.w), (SWAS), (pbuh), (may peace be upon him) and its typos, Malik's ", may Allah bless him and grant him peace,".
- Left as sourced: "a/an messenger of Allah", the title said to another prophet ("O Moses! You are Allah's Messenger", the intercession hadith), and about 20 source typos whose bracket never closes.
- "lord" in small letters is folded like "Lord" (same Arabic test). A lord that is a person stays, checked by hand over the eight books: "our lord (sayyid)" and "the lord is Allah" (Abu Dawud 4806), the hadith that forbid a slave calling his master "my lord" (Abu Dawud 4975, Bukhari 2552, Muslim 5875-5877), "I am Thine Lord" (Muslim 6960) and "Jesus is her Lord" (Bukhari 5285). Plural "lords" stays.

## 2 Jan 2027: titles that say themselves (v18.34)

The Owner, asked whether older Hadith books should use the full title: "change, yes". The fold no longer needs the Arabic where the English itself says whom it means: a salutation after the title ((ﷺ), [SAW], "may peace be upon him"), "the Holy Prophet", or "Messenger / Apostle / Prophet of Allah". "Allaah" is read as "Allah". Still left as sourced: another prophet, "a Prophet", "Allah and His Messenger", a bare "the Prophet" with no salutation and no Prophet word in the Arabic. On the eight books: 58,000+ titles, 1,350 left.

## Companions' honorific (the Owner, 19 Dec 2026)

When a translation names a Companion, write **(RA)** after the name in English and **(র.আ)** in Bangla. And the Arabic النبي is written **Nabi Sallallahu A'laihi Wa Sallam** (confirmed in the Musnad translation pilot, `docs/reports/2026-12-19-musnad-translation-pilot.md`). These bind the translations the Hadith module writes (drafts and pilots); sourced translations stay as sourced.
