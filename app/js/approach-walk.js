// The Approach Walk (the Owner, 3 Dec 2026, "4.A build the full step-by-step walk"; demo https://claude.ai/artifact/STvswEaEVgkNcDbX6U93s9).
// Taking an Approach on the unit on screen walks the reader through ONE Approach in order: the QUESTION it answers, the WAYS (steps) to study it,
// the CHECK ("did you answer the question?"), then RECORD their stage. Pure content and arithmetic: no page, no network, no storage, so it can be
// checked on its own. The page (quranrevival.html, openApproachWalk) draws it and records through the same call the Track card uses.
// Content is the demo's, for the six reading Approaches of Section 1. English and Bangla are both here (I11); the Bangla is Claude's draft for the Owner to check.
export const WALK_APPROACH_IDS = Object.freeze(["approach_01", "approach_02", "approach_03", "approach_04", "approach_05", "approach_06"]);

const L = (en, bn) => Object.freeze({ en, bn });
const step = (en, bn, toolEn, toolBn, extra = {}) => Object.freeze({ text: L(en, bn), tool: L(toolEn, toolBn), ...extra });

export const WALKS = Object.freeze({
  approach_01: Object.freeze({
    question: L("Can I recite this āyah correctly, with its tajweed rules?", "আমি কি এই আয়াত তাজবিদের নিয়মসহ শুদ্ধভাবে তিলাওয়াত করতে পারি?"),
    steps: Object.freeze([
      step("Listen to the āyah.", "আয়াতটি শুনুন।", "Audio", "অডিও"),
      step("Read it aloud, applying each rule.", "জোরে পড়ুন, প্রতিটি নিয়ম মেনে।", "Text with tajweed colours", "তাজবিদ রঙসহ লেখা"),
      step("Loop it and match the reciter.", "লুপ করে তিলাওয়াতকারীর সাথে মিলিয়ে নিন।", "Loop", "লুপ"),
    ]),
    check: L("Read it once more. Was any correction needed?", "আবার পড়ুন। কোনো সংশোধন লেগেছে কি?"),
  }),
  approach_02: Object.freeze({
    question: L("Can I say this āyah from memory, start to finish?", "আমি কি এই আয়াত মুখস্থ, শুরু থেকে শেষ পর্যন্ত বলতে পারি?"),
    steps: Object.freeze([
      step("Repeat it aloud in a loop.", "লুপ করে জোরে বারবার পড়ুন।", "Audio and loop", "অডিও ও লুপ"),
      step("Cover the text and recite.", "লেখা ঢেকে মুখস্থ বলুন।", "Text hidden", "লেখা ঢাকা", { coversText: true }),
      step("Check against the text.", "লেখার সাথে মিলিয়ে দেখুন।", "Text", "লেখা"),
    ]),
    check: L("Did you recite it start to finish without a mistake?", "ভুল ছাড়া শুরু থেকে শেষ বলতে পেরেছেন?"),
  }),
  approach_03: Object.freeze({
    question: L("Can I say in my own words what this āyah means?", "আমি কি এই আয়াতের অর্থ নিজের ভাষায় বলতে পারি?"),
    steps: Object.freeze([
      step("Read the Arabic.", "আরবি পড়ুন।", "Text", "লেখা"),
      step("Read the meaning.", "অর্থ পড়ুন।", "Translation", "অনুবাদ"),
      step("Go back and forth until it is clear.", "স্পষ্ট না হওয়া পর্যন্ত দুটির মধ্যে ঘুরে দেখুন।", "Notes", "নোট"),
    ]),
    check: L("Could you explain it in your own words?", "নিজের ভাষায় ব্যাখ্যা করতে পেরেছেন?"),
  }),
  approach_04: Object.freeze({
    // The Owner, 5 Dec 2026: on a Range, Surah, Ruku' ... the walk first asks WHICH āyah, then goes word by word on that one.
    perAyah: true,
    question: L("Do I know what each word of this āyah means?", "আমি কি এই আয়াতের প্রতিটি শব্দের অর্থ জানি?"),
    steps: Object.freeze([
      step("Open word by word.", "শব্দে শব্দে অর্থ খুলুন।", "Word by word", "শব্দে শব্দে"),
      step("Learn each word's meaning.", "প্রতিটি শব্দের অর্থ শিখুন।", "Word Card", "ওয়ার্ড কার্ড", { opensWordCard: true }),
      step("Hide the panel and try again.", "প্যানেল লুকিয়ে আবার চেষ্টা করুন।", "Panel hidden", "প্যানেল ঢাকা"),
    ]),
    check: L("Could you give the meanings without the panel?", "প্যানেল ছাড়া শব্দগুলোর অর্থ বলতে পেরেছেন?"),
  }),
  approach_05: Object.freeze({
    question: L("Can I write this āyah correctly by hand?", "আমি কি এই আয়াত হাতে শুদ্ধভাবে লিখতে পারি?"),
    steps: Object.freeze([
      step("Look at the text.", "লেখাটি দেখুন।", "Text", "লেখা"),
      step("Copy it, letter by letter.", "অক্ষরে অক্ষরে নকল করুন।", "Writing paper", "লেখার কাগজ"),
      step("Compare with the original.", "মূলের সাথে মিলিয়ে নিন।", "Text", "লেখা"),
    ]),
    check: L("Does your copy match the original?", "আপনার লেখা কি মূলের সাথে মিলেছে?"),
  }),
  approach_06: Object.freeze({
    question: L("Can I see the grammar point in this āyah?", "আমি কি এই আয়াতে ব্যাকরণের বিষয়টি দেখতে পাই?"),
    steps: Object.freeze([
      step("Study one grammar point.", "একটি ব্যাকরণের বিষয় পড়ুন।", "Notes", "নোট", { opensStumble: L("Study grammar in Stumble to Unlock →", "হোঁচটে আনলক-এ ব্যাকরণ পড়ুন →") }),
      step("Find it in the āyah.", "আয়াতে সেটি খুঁজে বের করুন।", "Text", "লেখা"),
      step("Try a new āyah.", "নতুন একটি আয়াতে চেষ্টা করুন।", "Next āyah", "পরের আয়াত"),
    ]),
    check: L("Could you name the point in an unseen āyah?", "অদেখা আয়াতে বিষয়টির নাম বলতে পেরেছেন?"),
  }),
});

