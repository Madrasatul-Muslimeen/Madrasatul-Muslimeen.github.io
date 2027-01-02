// The Owner's references for "Why this approach?" (2 Jan 2027, docs/reports/2027-01-02-ac-why-this-approach-owner-brief.md).
// Only references, never text: approach-why.js draws each from the app's own Qur'an and Hadith files. The one exception is a
// narration that is not in the app's Hadith library, kept in the Owner's own Arabic and English (no Bangla was given).

const q = (s, a, b = a) => Object.freeze({ t: "q", s, a, b });

// The Owner's 16 ways, by the app's catalogue template id. Approaches the Owner did not name have none (the Admin can add).
export const DEFAULT_WHY = Object.freeze({
  approach_01: [q(73, 4), q(17, 78)], approach_02: [q(29, 49)], approach_03: [q(54, 17)], approach_05: [q(96, 4)], approach_06: [q(12, 2)],
  approach_07: [q(7, 204)], approach_08: [q(50, 37)], approach_09: [q(40, 60)],
  approach_10: [q(96, 3, 5), Object.freeze({
    t: "x", ar: "قَيِّدُوا الْعِلْمَ بِالْكِتَابِ", en: "Bind knowledge by writing it down.", bn: "",
    ref: "Al-Hakim, Al-Mustadrak (1/106); al-Khatib al-Baghdadi, Taqyid al-'Ilm; graded Sahih by al-Albani, Sahih al-Jami' (No. 4434)",
  })],
  approach_11: [q(17, 82)], approach_12: [q(80, 13, 16)], approach_13: [q(12, 111)], approach_17: [q(7, 180)], approach_21: [q(47, 24)],
  approach_27: [Object.freeze({ t: "h", book: "muslim", n: 2699 })],
  approach_30: [Object.freeze({ t: "h", book: "bukhari", n: 5027 })],
});


// The Owner's own words for an Approach (3 Jan 2027, "Approach 01.01"), kept letter for letter. No Bangla was given, so none is shown.
const words = (en) => Object.freeze({ en, bn: "" });
export const DEFAULT_TEXTS = Object.freeze({
  approach_01: Object.freeze({
    basis: words("The basis: The Wahee, the Ayat, the statement and the instruction from our Rabb that prompted us to take this approach to His Ayat, to His Wahee, the Quran and the Hadith:"),
    says: words("Recite with proper measure.\nRecite at Fajr."),
    about: words("Reciting the Quran properly, trying to make it as perfect as possible, increasing the perfection every day and reciting at Fajr, within the Fajr time, before sunrise."),
    how: words("Learn the recitation with Tajweed rules in as many ways as possible:\n(1) Learn directly from a knowledgeable, skilled and experienced Ustaj, then practice it, and listen to the best reciters.\n(2) Through listening: We found one of the best teachers for learning Tajweed through listening is Abdullah Ali Basfar, Rahimahuallah!\n(3) Through reciting to someone else. Reciting to your brother, sister, parent, relatives, friends, or any Muslim brothers in the Masjid helps you bond through the Quran\u2014the best bonding, Bi-Iznillah!\n(4) 'Learning Deen On-the-Go': You can plan or make it a lifetime program to recite at least ONE PAGE at Fajr time."),
  }),
});
