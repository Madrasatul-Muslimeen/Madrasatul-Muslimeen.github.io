// The Owner, 31 Dec 2026 (10. Dua Memorising, handwritten: "This should show a list of Dua that are clear to identify and user
// can select to memorise and track"); the Owner's answer, 2 Jan 2027: "All 64". The Qur'an's clearly recognisable du'ās, in muṣḥaf
// order: each is the āyah (or the run of āyāt) whose own wording is the supplication ("Rabbanā", "Rabbi", "Allāhumma", "aʿūdhu",
// or introduced as a call to Allah), checked against the app's own Qur'an text (the draft the Owner checked:
// /mnt/project-files/mmsa/quran-dua-list-draft.md, 31 Dec 2026). The opening words are a guide to find it, in Latin letters.
// Pure: no page, no network, no storage.

/** [surah, fromAyah, toAyah, opening words] */
const ROWS = [
  [1, 5, 7, "Ihdinā ṣ-ṣirāṭ al-mustaqīm"],
  [2, 126, 126, "Rabbi-jʿal hādhā baladan āminan"],
  [2, 127, 128, "Rabbanā taqabbal minnā"],
  [2, 129, 129, "Rabbanā wa-bʿath fīhim rasūlan"],
  [2, 201, 201, "Rabbanā ātinā fi d-dunyā ḥasanah"],
  [2, 250, 250, "Rabbanā afrigh ʿalaynā ṣabran"],
  [2, 285, 285, "Ghufrānaka Rabbanā wa ilayka l-maṣīr"],
  [2, 286, 286, "Rabbanā lā tuʾākhidhnā"],
  [3, 8, 8, "Rabbanā lā tuzigh qulūbanā"],
  [3, 9, 9, "Rabbanā innaka jāmiʿu n-nās"],
  [3, 16, 16, "Rabbanā innanā āmannā fa-ghfir lanā"],
  [3, 26, 27, "Qul-illāhumma mālika l-mulk"],
  [3, 38, 38, "Rabbi hab lī min ladunka dhurriyyatan ṭayyibah"],
  [3, 53, 53, "Rabbanā āmannā bimā anzalta"],
  [3, 147, 147, "Rabbanā-ghfir lanā dhunūbanā wa isrāfanā"],
  [3, 191, 194, "Rabbanā mā khalaqta hādhā bāṭilan"],
  [4, 75, 75, "Rabbanā akhrijnā min hādhihi l-qaryah"],
  [5, 83, 83, "Rabbanā āmannā fa-ktubnā maʿa sh-shāhidīn"],
  [5, 114, 114, "Allāhumma Rabbanā anzil ʿalaynā māʾidatan"],
  [7, 23, 23, "Rabbanā ẓalamnā anfusanā"],
  [7, 47, 47, "Rabbanā lā tajʿalnā maʿa l-qawmi ẓ-ẓālimīn"],
  [7, 89, 89, "Rabbanā-ftaḥ baynanā wa bayna qawminā bi-l-ḥaqq"],
  [7, 126, 126, "Rabbanā afrigh ʿalaynā ṣabran wa tawaffanā muslimīn"],
  [7, 151, 151, "Rabbi-ghfir lī wa li-akhī"],
  [7, 155, 156, "Anta waliyyunā fa-ghfir lanā wa-rḥamnā"],
  [9, 129, 129, "Ḥasbiya llāhu lā ilāha illā huwa"],
  [10, 85, 86, "Rabbanā lā tajʿalnā fitnatan"],
  [11, 47, 47, "Rabbi innī aʿūdhu bika an asʾalaka mā laysa lī bihi ʿilm"],
  [12, 101, 101, "Tawaffanī musliman wa alḥiqnī bi-ṣ-ṣāliḥīn"],
  [14, 35, 35, "Rabbi-jʿal hādha l-balada āminan wa-jnubnī"],
  [14, 38, 38, "Rabbanā innaka taʿlamu mā nukhfī"],
  [14, 40, 41, "Rabbi-jʿalnī muqīma ṣ-ṣalāh"],
  [17, 24, 24, "Rabbi-rḥamhumā kamā rabbayānī ṣaghīrā"],
  [17, 80, 80, "Rabbi adkhilnī mudkhala ṣidq"],
  [18, 10, 10, "Rabbanā ātinā min ladunka raḥmah"],
  [20, 25, 28, "Rabbi-shraḥ lī ṣadrī"],
  [20, 114, 114, "Rabbi zidnī ʿilmā"],
  [21, 83, 83, "Annī massaniya ḍ-ḍurru"],
  [21, 87, 87, "Lā ilāha illā anta subḥānaka innī kuntu mina ẓ-ẓālimīn"],
  [21, 89, 89, "Rabbi lā tadharnī fardan"],
  [23, 29, 29, "Rabbi anzilnī munzalan mubārakan"],
  [23, 93, 94, "Rabbi fa-lā tajʿalnī fi l-qawmi ẓ-ẓālimīn"],
  [23, 97, 98, "Rabbi aʿūdhu bika min hamazāti sh-shayāṭīn"],
  [23, 109, 109, "Rabbanā āmannā fa-ghfir lanā wa-rḥamnā"],
  [23, 118, 118, "Rabbi-ghfir wa-rḥam wa anta khayru r-rāḥimīn"],
  [25, 65, 66, "Rabbanā-ṣrif ʿannā ʿadhāba jahannam"],
  [25, 74, 74, "Rabbanā hab lanā min azwājinā wa dhurriyyātinā qurrata aʿyun"],
  [26, 83, 87, "Rabbi hab lī ḥukman wa alḥiqnī bi-ṣ-ṣāliḥīn"],
  [26, 169, 169, "Rabbi najjinī wa ahlī"],
  [27, 19, 19, "Rabbi awziʿnī an ashkura niʿmatak"],
  [28, 16, 16, "Rabbi innī ẓalamtu nafsī fa-ghfir lī"],
  [28, 21, 21, "Rabbi najjinī mina l-qawmi ẓ-ẓālimīn"],
  [28, 24, 24, "Rabbi innī limā anzalta ilayya min khayrin faqīr"],
  [29, 30, 30, "Rabbi-nṣurnī ʿala l-qawmi l-mufsidīn"],
  [37, 100, 100, "Rabbi hab lī mina ṣ-ṣāliḥīn"],
  [40, 7, 9, "Rabbanā wasiʿta kulla shayʾin raḥmatan wa ʿilmā"],
  [46, 15, 15, "Rabbi awziʿnī an ashkura niʿmatak"],
  [59, 10, 10, "Rabbanā-ghfir lanā wa li-ikhwāninā"],
  [60, 4, 5, "Rabbanā ʿalayka tawakkalnā"],
  [66, 8, 8, "Rabbanā atmim lanā nūranā"],
  [66, 11, 11, "Rabbi-bni lī ʿindaka baytan fi l-jannah"],
  [71, 28, 28, "Rabbi-ghfir lī wa li-wālidayya"],
  [113, 1, 5, "Qul aʿūdhu bi-rabbi l-falaq"],
  [114, 1, 6, "Qul aʿūdhu bi-rabbi n-nās"],
];

export const QURAN_DUAS = Object.freeze(ROWS.map(([surah, from, to, opening], i) => Object.freeze({ n: i + 1, surah, from, to, opening })));

/** The Study Unit a du'ā is memorised and tracked on: one āyah, or the Range of its āyāt. */
export function duaUnit(d) {
  return d.from === d.to ? { type: "ayah", surah: d.surah, from: d.from, to: d.to, unitKey: `ayah:${d.surah}:${d.from}` }
    : { type: "range", surah: d.surah, from: d.from, to: d.to, unitKey: `range:${d.surah}:${d.from}-${d.to}` };
}

/** The du'ā whose unit is this Study Unit key, or null. */
export function duaForUnitKey(unitKey) {
  return QURAN_DUAS.find((d) => duaUnit(d).unitKey === unitKey) ?? null;
}
