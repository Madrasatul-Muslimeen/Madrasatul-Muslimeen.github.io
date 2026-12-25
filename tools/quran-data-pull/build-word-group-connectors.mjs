// PCF MSA J168 (the Owner, 24 Dec 2026, Learn next ▸ Word groups): a "Connector words" list, "Joining + linking": wa, fa, thumma, aw, am, bal,
// lākin, ḥattā, idh, idhā, lammā, ammā, kay, ḥīna. Builds tools/quran-data-pull/output/word-groups/connectors.json (format word-group:v1,
// the same shape as the other nine lists) from the repository's own Qur'an data: surahs/ (each word's dictionary word, the Word card's mark key)
// and word-segments/ (the joined letters و and ف). Run from the repository root:  node tools/quran-data-pull/build-word-group-connectors.mjs
// Counting: a dictionary word counts every place it is the word's dictionary word; و counts every joined و that is not the oath و ("by", in the
// Prepositions list); ف counts every joined ف. j30 = places in Juz ʿAmma (sūrahs 78 to 114). Examples: the shortest āyāt, Juz ʿAmma first.
import fs from "node:fs";
const OUT = "tools/quran-data-pull/output/";
const ITEMS = [
  { id: "wa", key: "prefix:و:and", kind: "prefix", letter: "و", ar: "وَ", tr: "wa", en: "and", bn: "এবং, ও" },
  { id: "fa", key: "prefix:ف", kind: "prefix", letter: "ف", ar: "فَ", tr: "fa", en: "so, then, and so", bn: "অতঃপর, সুতরাং" },
  { id: "thumma", key: "ثُمّ", ar: "ثُمَّ", tr: "thumma", en: "then (after a while)", bn: "তারপর, এরপর" },
  { id: "aw", key: "أَو", ar: "أَوْ", tr: "aw", en: "or", bn: "অথবা, কিংবা" },
  { id: "am", key: "أَم", ar: "أَمْ", tr: "am", en: "or (in a question)", bn: "নাকি" },
  { id: "bal", key: "بَل", ar: "بَلْ", tr: "bal", en: "rather, no indeed", bn: "বরং" },
  { id: "lakin", key: "لَٰكِن", ar: "لَٰكِنْ", tr: "lākin", en: "but", bn: "কিন্তু" },
  { id: "hatta", key: "حَتَّىٰ", ar: "حَتَّىٰ", tr: "ḥattā", en: "until, so that", bn: "যতক্ষণ না, এমনকি" },
  { id: "idh", key: "إِذ", ar: "إِذْ", tr: "idh", en: "when (in the past)", bn: "যখন (অতীতে)" },
  { id: "idha", key: "إِذَا", ar: "إِذَا", tr: "idhā", en: "when, whenever", bn: "যখন" },
  { id: "lamma", key: "لَمَّا", ar: "لَمَّا", tr: "lammā", en: "when (once it had happened)", bn: "যখন (ঘটার পর)" },
  { id: "amma", key: "أَمَّا", ar: "أَمَّا", tr: "ammā", en: "as for", bn: "পক্ষান্তরে, আর যে" },
  { id: "kay", key: "كَى", ar: "كَيْ", tr: "kay", en: "so that", bn: "যাতে" },
  { id: "hina", key: "حِين", ar: "حِينَ", tr: "ḥīna", en: "when, at the time", bn: "যখন, যে সময়" },
];
const surahs = [], places = new Map(ITEMS.map((it) => [it.id, []]));
for (let s = 1; s <= 114; s++) {
  const f = `surah_${String(s).padStart(3, "0")}.json`;
  const sur = JSON.parse(fs.readFileSync(OUT + "surahs/" + f, "utf8")), seg = JSON.parse(fs.readFileSync(OUT + "word-segments/" + f, "utf8")).words;
  surahs[s] = sur;
  for (const a of sur.ayahs) for (const w of a.words) {
    const k = `${a.ayah}:${w.position}`, lemma = w.morphology?.lemma;
    // the Word card's mark key is the dictionary word exactly as the data spells it (its marks are not always in NFC order), so match in NFC and keep the data's spelling
    const word = lemma && ITEMS.find((it) => !it.kind && it.key.normalize("NFC") === lemma.normalize("NFC"));
    if (word) { places.get(word.id).push({ s, a: a.ayah, p: w.position, w }); if (word.dataKey && word.dataKey !== lemma) throw new Error(`two spellings of ${word.id}`); word.dataKey = lemma; }
    for (const sg of seg[k] || []) {
      if (sg.role !== "particle") continue;
      const letter = w.arabic.replace(/^۞\s*/, "")[0];
      const lead = w.arabic.startsWith("۞") ? w.arabic.length - w.arabic.replace(/^۞\s*/, "").length : 0;
      if (sg.from !== lead) continue; // the joined letter that opens the word
      const pre = ITEMS.find((it) => it.kind === "prefix" && it.letter === letter);
      if (pre && !(pre.id === "wa" && sg.cue === "by")) places.get(pre.id).push({ s, a: a.ayah, p: w.position, w });
    }
  }
}
const ayahs = {}, ayahOf = (s, a) => surahs[s].ayahs.find((x) => x.ayah === a);
const items = ITEMS.map((it) => {
  const pl = places.get(it.id);
  const len = (x) => ayahOf(x.s, x.a).words.length;
  const pick = [...pl].sort((x, y) => (y.s >= 78) - (x.s >= 78) || len(x) - len(y) || x.s - y.s || x.a - y.a);
  const ex = [], seen = new Set();
  for (const x of pick) { if (ex.length === 3) break; if (seen.has(x.s)) continue; seen.add(x.s); ex.push(x); }
  for (const x of ex) { const ay = ayahOf(x.s, x.a); ayahs[`${x.s}:${x.a}`] = { w: ay.words.map((w) => w.arabic), en: ay.translations.en, bn: ay.translations.bn }; }
  const { letter, dataKey, ...rest } = it;
  if (!pl.length) throw new Error(`no places found for ${it.id}`);
  return { ...rest, key: dataKey ?? it.key, kind: it.kind || "word", n: pl.length, j30: pl.filter((x) => x.s >= 78).length,
    ex: ex.map((x) => ({ k: `${x.s}:${x.a}`, p: x.p, we: x.w.translation?.en ?? "", wb: x.w.translation?.bn ?? "" })) };
}).sort((x, y) => y.n - x.n);
const ids = (f) => items.filter(f).map((it) => it.id);
const group = {
  format: "word-group:v1", id: "connectors",
  title: { en: "Connector words", bn: "সংযোজক শব্দ" },
  about: { en: "The words that join and link: and, so, then, or, but, rather, until, and the words for when. They tie one part of an āyah to the next. Your mark here is the same mark as the word's Word card.",
    bn: "যে শব্দগুলো জোড়ে ও যুক্ত করে: এবং, অতঃপর, তারপর, অথবা, কিন্তু, বরং, যতক্ষণ না, আর যখন অর্থের শব্দগুলো। এগুলো আয়াতের এক অংশকে পরের অংশের সাথে বাঁধে। এখানে আপনার চিহ্ন শব্দটির শব্দ-কার্ডের চিহ্নই।" },
  total: items.reduce((n, it) => n + it.n, 0),
  unit: { en: "of connector places", bn: "সংযোগের স্থানের" },
  items,
  paths: [
    { id: "freq", en: "Most used first", bn: "বেশি ব্যবহৃত আগে", lead: { en: "Learn the ones you meet most often first.", bn: "যেগুলো সবচেয়ে বেশি আসে সেগুলো আগে শিখুন।" },
      steps: [{ en: "Step 1: met 1,000 times or more", bn: "ধাপ ১: ১,০০০ বার বা বেশি আসে", ids: ids((it) => it.n >= 1000) },
        { en: "Step 2: met 100 to 999 times", bn: "ধাপ ২: ১০০ থেকে ৯৯৯ বার আসে", ids: ids((it) => it.n >= 100 && it.n < 1000) },
        { en: "Step 3: met fewer than 100 times", bn: "ধাপ ৩: ১০০ বারের কম আসে", ids: ids((it) => it.n < 100) }] },
    { id: "mean", en: "By meaning", bn: "অর্থ অনুযায়ী", lead: { en: "Four small groups: joining, turning, time, and purpose.", bn: "চারটি ছোট দল: জোড়া, মোড় ঘোরানো, সময়, আর উদ্দেশ্য।" },
      steps: [{ en: "1. Joining: and, so, then, or", bn: "১. জোড়া: এবং, অতঃপর, তারপর, অথবা", ids: ["wa", "fa", "thumma", "aw", "am"] },
        { en: "2. Turning: but, rather, as for", bn: "২. মোড় ঘোরানো: কিন্তু, বরং, পক্ষান্তরে", ids: ["bal", "lakin", "amma"] },
        { en: "3. Time: when, until", bn: "৩. সময়: যখন, যতক্ষণ না", ids: ["idha", "idh", "lamma", "hina", "hatta"] },
        { en: "4. Purpose: so that", bn: "৪. উদ্দেশ্য: যাতে", ids: ["kay"] }] },
    { id: "j30", en: "Short sūrahs first", bn: "ছোট সূরা আগে", showJ30: true, lead: { en: "Ordered by how often each one comes in Juz ʿAmma (sūrahs 78 to 114).", bn: "আম্মা পারায় (সূরা ৭৮ থেকে ১১৪) কোনটি কতবার আসে সেই ক্রমে।" },
      steps: [{ en: "Step 1: met in Juz ʿAmma", bn: "ধাপ ১: আম্মা পারায় আসে", ids: [...items].filter((it) => it.j30 > 0).sort((x, y) => y.j30 - x.j30).map((it) => it.id) },
        { en: "Step 2: not in Juz ʿAmma", bn: "ধাপ ২: আম্মা পারায় নেই", ids: ids((it) => it.j30 === 0) }] },
  ],
  ayahs,
  surahNames: JSON.parse(fs.readFileSync(OUT + "word-groups/conditions.json", "utf8")).surahNames,
};
fs.writeFileSync(OUT + "word-groups/connectors.json", JSON.stringify(group));
console.log(items.map((it) => `${it.id} ${it.n} (j30 ${it.j30}) ex ${it.ex.map((e) => e.k + "/" + e.p).join(" ")}`).join("\n"), "\ntotal", group.total);
