// PCF MSA J198 (the Owner, 28 Dec 2026: "ONE AC with all general features n functions in it ... design each particular AC according to its
// particular type"). What differs from Approach to Approach: the question it asks, the ways to study it, the check, and (from stage 1b) its tools.
// One entry per FAMILY; an Approach finds its family by its catalogue template id, so a tenant's copy works through `sourceTemplateId`.
// The six reading Approaches keep the Approach Walk's own words (the Owner's demo, 3 Dec 2026); the other families take the wording of the
// Approach Card demo (docs/demos/approach-card-demo.html). English and Bangla are both here (I11); the Bangla is Claude's draft for the Owner to check.
// Pure: no page, no network, no storage.

import { eraOfName } from "./era-approaches.js";

const L = (en, bn) => Object.freeze({ en, bn });
const fam = (tool, question, steps, check, extra = {}) =>
  Object.freeze({ tool, question, steps: Object.freeze(steps), check, ...extra });

export const FAMILIES = Object.freeze({
  recite: fam(L("Recite", "তিলাওয়াত"),
    L("Can I recite this āyah correctly, with its tajweed rules?", "আমি কি এই আয়াত তাজবিদের নিয়মসহ শুদ্ধভাবে তিলাওয়াত করতে পারি?"),
    [L("Listen to the āyah.", "আয়াতটি শুনুন।"), L("Read it aloud, applying each rule.", "জোরে পড়ুন, প্রতিটি নিয়ম মেনে।"), L("Loop it and match the reciter.", "লুপ করে তিলাওয়াতকারীর সাথে মিলিয়ে নিন।")],
    L("Read it once more. Was any correction needed?", "আবার পড়ুন। কোনো সংশোধন লেগেছে কি?")),
  hifz: fam(L("Memorise", "মুখস্থ"),
    L("Can I say this āyah from memory, start to finish?", "আমি কি এই আয়াত মুখস্থ, শুরু থেকে শেষ পর্যন্ত বলতে পারি?"),
    [L("Repeat it aloud in a loop.", "লুপ করে জোরে বারবার পড়ুন।"), L("Cover the text and recite.", "লেখা ঢেকে মুখস্থ বলুন।"), L("Check against the text.", "লেখার সাথে মিলিয়ে দেখুন।")],
    L("Did you recite it start to finish without a mistake?", "ভুল ছাড়া শুরু থেকে শেষ বলতে পেরেছেন?"), { covers: true }),
  meaning: fam(L("Read with meaning", "অর্থসহ পড়া"),
    L("Can I say in my own words what this āyah means?", "আমি কি এই আয়াতের অর্থ নিজের ভাষায় বলতে পারি?"),
    [L("Read the Arabic.", "আরবি পড়ুন।"), L("Read the meaning.", "অর্থ পড়ুন।"), L("Go back and forth until it is clear.", "স্পষ্ট না হওয়া পর্যন্ত দুটির মধ্যে ঘুরে দেখুন।")],
    L("Could you explain it in your own words?", "নিজের ভাষায় ব্যাখ্যা করতে পেরেছেন?")),
  // perAyah: the Owner, 5 Dec 2026 -- on a Range, Surah, Ruku' ... first choose WHICH āyah, then go word by word on that one.
  wbw: fam(L("Words of this āyah", "এই আয়াতের শব্দ"),
    L("Do I know what each word of this āyah means?", "আমি কি এই আয়াতের প্রতিটি শব্দের অর্থ জানি?"),
    [L("Open word by word.", "শব্দে শব্দে অর্থ খুলুন।"), L("Learn each word's meaning.", "প্রতিটি শব্দের অর্থ শিখুন।"), L("Hide the meanings and try again.", "অর্থ লুকিয়ে আবার চেষ্টা করুন।")],
    L("Could you give the meanings without looking?", "না দেখে শব্দগুলোর অর্থ বলতে পেরেছেন?"), { perAyah: true, wordCard: true }),
  write: fam(L("Writing paper", "লেখার কাগজ"),
    L("Can I write this āyah correctly by hand?", "আমি কি এই আয়াত হাতে শুদ্ধভাবে লিখতে পারি?"),
    [L("Look at the text.", "লেখাটি দেখুন।"), L("Copy it, letter by letter.", "অক্ষরে অক্ষরে নকল করুন।"), L("Compare with the original.", "মূলের সাথে মিলিয়ে নিন।")],
    L("Does your copy match the original?", "আপনার লেখা কি মূলের সাথে মিলেছে?"), { writing: true }),
  grammar: fam(L("Grammar in this āyah", "এই আয়াতের ব্যাকরণ"),
    L("Can I see the grammar point in this āyah?", "আমি কি এই আয়াতে ব্যাকরণের বিষয়টি দেখতে পাই?"),
    [L("Study one grammar point.", "একটি ব্যাকরণের বিষয় পড়ুন।"), L("Find it in the āyah.", "আয়াতে সেটি খুঁজে বের করুন।"), L("Try a new āyah.", "নতুন একটি আয়াতে চেষ্টা করুন।")],
    L("Could you name the point in an unseen āyah?", "অদেখা আয়াতে বিষয়টির নাম বলতে পেরেছেন?"), { stumble: L("Study grammar in Stumble to Unlock →", "হোঁচটে আনলক-এ ব্যাকরণ পড়ুন →") }),
  listen: fam(L("Listening", "শোনা"),
    L("Can I follow this āyah by listening alone?", "আমি কি শুধু শুনেই এই আয়াত বুঝে অনুসরণ করতে পারি?"),
    [L("Choose the reciter and settings.", "তিলাওয়াতকারী ও সেটিং বেছে নিন।"), L("Listen without reading along.", "না পড়ে শুনুন।"), L("Listen again with the text, then without.", "লেখা দেখে আবার শুনুন, তারপর না দেখে।")],
    L("Did you recognise each part as you heard it?", "শুনতে শুনতে প্রতিটি অংশ চিনতে পেরেছেন?"), { listen: true }),
  listenm: fam(L("Listening with meaning", "অর্থসহ শোনা"),
    L("Can I take in the meaning while I listen?", "শোনার সময় আমি কি অর্থ ধরতে পারি?"),
    [L("Listen in Arabic.", "আরবিতে শুনুন।"), L("Listen again with the meaning after each āyah.", "প্রতি আয়াতের পর অর্থসহ আবার শুনুন।"), L("Say the meaning aloud.", "অর্থটি জোরে বলুন।")],
    L("Could you explain what you just heard?", "যা শুনলেন তা ব্যাখ্যা করতে পারবেন?"), { listen: true }),
  story: fam(L("Retell", "আবার বলা"),
    L("Can I retell the story in this passage?", "আমি কি এই অংশের কাহিনি আবার বলতে পারি?"),
    [L("Read or listen to the passage.", "অংশটি পড়ুন বা শুনুন।"), L("Put the events in order.", "ঘটনাগুলো ক্রমে সাজান।"), L("Retell it in your own words.", "নিজের ভাষায় আবার বলুন।")],
    L("Was your retelling accurate and in order?", "আপনার বলা কি সঠিক ও ক্রমানুসারে ছিল?"), { listen: true }),
  journal: fam(L("Your journal", "আপনার দিনলিপি"),
    L("What stood out to me, and why?", "কী আমার চোখে পড়ল, এবং কেন?"),
    [L("Study the āyah.", "আয়াতটি অধ্যয়ন করুন।"), L("Write a few lines.", "কয়েক লাইন লিখুন।"), L("File it in The Map.", "দ্য ম্যাপে রাখুন।")],
    L("Have you written an entry for this session?", "এই বসায় কিছু লিখেছেন?"), { note: true }),
  reflect: fam(L("Reflect", "ভাবনা"),
    L("What does this āyah ask of me?", "এই আয়াত আমার কাছে কী চায়?"),
    [L("Read it slowly.", "ধীরে ধীরে পড়ুন।"), L("Sit with one question.", "একটি প্রশ্ন নিয়ে বসুন।"), L("Write what came to you.", "যা মনে এল লিখুন।")],
    L("Did you record a real reflection, not only a restatement?", "শুধু পুনরাবৃত্তি নয়, সত্যিকারের ভাবনা লিখেছেন?"), { note: true }),
  derive: fam(L("What I found", "যা পেলাম"),
    L("What can I draw out of this āyah?", "এই আয়াত থেকে আমি কী বের করতে পারি?"),
    [L("Look for it in the wording.", "শব্দচয়নে খুঁজুন।"), L("Write what you found.", "যা পেলেন লিখুন।"), L("Say how the āyah shows it.", "আয়াতটি কীভাবে তা দেখায় বলুন।")],
    L("Can you point to the words that show it?", "যে শব্দগুলো তা দেখায়, সেগুলো দেখাতে পারবেন?"), { note: true }),
  ruling: fam(L("Work out the ruling", "বিধান বের করা"),
    L("What does this āyah require, and who explained it so?", "এই আয়াত কী দাবি করে, এবং কে তা এভাবে ব্যাখ্যা করেছেন?"),
    [L("Gather what you understood.", "যা বুঝলেন একত্র করুন।"), L("Read the scholars on it.", "এ বিষয়ে আলেমদের পড়ুন।"), L("Write the ruling with its source.", "উৎসসহ বিধানটি লিখুন।")],
    L("Is every point tied to a named source?", "প্রতিটি কথা কি কোনো নামযুক্ত উৎসের সাথে যুক্ত?"), { note: true }),
  numbers: fam(L("Counts", "গণনা"),
    L("What do the counts in this āyah show me?", "এই আয়াতের গণনাগুলো আমাকে কী দেখায়?"),
    [L("Count the words.", "শব্দগুলো গুনুন।"), L("See how often a root comes in the Qur'an.", "একটি মূল শব্দ কুরআনে কতবার আসে দেখুন।"), L("Write what you noticed.", "যা লক্ষ করলেন লিখুন।")],
    L("Did you check the count yourself?", "গণনাটি নিজে যাচাই করেছেন?"), { note: true }),
  scholar: fam(L("What the scholars said", "আলেমরা যা বলেছেন"),
    L("How did they explain this āyah?", "তাঁরা এই আয়াত কীভাবে ব্যাখ্যা করেছেন?"),
    [L("Choose a scholar or work.", "একজন আলেম বা গ্রন্থ বেছে নিন।"), L("Read what they said.", "তাঁরা যা বলেছেন পড়ুন।"), L("Write the main point with its source.", "উৎসসহ মূল কথাটি লিখুন।")],
    L("Can you say it in your own words and name the source?", "নিজের ভাষায় বলে উৎসের নাম বলতে পারবেন?"), { note: true }),
  share: fam(L("Share it", "শেয়ার করা"),
    L("Can I pass this on to someone?", "আমি কি এটি কারো কাছে পৌঁছে দিতে পারি?"),
    [L("Choose the person or group.", "ব্যক্তি বা দল বেছে নিন।"), L("Prepare one clear point.", "একটি স্পষ্ট কথা তৈরি করুন।"), L("Share it, then write how it went.", "শেয়ার করুন, তারপর কেমন হল লিখুন।")],
    L("Did they understand your main point?", "তাঁরা কি আপনার মূল কথাটি বুঝেছেন?"), { note: true }),
  live: fam(L("This week", "এই সপ্তাহ"),
    L("Am I living by this āyah?", "আমি কি এই আয়াত অনুযায়ী জীবন যাপন করছি?"),
    [L("Pick one action from the āyah.", "আয়াত থেকে একটি কাজ বেছে নিন।"), L("Do it this week.", "এই সপ্তাহে তা করুন।"), L("Look back honestly.", "সততার সাথে ফিরে দেখুন।")],
    L("Did your week match what you learned?", "আপনার সপ্তাহ কি শেখার সাথে মিলেছে?"), { note: true }),
  general: fam(L("Study", "অধ্যয়ন"),
    L("What do I want to take from this āyah through this Approach?", "এই পদ্ধতিতে এই আয়াত থেকে আমি কী নিতে চাই?"),
    [L("Read what this Approach is.", "এই পদ্ধতিটি কী তা পড়ুন।"), L("Study the āyah.", "আয়াতটি অধ্যয়ন করুন।"), L("Write what you learned.", "যা শিখলেন লিখুন।")],
    L("Have you written what you learned?", "যা শিখলেন তা লিখেছেন?"), { note: true }),
});

