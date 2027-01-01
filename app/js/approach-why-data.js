// The Owner's references for "Why this approach?" (2 Jan 2027, docs/reports/2027-01-02-ac-why-this-approach-owner-brief.md).
// Only references, never text: approach-why.js draws each from the app's own Qur'an and Hadith files. The one exception is a
// narration that is not in the app's Hadith library, kept in the Owner's own Arabic and English (no Bangla was given).

const q = (s, a, b = a) => Object.freeze({ t: "q", s, a, b });

// The Owner's 16 ways, by the app's catalogue template id. Approaches the Owner did not name have none (the Admin can add).
export const DEFAULT_WHY = Object.freeze({
  approach_01: [q(73, 4)], approach_02: [q(29, 49)], approach_03: [q(54, 17)], approach_05: [q(96, 4)], approach_06: [q(12, 2)],
  approach_07: [q(7, 204)], approach_08: [q(50, 37)], approach_09: [q(40, 60)],
  approach_10: [q(96, 3, 5), Object.freeze({
    t: "x", ar: "قَيِّدُوا الْعِلْمَ بِالْكِتَابِ", en: "Bind knowledge by writing it down.", bn: "",
    ref: "Al-Hakim, Al-Mustadrak (1/106); al-Khatib al-Baghdadi, Taqyid al-'Ilm; graded Sahih by al-Albani, Sahih al-Jami' (No. 4434)",
  })],
  approach_11: [q(17, 82)], approach_12: [q(80, 13, 16)], approach_13: [q(12, 111)], approach_17: [q(7, 180)], approach_21: [q(47, 24)],
  approach_27: [Object.freeze({ t: "h", book: "muslim", n: 2699 })],
  approach_30: [Object.freeze({ t: "h", book: "bukhari", n: 5027 })],
});

