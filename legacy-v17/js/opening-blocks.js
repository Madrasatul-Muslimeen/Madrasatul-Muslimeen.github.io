// The Aʿūdhu billāh and the Basmalah as BLOCKS at the start of every sūrah (the Owner, 30 Nov 2026: "Enable all Surah reading view to start with
// the same Auju and Basmalah block", "the Mushaf view should have the blocks of Auju and Basm"; demo ticks 1A 2A 3A 4A 5A 5C, draft checked).
// Pure data and two pure helpers; nothing here reads the network or the page, so a sūrah's start never waits on a fetch.
//   - AUDHU_AYAH / BASMALAH_AYAH are shaped like a stored āyah, so the page draws them with the SAME renderer as any āyah (Arabic, the translations
//     chosen, word tiles, roots). `ayah: 0` and `displayAyah: null`: no number is printed, and they never collide with a real āyah's key.
//     The Basmalah is a copy of Al-Fātiḥah 1:1 (its words, roots and counts come from tools/quran-data-pull/output/surahs/surah_001.json), WITHOUT the
//     āyah-end marker that 1:1's Tajweed text ends with: the block is unnumbered, so with Tajweed on it must not look like āyah 1 (Codex P2 on #1823).
//     The Aʿūdhu words, roots and counts: counts are the corpus' own (عوذ 17, شطن 88, رجم 14, اله 2851); the English and Bangla meanings and the
//     Bangla line are drafts the Owner checked on 30 Nov 2026.
//   - Al-Fātiḥah's own āyah 1 IS the Basmalah (shown unnumbered), so there only Aʿūdhu is added; At-Tawbah has no Basmalah, so only Aʿūdhu too.
export const AUDHU_AYAH = {
 "ayah": 0,
 "displayAyah": null,
 "uthmaniText": "أَعُوذُ بِٱللَّهِ مِنَ ٱلشَّيْطَٰنِ ٱلرَّجِيمِ",
 "tajweedText": null,
 "translations": {
  "en": "I seek refuge in Allah from Shayṭān, the accursed.",
  "bn": "আমি বিতাড়িত শয়তান থেকে আল্লাহর কাছে আশ্রয় চাই।"
 },
 "words": [
  {
   "position": 1,
   "arabic": "أَعُوذُ",
   "transliteration": "aʿūdhu",
   "translation": {
    "en": "I seek refuge",
    "bn": "আমি আশ্রয় চাই"
   },
   "morphology": {
    "root": "عوذ",
    "lemma": null,
    "pos": null,
    "rootCount": 17
   }
  },
  {
   "position": 2,
   "arabic": "بِٱللَّهِ",
   "transliteration": "bil-lāhi",
   "translation": {
    "en": "in Allah",
    "bn": "আল্লাহর কাছে"
   },
   "morphology": {
    "root": "اله",
    "lemma": null,
    "pos": null,
    "rootCount": 2851
   }
  },
  {
   "position": 3,
   "arabic": "مِنَ",
   "transliteration": "mina",
   "translation": {
    "en": "from",
    "bn": "থেকে"
   },
   "morphology": {
    "root": null,
    "lemma": null,
    "pos": null,
    "rootCount": 0
   }
  },
  {
   "position": 4,
   "arabic": "ٱلشَّيْطَٰنِ",
   "transliteration": "ash-shayṭāni",
   "translation": {
    "en": "the Shayṭān",
    "bn": "শয়তান"
   },
   "morphology": {
    "root": "شطن",
    "lemma": null,
    "pos": null,
    "rootCount": 88
   }
  },
  {
   "position": 5,
   "arabic": "ٱلرَّجِيمِ",
   "transliteration": "ar-rajīmi",
   "translation": {
    "en": "the accursed",
    "bn": "বিতাড়িত"
   },
   "morphology": {
    "root": "رجم",
    "lemma": null,
    "pos": null,
    "rootCount": 14
   }
  }
 ]
};
export const BASMALAH_AYAH = {
 "ayah": 0,
 "displayAyah": null,
 "uthmaniText": "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
 "tajweedText": "بِسْمِ <tajweed class=ham_wasl>ٱ</tajweed>للَّهِ <tajweed class=ham_wasl>ٱ</tajweed><tajweed class=laam_shamsiyah>ل</tajweed>رَّحْمَ<tajweed class=madda_normal>ـٰ</tajweed>نِ <tajweed class=ham_wasl>ٱ</tajweed><tajweed class=laam_shamsiyah>ل</tajweed>رَّح<tajweed class=madda_permissible>ِي</tajweed>مِ",
 "translations": {
  "en": "In the name of Allah, the Entirely Merciful, the Especially Merciful.",
  "bn": "শুরু করছি আল্লাহর নামে যিনি পরম করুণাময়, অতি দয়ালু।"
 },
 "words": [
  {
   "position": 1,
   "arabic": "بِسْمِ",
   "transliteration": "bis'mi",
   "translation": {
    "en": "In (the) name",
    "bn": "নামে"
   },
   "morphology": {
    "root": "سمو",
    "lemma": "ٱسْم",
    "pos": "Preposition + Noun",
    "rootCount": 381
   }
  },
  {
   "position": 2,
   "arabic": "ٱللَّهِ",
   "transliteration": "l-lahi",
   "translation": {
    "en": "(of) Allah",
    "bn": "আল্লাহ (র)"
   },
   "morphology": {
    "root": "اله",
    "lemma": "ٱللَّه",
    "pos": "Proper Noun",
    "rootCount": 2851
   }
  },
  {
   "position": 3,
   "arabic": "ٱلرَّحْمَـٰنِ",
   "transliteration": "l-raḥmāni",
   "translation": {
    "en": "the Most Gracious",
    "bn": "পরম করুণাময়"
   },
   "morphology": {
    "root": "رحم",
    "lemma": "رَّحْمَٰن",
    "pos": "Determiner + Adjective",
    "rootCount": 339
   }
  },
  {
   "position": 4,
   "arabic": "ٱلرَّحِيمِ",
   "transliteration": "l-raḥīmi",
   "translation": {
    "en": "the Most Merciful",
    "bn": "অসীম দয়ালু"
   },
   "morphology": {
    "root": "رحم",
    "lemma": "رَّحِيم",
    "pos": "Determiner + Adjective",
    "rootCount": 339
   }
  }
 ]
};
/** The Owner, 4 Dec 2026 ("Choice A" for Aʿūdhu's Word card): Aʿūdhu is not an āyah, so none of its words has an occurrence of its own. Each word opens the standard Word card at the FIRST
 *  place the same word (the same letters; vowel marks and case endings aside) is found in the Qur'an, found by reading every sūrah file once (the table is checked against the data in
 *  tools/i18n-verify/opening-word-places.mjs). Existing occurrence keys only: no new key is made. Position → { surah, ayah, position }. */
