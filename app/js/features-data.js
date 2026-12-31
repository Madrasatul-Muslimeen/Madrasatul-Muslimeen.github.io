// The Owner, 27 Dec 2026: "write this explanation for the user under a section titled 'Feature n Functions'" in
// QuranRevival Knowledge. ONE list, read by MSA's app/knowledge.html and by QR's Knowledge page (a tab of its own), so
// the two never say different things. Plain reader-facing English; keep every line true to the screen it describes.
export const FEATURES_TITLE = "Feature n Functions";

export const FEATURES = Object.freeze([
  {
    // The Owner, 1 Jan 2027 (on a picture of the Stumble page): "Explain what it is, how it works. Place in the Knowledge."
    id: "stumble",
    title: "Stumble to Unlock: what it is and how to use it",
    blocks: [
      { h: "What it is" },
      { p: "Stumble to Unlock teaches Qur'anic grammar from the āyah itself. You do not begin with a list of rules. You read an āyah, stop at a word that makes you stumble, and the grammar term for it opens at that moment. A rule met inside an āyah is easier to remember." },
      { h: "Where to find it" },
      { p: "In Quran Study, tap Study at the bottom, then Stumble to Unlock." },
      { h: "Take a lesson" },
      { ul: [
        "Read the āyah first. If you need help, tap Peek at the meaning.",
        "Tap a word that has a dot under it. A dot means there is something to discover there.",
        "Look at the visual clue: the part of the word that matters is coloured.",
        "Read the question and choose an answer. A wrong guess is fine: the term still opens, with its rule.",
        "If the word has another clue, tap Next clue. When every word in the āyah is done, read the whole āyah once more.",
      ] },
      { h: "The buttons at the top" },
      { ul: [
        "🎯 Try first: when it is on, you guess before the answer is shown. When it is off, the term is shown for you to read.",
        "Start again: clears your progress in the lessons and begins from nothing.",
        "Lessons and Lists: the āyah lessons, or the nine grammar topics as lists to study.",
        "The two pull-downs choose the sūrah and the āyah.",
      ] },
      { h: "Sūrahs without a lesson yet" },
      { p: "Lessons are ready for Al-Fātiḥah only. For any other sūrah you see its own āyāt. Tap a word there to open its Word card, with its meaning and grammar, then ← Back to return to the same āyah." },
      { h: "Watch your progress" },
      { ul: [
        "Active Radar and 9-Pillar Mastery show how many terms you have opened in each of the nine topics: parts of speech, person, number, gender, tense, definiteness, case and mood, voice, roots and patterns.",
        "Terms on your radar lists every term you have opened.",
        "Let some time pass makes those terms fade, and Quick recall then asks you about them, so you can check what stayed with you.",
      ] },
      { h: "Good to know" },
      { p: "Your progress stays in this browser, on this device only. It is not saved to your account yet." },
    ],
  },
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
        "One attempt is one press of Learning, Practising, Achieved or Mastered, \"+1 I did it again\", one Mark as read, one saved writing sheet, or one mark put on a word.",
        "Listening is not counted yet; it is planned.",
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