/** The walk for an Approach id, or null when it has none (every other Approach keeps the Track card it always had). */
export function walkFor(approachId) {
  return Object.prototype.hasOwnProperty.call(WALKS, approachId) ? WALKS[approachId] : null;
}

/**
 * The screens of one walk, in order: question, each way, check, record. Pure.
 * Returns [{ kind: "question" | "way" | "check" | "record", index }] (index = 1-based for a way).
 */
export function walkScreens(walk) {
  if (!walk) return [];
  return [
    { kind: "question", index: 0 },
    ...walk.steps.map((_, i) => ({ kind: "way", index: i + 1 })),
    { kind: "check", index: 0 },
    { kind: "record", index: 0 },
  ];
}

/** Where a button leads, as a screen number (0-based). Never past either end; "skip" goes straight to the record screen; "notYet" (the check answered No) restarts at the question. */
export function walkMove(walk, at, action) {
  const last = walkScreens(walk).length - 1;
  if (last < 0) return 0;
  const here = Math.min(Math.max(Number(at) || 0, 0), last);
  if (action === "next") return Math.min(here + 1, last);
  if (action === "prev") return Math.max(here - 1, 0);
  if (action === "skip") return last;
  if (action === "notYet") return 0;
  return here;
}

/** True when this walk studies ONE āyah at a time, so on a bigger unit it must first ask which āyah (the Owner, 5 Dec 2026, WbW). */
export function walkNeedsAyahChoice(walk, unitType) {
  return !!walk && walk.perAyah === true && unitType !== "ayah";
}
