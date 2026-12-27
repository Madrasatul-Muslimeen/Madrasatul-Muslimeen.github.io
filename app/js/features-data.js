// The Owner, 27 Dec 2026: "write this explanation for the user under a section titled 'Feature n Functions'" in
// QuranRevival Knowledge. ONE list, read by MSA's app/knowledge.html and by QR's Knowledge page (a tab of its own), so
// the two never say different things. Plain reader-facing English; keep every line true to the screen it describes.
export const FEATURES_TITLE = "Feature n Functions";

export const FEATURES = Object.freeze([
  {
    id: "mark-as-read",
    title: "✓ Mark as read",
    blocks: [
      { p: "Mark as read records that you read what is on screen today. It does not say you have learnt or mastered it. It is in the ⋮ menu of the Read view." },
      { h: "What it does" },
      { ul: [
        "It saves one reading entry for you, for the āyah, range, sūrah, rukū' or page on screen. It does not work for a juz or ḥizb.",
        "If a translation is showing, it counts as Reading (with Meaning). If not, it counts as Reading (with Tajweed).",
        "A second tap on the same day only says it is already recorded.",
        "The entries show in Monitor's weekly study activity, under Reading.",
      ] },
      { h: "Why it is there" },
      { p: "Opening a page does not prove anyone read it, so the app counts a reading only when you say so. A teacher or parent gets an honest weekly record." },
      { h: "Not the same as Record Your Progress" },
      { ul: [
        "Mark as read: \"I read this today\" (a daily log).",
        "Record Your Progress: \"where I stand with this\" (Learning, Practising, Achieved, Mastered).",
      ] },
    ],
  },
  {
    id: "attempts-background",
    title: "Counting attempts, and the thought behind it",
    blocks: [
      { p: "Attempts at an Approach are counted, each with its date. Still planned: cards for a page, rukū', ḥizb and sūrah, and weekly and monthly reports." },
      { h: "The thought" },
      { p: "The small squares on the Āyah card show where each Approach stands, but not which Approach is which, or how many times you have tried it. Learning and Practising are attempts too, yet the app keeps only the latest one. Study is repetition, and the repetition is worth seeing." },
      { h: "The idea" },
      { ul: [
        "Count every attempt at an Approach, on a word and on an āyah, and keep its date.",
        "Show the number on the Approach, Word and Āyah cards.",
        "Add it up by date in the weekly and monthly reports (planned).",
      ] },
      { h: "The rules" },
      { ul: [
        "One attempt is one press of Learning, Practising, Achieved or Mastered, \"+1 I did it again\", one Mark as read, one saved writing sheet, one mark put on a word, or one āyah listened to the end.",
        "Listening counts once for each āyah in a day; a stopped or skipped āyah does not count.",
        "The same thing pressed again within 10 minutes counts once.",
        "Clearing a status is not an attempt, and nothing is deleted.",
        "A count never changes a status by itself: many attempts do not make something Achieved.",
        "Counting started from the day it was built.",
      ] },
    ],
  },
]);

/** The section, built with DOM nodes (text only, never markup). `el(tag, props, kids)` is the page's own maker. */
export function featuresNodes(el) {
  return FEATURES.map((f) => el("section", { class: "kn-item", id: `feature-${f.id}` }, [
    el("h3", { text: f.title }),
    ...f.blocks.map((b) => (b.h ? el("h4", { text: b.h }) : b.ul ? el("ul", {}, b.ul.map((s) => el("li", { text: s }))) : el("p", { text: b.p }))),
  ]));
}