export const AUDHU_WORD_PLACES = {
  1: { surah: 2, ayah: 67, position: 15 }, // أَعُوذُ  "He said: I seek refuge (aʿūdhu) in Allah ..."
  2: { surah: 2, ayah: 8, position: 6 },   // بِٱللَّهِ
  3: { surah: 2, ayah: 4, position: 8 },   // مِنَ  (the first مِن)
  4: { surah: 2, ayah: 36, position: 2 },  // ٱلشَّيْطَٰنِ  (the first الشيطان)
  5: { surah: 3, ayah: 36, position: 24 }, // ٱلرَّجِيمِ
};
export const AUDHU_AR = AUDHU_AYAH.uthmaniText; // one spelling, the block's own, so the Mushaf line and the block can never differ
export const BASMALAH_AR = BASMALAH_AYAH.uthmaniText;

/** Which blocks open this sūrah, in reading order: ["taawwudh", "basmalah"], or ["taawwudh"] alone for Al-Fātiḥah (its āyah 1 is the Basmalah) and At-Tawbah (none). */
export function openingBlockIds(surahNum) {
  const n = Number(surahNum);
  return n === 1 || n === 9 ? ["taawwudh"] : ["taawwudh", "basmalah"];
}
export function openingBlockAyah(id) {
  return id === "taawwudh" ? AUDHU_AYAH : BASMALAH_AYAH;
}

/**
 * The Mushaf's lines with the opening drawn: after each sūrah banner, the page's own Basmalah line becomes ONE `opening` line holding Aʿūdhu and the
 * Basmalah (side by side where the page is wide, one above the other where it is narrow: CSS decides); where the sūrah has no Basmalah line (Al-Fātiḥah,
 * At-Tawbah) an `opening` line with Aʿūdhu alone is added after the banner. Where the banner ends a page, the next page's first line (its Basmalah)
 * becomes that opening line instead. Pure: returns a new array, never touches `lines`.
 */
export function withOpeningMushafLines(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // The Owner, 27 Dec 2026 (page 453, Surah Sad: "All Surah must have both Auju n Bism in the beginning, except Surah Tawbah, as it is in ONE AYAH view"):
    // in 18 sūrahs (4, 10, 22, 23, 24, 26, 27, 32, 33, 37, 38, 45, 47, 53, 60, 64, 65, 80) the banner is the LAST line of one page and the Basmalah
    // the FIRST line of the next, so the next page drew a bare Basmalah and the Aʿūdhu went to a 16th line under the banner. Now that Basmalah, a page
    // start with no banner before it, becomes the same ONE opening line (Aʿūdhu and the Basmalah), for the sūrah of the āyah that follows it.
    if (line?.type === "basmallah" && lines[i - 1]?.type !== "surah_name") {
      const loc = lines.slice(i + 1).find((l) => l?.words?.length)?.words[0]?.loc;
      const surah = loc ? String(loc).split(":")[0] : undefined;
      if (surah) { out.push({ type: "opening", audhu: true, basmalah: true, surah }); continue; }
    }
    if (line?.type !== "surah_name") { out.push(line); continue; }
    out.push(line);
    const next = lines[i + 1];
    if (next?.type === "basmallah") { out.push({ type: "opening", audhu: true, basmalah: true, surah: line.surah }); i++; }
    else if (!next && Number(line.surah) !== 1 && Number(line.surah) !== 9) continue; // the banner ends the page: its opening line starts the next page (above)
    else out.push({ type: "opening", audhu: true, basmalah: false, surah: line.surah });
  }
  return out;
}