/** The family of each catalogue Approach (app/js/catalogue-data.js, approach_01..30). */
const FAMILY_BY_TEMPLATE = Object.freeze({
  approach_01: "recite", approach_02: "hifz", approach_03: "meaning", approach_04: "wbw", approach_05: "write", approach_06: "grammar",
  approach_07: "listen", approach_08: "listenm", approach_09: "hifz", approach_10: "journal", approach_11: "listen", approach_12: "write", approach_13: "story",
  approach_14: "reflect", approach_15: "reflect", approach_16: "derive", approach_17: "derive", approach_18: "derive", approach_19: "derive",
  approach_20: "reflect", approach_21: "reflect", approach_22: "reflect", approach_23: "reflect",
  approach_24: "ruling", approach_25: "ruling", approach_26: "ruling",
  approach_27: "share", approach_28: "live", approach_29: "share", approach_30: "share",
});

/** "Numbers in the Quran" is the Owner's own Approach: no template id, so it is found by name. */
const NUMBERS_NAME = /\bnumbers\b|সংখ্যা/i;

/** The family id of an Approach: by its template id, else by its name (the era Approaches exist only in a tenant's catalogue), else "general". */
export function familyIdFor(templateId, name = "") {
  return FAMILY_BY_TEMPLATE[templateId] ?? (eraOfName(name) ? "scholar" : NUMBERS_NAME.test(name) ? "numbers" : "general");
}

export const familyFor = (templateId, name = "") => FAMILIES[familyIdFor(templateId, name)];

/** True when this family studies ONE āyah at a time, so on a bigger unit the card asks which āyah (the Owner, 5 Dec 2026). */
export const needsAyahChoice = (family, unitType) => !!family?.perAyah && unitType !== "ayah";

/** The Owner, 31 Dec 2026, on "17. Deriving Dua" (approach_16): "Move/keep this block at the bottom for now" -- the card's
    question and its checklist go below the tool and the record on these Approaches only. */
const STEPS_LAST = Object.freeze(["approach_16"]);
export const stepsLastFor = (templateId) => STEPS_LAST.includes(templateId);
