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
]);

/** The section, built with DOM nodes (text only, never markup). `el(tag, props, kids)` is the page's own maker. */
export function featuresNodes(el) {
  return FEATURES.map((f) => el("section", { class: "kn-item", id: `feature-${f.id}` }, [
    el("h3", { text: f.title }),
    ...f.blocks.map((b) => (b.h ? el("h4", { text: b.h }) : b.ul ? el("ul", {}, b.ul.map((s) => el("li", { text: s }))) : el("p", { text: b.p }))),
  ]));
}
