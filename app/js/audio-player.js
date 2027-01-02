// F-051 — Audio playback with loop, for the `ayah` renderer's "audio"/"loop"
// Layout A panels.
//
// Two playback shapes, same as the legacy app's proven plumbing (never
// Firestore, always static audio files on archive.org, per CLAUDE.md's data
// source decision):
//   - Direct: one file per ayah (Arabic), or one file per surah with no
//     per-ayah split at all (English -- whole-surah playback only, until
//     ayah-timing data for this specific recording exists somewhere).
//   - Segmented: one file per SURAH with ayah boundaries given by a separate
//     millisecond timestamp map (Bangla) -- playing "one ayah" means seeking
//     within the surah file and stopping at the next boundary.
//
// All three reciters below are now confirmed, real archive.org items (owner
// message, 1 Aug 2026):
//   - Arabic:  Abdullah Basfar, per-ayah, archive.org item abdullah-ali-basfar.
//              CAVEAT: confirmed only 85% uploaded as of this check (5,288 of
//              6,236 ayah files present -- every surah has SOME files, but
//              any surah longer than 100 ayahs is capped at exactly 100,
//              e.g. surah 2 stops at 2/189.mp3). Ayahs beyond that will
//              404 until the rest of the upload finishes.
//   - English: Kevan Brighting, whole-surah only, archive.org item
//              al-quran-eng-mp3-audio. Filenames carry the surah's English
//              name too ("001 - Al-Fatihah ... .mp3"), not just a padded
//              number, so ENGLISH_FILENAMES below is the real, confirmed
//              114-entry list -- not a guessed pattern.
//   - Bangla:  Shareef Bayezid Mahmud, whole-surah, archive.org item
//              ShareefBayezidMahmud, folder "Quran Bangla mp3 - Shareef
//              Bayezid Mahmud/001.mp3" .. "114.mp3". Ayah-boundary timing
//              reused from the same GitHub-hosted timestamp map the legacy
//              app already uses (raw.githubusercontent.com/Madrasatul-
//              Muslimeen/Madrasatul-Muslimeen.github.io) -- verified this is
//              the SAME recording, not a guess: the archive.org file's own
//              declared length for surah 1 (40.92s) matches that timestamp
//              map's last boundary for surah 1 (40.943s) to within 23ms.
//              That file is already a small (460KB), static, GitHub-hosted
//              JSON, so it's left in place rather than re-hosted.

import { t, num } from "./i18n.js";

const ENGLISH_FILENAMES = [
  "001 - Al-Fatihah ( The Opening ) - سورة الفاتحة.mp3",
  "002 - Al-Baqarah ( The Cow ) - سورة البقرة.mp3",
  "003 - Al-Imran ( The Family of Imran ) - سورة آل عمران.mp3",
  "004 - An-Nisa ( The Women ) - سورة النساء.mp3",
  "005 - Al-Maidah ( The Table spread with Food ) - سورة المائدة.mp3",
  "006 - Al-An'am ( The Cattle ) - سورة الأنعام.mp3",
  "007 - Al-A'raf (The Heights ) - سورة الأعراف.mp3",
  "008 - Al-Anfal ( The Spoils of War ) - سورة الأنفال.mp3",
  "009 - At-Taubah ( The Repentance ) - سورة التوبة.mp3",
  "010 - Yunus ( Jonah ) - سورة يونس.mp3",
  "011 - Hud - سورة هود.mp3",
  "012 - Yusuf (Joseph ) - سورة يوسف.mp3",
  "013 - Ar-Ra'd ( The Thunder ) - سورة الرعد.mp3",
  "014 - Ibrahim ( Abraham ) - سورة إبراهيم.mp3",
  "015 - Al-Hijr ( The Rocky Tract ) - سورة الحجر.mp3",
  "016 - An-Nahl ( The Bees ) - سورة النحل.mp3",
  "017 - Al-Isra ( The Night Journey ) - سورة الإسراء.mp3",
  "018 - Al-Kahf ( The Cave ) - سورة الكهف.mp3",
  "019 - Maryam ( Mary ) - سورة مريم.mp3",
  "020 - Taha - سورة طه.mp3",
  "021 - Al-Anbiya ( The Prophets ) - سورة الأنبياء.mp3",
  "022 - Al-Hajj ( The Pilgrimage ) - سورة الحج.mp3",
  "023 - Al-Mu'minoon ( The Believers ) - سورة المؤمنون.mp3",
  "024 - An-Noor ( The Light ) - سورة النور.mp3",
  "025 - Al-Furqan (The Criterion ) - سورة الفرقان.mp3",
  "026 - Ash-Shuara ( The Poets ) - سورة الشعراء.mp3",
  "027 - An-Naml (The Ants ) - سورة النمل.mp3",
  "028 - Al-Qasas ( The Stories ) - سورة القصص.mp3",
  "029 - Al-Ankaboot ( The Spider ) - سورة العنكبوت.mp3",
  "030 - Ar-Room ( The Romans ) - سورة الروم.mp3",
  "031 - Luqman - سورة لقمان.mp3",
  "032 - As-Sajdah ( The Prostration ) - سورة السجدة.mp3",
  "033 - Al-Ahzab ( The Combined Forces ) - سورة الأحزاب.mp3",
  "034 - Saba ( Sheba ) - سورة سبأ.mp3",
  "035 - Fatir ( The Orignator ) - سورة فاطر.mp3",
  "036 - Ya-seen - سورة يس.mp3",
  "037 - As-Saaffat ( Those Ranges in Ranks ) - سورة الصافات.mp3",
  "038 - Sad ( The Letter Sad ) - سورة ص.mp3",
  "039 - Az-Zumar ( The Groups ) - سورة الزمر.mp3",
  "040 - Ghafir ( The Forgiver God ) - سورة غافر.mp3",
  "041 - Fussilat ( Explained in Detail ) - سورة فصلت.mp3",
  "042 - Ash-Shura (Consultation ) - سورة الشورى.mp3",
  "043 - Az-Zukhruf ( The Gold Adornment ) - سورة الزخرف.mp3",
  "044 - Ad-Dukhan ( The Smoke ) - سورة الدخان.mp3",
  "045 - Al-Jathiya ( Crouching ) - سورة الجاثية.mp3",
  "046 - Al-Ahqaf ( The Curved Sand-hills ) - سورة الأحقاف.mp3",
  "047 - Muhammad - سورة محمد.mp3",
  "048 - Al-Fath ( The Victory ) - سورة الفتح.mp3",
  "049 - Al-Hujurat ( The Dwellings ) - سورة الحجرات.mp3",
  "050 - Qaf ( The Letter Qaf ) - سورة ق.mp3",
  "051 - Adh-Dhariyat ( The Wind that Scatter ) - سورة الذاريات.mp3",
  "052 - At-Tur ( The Mount ) - سورة الطور.mp3",
  "053 - An-Najm ( The Star ) - سورة النجم.mp3",
  "054 - Al-Qamar ( The Moon ) - سورة القمر.mp3",
  "055 - Ar-Rahman ( The Most Graciouse ) - سورة الرحمن.mp3",
  "056 - Al-Waqi'ah ( The Event ) - سورة الواقعة.mp3",
  "057 - Al-Hadid ( The Iron ) - سورة الحديد.mp3",
  "058 - Al-Mujadilah ( She That Disputeth ) - سورة المجادلة.mp3",
  "059 - Al-Hashr ( The Gathering ) - سورة الحشر.mp3",
  "060 - Al-Mumtahanah ( The Woman to be examined ) - سورة الممتحنة.mp3",
  "061 - As-Saff ( The Row ) - سورة الصف.mp3",
  "062 - Al-Jumu'ah ( Friday ) - سورة الجمعة.mp3",
  "063 - Al-Munafiqoon ( The Hypocrites ) - سورة المنافقون.mp3",
  "064 - At-Taghabun ( Mutual Loss & Gain ) - سورة التغابن.mp3",
  "065 - At-Talaq ( The Divorce ) - سورة الطلاق.mp3",
  "066 - At-Tahrim ( The Prohibition ) - سورة التحريم.mp3",
  "067 - Al-Mulk ( Dominion ) - سورة الملك.mp3",
  "068 - Al-Qalam ( The Pen ) - سورة القلم.mp3",
  "069 - Al-Haaqqah ( The Inevitable ) - سورة الحاقة.mp3",
  "070 - Al-Ma'arij (The Ways of Ascent ) - سورة المعارج.mp3",
  "071 - Nooh - سورة نوح.mp3",
  "072 - Al-Jinn ( The Jinn ) - سورة الجن.mp3",
  "073 - Al-Muzzammil (The One wrapped in Garments) - سورة المزمل.mp3",
  "074 - Al-Muddaththir ( The One Enveloped ) - سورة المدثر.mp3",
  "075 - Al-Qiyamah ( The Resurrection ) - سورة القيامة.mp3",
  "076 - Al-Insan ( Man ) - سورة الإنسان.mp3",
  "077 - Al-Mursalat ( Those sent forth ) - سورة المرسلات.mp3",
  "078 - An-Naba' ( The Great News ) - سورة النبأ.mp3",
  "079 - An-Nazi'at ( Those who Pull Out ) - سورة النازعات.mp3",
  "080 - Abasa ( He frowned ) - سورة عبس.mp3",
  "081 - At-Takwir ( The Overthrowing ) - سورة التكوير.mp3",
  "082 - Al-Infitar ( The Cleaving ) - سورة الانفطار.mp3",
  "083 - Al-Mutaffifin (Those Who Deal in Fraud) - سورة المطففين.mp3",
  "084 - Al-Inshiqaq (The Splitting Asunder) - سورة الانشقاق.mp3",
  "085 - Al-Burooj ( The Big Stars ) - سورة البروج.mp3",
  "086 - At-Tariq ( The Night-Comer ) - سورة الطارق.mp3",
  "087 - Al-A'la ( The Most High ) - سورة الأعلى.mp3",
  "088 - Al-Ghashiya ( The Overwhelming ) - سورة الغاشية.mp3",
  "089 - Al-Fajr ( The Dawn ) - سورة الفجر.mp3",
  "090 - Al-Balad ( The City ) - سورة البلد.mp3",
  "091 - Ash-Shams ( The Sun ) - سورة الشمس.mp3",
  "092 - Al-Layl ( The Night ) - سورة الليل.mp3",
  "093 - Ad-Dhuha ( The Forenoon ) - سورة الضحى.mp3",
  "094 - As-Sharh ( The Opening Forth) - سورة الشرح.mp3",
  "095 - At-Tin ( The Fig ) - سورة التين.mp3",
  "096 - Al-'alaq ( The Clot ) - سورة العلق.mp3",
  "097 - Al-Qadr ( The Night of Decree ) - سورة القدر.mp3",
  "098 - Al-Bayyinah ( The Clear Evidence ) - سورة البينة.mp3",
  "099 - Az-Zalzalah ( The Earthquake ) - سورة الزلزلة.mp3",
  "100 - Al-'adiyat ( Those That Run ) - سورة العاديات.mp3",
  "101 - Al-Qari'ah ( The Striking Hour ) - سورة القارعة.mp3",
  "102 - At-Takathur ( The piling Up ) - سورة التكاثر.mp3",
  "103 - Al-Asr ( The Time ) - سورة العصر.mp3",
  "104 - Al-Humazah ( The Slanderer ) - سورة الهمزة.mp3",
  "105 - Al-Fil ( The Elephant ) - سورة الفيل.mp3",
  "106 - Quraish - سورة قريش.mp3",
  "107 - Al-Ma'un ( Small Kindnesses ) - سورة الماعون.mp3",
  "108 - Al-Kauthor ( A River in Paradise) - سورة الكوثر.mp3",
  "109 - Al-Kafiroon ( The Disbelievers ) - سورة الكافرون.mp3",
  "110 - An-Nasr ( The Help ) - سورة النصر.mp3",
  "111 - Al-Masad ( The Palm Fibre ) - سورة المسد.mp3",
  "112 - Al-Ikhlas ( Sincerity ) - سورة الإخلاص.mp3",
  "113 - Al-Falaq ( The Daybreak ) - سورة الفلق.mp3",
  "114 - An-Nas ( Mankind ) - سورة الناس.mp3",
];

const BANGLA_FOLDER = "Quran Bangla mp3 - Shareef Bayezid Mahmud";
const BANGLA_BYTES_URL = "/tools/quran-data-pull/output/bn-audio-bytes.json";
const BANGLA_TIMESTAMPS_URL =
  "https://raw.githubusercontent.com/Madrasatul-Muslimeen/Madrasatul-Muslimeen.github.io/refs/heads/main/gtaf_bangla_timestamps.json";

const WAQIAH_AUDIO_URL = "/tools/quran-data-pull/output/audio/waqiah.webm";
const WAQIAH_TIMESTAMPS_URL = "/tools/quran-data-pull/output/waqiah-timestamps.json";
// The Owner, 30 Nov 2026 (demo tick 1A): every run that starts a sūrah opens with Aʿūdhu billāh, ONE clip for every reciter, cut from the Owner's own
// Sūrah al-Wāqiʿah recording (its first 3.1 s); the Basmalah that follows is the reciter's own.
export const AUDHU_AUDIO_URL = "/tools/quran-data-pull/output/audio/audhu.mp3";
const WAQIAH_READY = true; // the Owner chose A (this repository) for MSA · QR J121; the file is tools/quran-data-pull/output/audio/waqiah.webm

export const RECITERS = {
  ar: {
    id: "ar",
    label: "Abdullah Basfar (Arabic)",
    lang: "ar",
    kind: "direct",
    // Confirmed complete 5 Aug 2026: archive.org item
    // abdullah-ali-basfar.ayahbyayah (superseding the old abdullah-ali-basfar
    // item, which was only 85% uploaded and capped every long surah early --
    // e.g. surah 2 stopped at ayah 189/286). Verified via the item's own
    // metadata: 6,314 numbered files, all 114 surahs present, surah 2 runs
    // the full 1-286. Flat SSSAAA.mp3 naming (same convention as the English
    // Ibraheem Walk item below), not the old item's folder-per-surah layout.
    // Each surah also carries a "000" bismillah/istiadhah track ahead of
    // ayah 1 -- unused here since callers only ever request real ayah
    // numbers (1-based), never 0.
    perAyahUrl: (surah, ayah) =>
      `https://archive.org/download/abdullah-ali-basfar.ayahbyayah/${String(surah).padStart(3, "0")}${String(ayah).padStart(3, "0")}.mp3`,
    surahUrl: null, // no confirmed whole-surah file for this reciter -- callers fall back to a per-ayah playlist
  },
  en_ibraheemwalk: {
    id: "en_ibraheemwalk",
    label: "Ibraheem Walk (English)",
    kind: "direct",
    // Confirmed complete 2 Aug 2026: archive.org item
    // quran.eng.mp3.AyahbyAyah.audio.ibraheem-walk -- all 114 surahs, all
    // 6,236 real ayahs present (verified against surah-index.json's real
    // per-surah counts), flat SSSAAA.mp3 naming (everyayah.com's classic
    // convention -- 3-digit surah + 3-digit ayah, zero-padded). Real
    // per-ayah playback + loop for English, for the first time.
    perAyahUrl: (surah, ayah) =>
      `https://archive.org/download/quran.eng.mp3.AyahbyAyah.audio.ibraheem-walk/${String(surah).padStart(3, "0")}${String(ayah).padStart(3, "0")}.mp3`,
    surahUrl: null, // no single whole-surah file in this item -- playSurah() falls back to a per-ayah playlist
  },
  en_kevanbrighting: {
    id: "en_kevanbrighting",
    label: "Kevan Brighting (English, whole surah only)",
    kind: "direct",
    perAyahUrl: null, // whole-surah only -- no ayah-timing data exists for this recording
    surahUrl: (surah) => `https://archive.org/download/al-quran-eng-mp3-audio/${encodeURIComponent(ENGLISH_FILENAMES[surah - 1])}`,
  },
  bn: {
    id: "bn",
    label: "Shareef Bayezid Mahmud (Bangla)",
    kind: "segmented",
    // Verified against the item's own file list (round 3 bug fix, 8 Aug
    // 2026): surahs 1-100 live under BANGLA_FOLDER as "001.mp3".."100.mp3",
    // but surahs 101-114 were uploaded later straight at the item root as
    // "101.mp3".."114.mp3", no subfolder -- not a naming convention, just
    // how the archive.org item is actually laid out.
    surahUrl: (surah) =>
      surah <= 100
        ? `https://archive.org/download/ShareefBayezidMahmud/${encodeURIComponent(BANGLA_FOLDER)}/${String(surah).padStart(3, "0")}.mp3`
        : `https://archive.org/download/ShareefBayezidMahmud/${surah}.mp3`,
    timestampsUrl: BANGLA_TIMESTAMPS_URL,
    // J95: frame-exact byte ranges per āyah (tools/quran-data-pull/build-bn-audio-bytes.mjs), so an āyah is played as
    // its own clip instead of by seeking the whole-surah VBR file, which the browser can only place by estimate.
    byteMapUrl: BANGLA_BYTES_URL,
  },
  // MSA · QR J121: the Owner's own recording of Sūrah al-Wāqiʿah (56), one file, played āyah by āyah from the times found
  // in its pauses (tools/quran-data-pull/output/waqiah-timestamps.json). It covers sūrah 56 ONLY, so every place that
  // offers a reciter asks reciterOffersSurah() first. No byteMapUrl: it plays by seek + boundary, like a whole-surah file.
  // `ready` stays false until the audio file itself is in place (MSA · QR J121 n121i), so nothing offers a dead reciter.
  waqiah: {
    id: "waqiah",
    label: "ZikrullahTV Studio (Sūrah al-Wāqiʿah only)",
    lang: "ar",
    kind: "segmented",
    onlySurahs: [56],
    // The recording says the Basmalah before āyah 1 (3.44 s to 9.2 s, where 56:1 starts): that is this reciter's own Basmalah for the opening (see playOpening()).
    // 3 Dec 2026 (the Owner: ayah 1 lit while the Basmalah still sounds): the Basmalah's own tail fades out to about 9.0 s and ayah 1's voice begins at 9.45 s (measured on the file: the
    // quietest stretch, 9.1 to 9.4 s, is the true seam), so the Basmalah runs to 9.2 s and āyah 1 starts there, not at 8.57 s while the tail still sounds.
    openingSpan: { fromMs: 3440, toMs: 9200 },
    // The Owner, 2 Dec 2026 ("Auju n Bismillah would be from Waqia"): the recording also says Aʿūdhu billāh first (0.3 s to 3.44 s, the dip at 3.4 s between them is measured),
    // so a run on this sūrah takes BOTH from the recording instead of the shared Aʿūdhu clip.
    // It starts at 0, not 0.3 s: the voice comes in at 0.45 s, and a phone that wakes its speaker (or a Bluetooth one) swallows the first fraction of a second after play(): "Aʿūdhu gets cut".
    audhuSpan: { fromMs: 0, toMs: 3440 },
    ready: WAQIAH_READY,
    fileExt: ".webm", // what a downloaded copy is called (the recording is Opus in a .webm, not an mp3)
    bytes: 13036416, // the size of the one recording in this repository, for "about N MB" before it is saved (recitation-offline.js)
    surahUrl: (surah) => (surah === 56 ? WAQIAH_AUDIO_URL : null),
    timestampsUrl: WAQIAH_TIMESTAMPS_URL,
  },
};

/** False when a reciter covers only some sūrahs and this is not one of them. Every reciter picker must ask. */
export function reciterOffersSurah(reciterId, surahNum) {
  const r = RECITERS[reciterId];
  if (!r) return false;
  return !r.onlySurahs || r.onlySurahs.includes(Number(surahNum));
}

/** True once a reciter's real audio source has actually been filled in above. */
export function reciterIsReady(reciterId) {
  const r = RECITERS[reciterId];
  if (!r || r.ready === false) return false;
  if (r.kind === "direct") return !!(r.perAyahUrl || r.surahUrl);
  if (r.kind === "segmented") return !!(r.surahUrl && r.timestampsUrl);
  return false;
}

/** True if this reciter can play a single ayah in isolation (vs. whole-surah only). */
export function reciterSupportsSingleAyah(reciterId) {
  const r = RECITERS[reciterId];
  if (!r || r.ready === false) return false;
  return r.kind === "segmented" ? !!(r.surahUrl && r.timestampsUrl) : !!r.perAyahUrl;
}

// Shell round 26 -- a real, valid, zero-length WAV, inline. It exists for
// unlockAudio() below: calling play() on an <audio> element that has NO source
// at all does not merely fail quietly, it runs the browser's resource-selection
// algorithm, which fails and fires a real `error` event carrying code 4 ("the
// audio source isn't available"). That is a genuine cause of the owner's
// phantom prompt -- an error dialog for a file nobody ever asked to play -- and
// it also tore down currentRange/currentPlaylist through the error listener
// below, killing playback that was about to start. Handing the unlock tap a
// source that really does load, and finishes instantly, removes both.
const SILENT_SRC = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

let audioEl = null;
let loopEnabled = false;
let currentPlaylist = null; // legacy single-shot playlist shape, kept only so playAyah()/playSurah() have something to null out -- currentRange below is what actually drives auto-advance now
let currentRange = null; // { surahNum, ayahs: [...], index, reciterId } -- drives ayah-by-ayah auto-advance for BOTH direct (one file per ayah) and segmented (seek+boundary) reciters
let currentBoundaryListener = null; // the one active timeupdate listener for segmented playback, tracked so switching ayah/reciter never leaves a stale one (with a stale endMs) attached alongside a new one
const timestampsCache = new Map(); // reciterId -> Promise<raw timestamp map>; one entry per segmented reciter, so a second reciter never reads the first one's times
let byteMapCache = null; // J95: Promise<the āyah byte map, or null when it could not be read (the seek path is used then)>
const clipCache = new Map(); // J95: "surah:ayah" -> Promise<blob: URL of that āyah's own bytes>, the last few only
let segToken = 0; // J95: bumped by every new play or stop, so a clip that arrives late never starts over a newer request
let onPlaybackError = null;
let onTimingNote = null; // J95 E -- see setTimingNoteHandler()
let onAyahChange = null;
let onOpeningStep = null; // the Owner, 30 Nov 2026 -- see setOpeningStepHandler()
let onPlaybackState = null; // shell round 21 -- see setPlaybackStateHandler()
let oneShotActive = false; // true only while playOneAndWait() owns the shared <audio> element -- see handleEnded() below
let atEndOfRun = false; // shell round 26 -- see isPaused()
let userPaused = false; // QR Lead, 28 Oct 2026 -- see isRunContinuing()
let inGap = false; // a "Pause between" silence is running -- see gapWait()
let currentMediaUrl = null; // shell round 26 -- the ONE record of what the shared element was last pointed at; see setMediaSource()
let nowPlaying = null; // { surahNum, ayahNum, reciterId } -- what a failure message names
let lastFailure = { key: "", at: 0 }; // shell round 26 -- see reportFailure()
let pendingFailure = null; // shell round 27 -- a failure held back long enough for a retry to make it moot

/**
 * Phase 5 fix (owner round-2 click-through, 6 Aug 2026): "on a whole Surah
 * choice, only first Ayah appears" / "text shows something different, not
 * the Ayah playing" -- playAyahRange/playDrill were auto-advancing the
 * AUDIO correctly all along, but nothing ever told the calling page which
 * ayah was actually sounding, so the visible ayah/text panel stayed frozen
 * on whatever ayah was showing when playback started. Registers a callback
 * fired with (surahNum, ayahNum) every time a range or drill sequence
 * starts playing a new ayah, direct or segmented alike.
 */
export function setAyahChangeHandler(fn) {
  onAyahChange = fn;
}

/**
 * The Owner, 30 Nov 2026: a run that starts a sūrah says Aʿūdhu billāh, then the Basmalah, before its first āyah. This callback is told which one is
 * sounding -- (surahNum, "taawwudh" | "basmalah") when a step starts and (surahNum, null) when the opening is over -- so the page can mark that block.
 */
export function setOpeningStepHandler(fn) {
  onOpeningStep = fn;
}

/**
 * Registers a callback for playback failures that happen after play()
 * already resolved -- a network drop mid-file, a source that turns out not
 * to exist, a corrupt/undecodable file. None of those reject play()'s own
 * promise (that promise is about starting playback, not finishing it), so
 * without this a real failure just goes silent. Same idea as I15 ("a failed
 * write must reach the user, never console.error alone") applied to audio.
 */
export function setPlaybackErrorHandler(fn) {
  onPlaybackError = fn;
}

/**
 * J95 E (the Owner, 25 Oct 2026). Called with what the sounding Bangla clip is, whenever that changes:
 *   { kind: "unchecked", surahNum, from, to }   one āyah whose timing is not checked against this recording yet
 *   { kind: "stretch", surahNum, from, to }     āyāt from..to play together, the nearest checked stretch
 *   null                                        anything else (a checked āyah, another reciter, stopped)
 * so the page can say so under the player. Only the Bangla reciter ever sends a note.
 */
export function setTimingNoteHandler(fn) {
  onTimingNote = fn;
}
let lastNoteKey = "";
function timingNote(note) {
  const key = note ? `${note.kind}:${note.surahNum}:${note.from}-${note.to}` : "";
  if (key === lastNoteKey) return;
  lastNoteKey = key;
  if (onTimingNote) onTimingNote(note);
}

/**
 * Shell round 21 — registers a callback fired whenever playback starts,
 * pauses or ends, from ANY cause: a click, a clip finishing on its own, a
 * playlist advancing, a drill step. It exists because the reading screen's
 * Play button now doubles as Pause, and a merged button that only updates
 * when it is clicked lies the moment audio stops by itself.
 *
 * Deliberately argument-free: the caller already has isPlaying()/isPaused()
 * and should read the truth rather than be handed a snapshot that could be
 * one event out of date.
 */
export function setPlaybackStateHandler(fn) {
  onPlaybackState = fn;
}

// Translated (I11/I15): a Bangla-only reader cannot act on an English reason
// any more than on no reason at all. The reciter's own name inside the message
// stays as it is -- a person's name is not translated.
function describeMediaError(code) {
  switch (code) {
    case 1: return t("playback was aborted");
    case 2: return t("a network error interrupted the download");
    case 3: return t("the file could not be decoded — it may be corrupt or an unsupported format");
    case 4: return t("the audio source isn't available — the file may not exist at that address");
    default: return t("an unknown playback error occurred");
  }
}

/** What a play() rejection actually means, in the same words as the media-error
    codes above -- so the SAME failure arriving down both roads (the element's
    `error` event and the rejected play() promise) produces one identical
    sentence, which is what lets reportFailure() collapse them into one prompt. */
function describePlayRejection(err) {
  if (err?.name === "NotSupportedError") return describeMediaError(4);
  if (err?.name === "NotAllowedError") return t("the browser blocked playback until you press play again");
  return err?.message || describeMediaError(0);
}

/** Names what failed, so "it didn't play" becomes something the owner can act
    on: which reciter, which ayah. Without this, a missing file in one reciter's
    archive looks exactly like a broken app. */
function playbackTarget() {
  if (!nowPlaying) return null;
  const { surahNum, ayahNum, reciterId } = nowPlaying;
  const reciter = RECITERS[reciterId]?.label ?? reciterId;
  return ayahNum
    ? t("{reciter}, Surah {surah}, Ayah {ayah}", { reciter, surah: num(surahNum), ayah: num(ayahNum) })
    : t("{reciter}, Surah {surah}", { reciter, surah: num(surahNum) });
}

/**
 * Shell round 26 -- ONE failure, ONE prompt, and the caller can tell it has
 * already been shown.
 *
 * The owner's own screenshots are two dialogs, back to back, for a single file
 * that would not load: the element's `error` event alerted "the audio source
 * isn't available", and the play() promise rejecting alerted the browser's own
 * "Failed to load because no supported source was found". Both roads lead here
 * now, saying the same sentence, and the second one inside two seconds is
 * dropped.
 *
 * Returns the Error it reported, marked `reported`, so a caller that has to
 * reject (the drill sequencer, which must stop rather than spin through the
 * rest of the surah) can do so without the page alerting it a second time.
 */
function reportFailure(reason, meta = {}) {
  const target = playbackTarget();
  // PCF MSA J120 O5: with no internet the reason is not a broken file, so say so plainly (and in Bangla).
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  const message = offline
    ? t("Recitation needs the internet.")
    : target
      ? t("Couldn't play {what}: {reason}.", { what: target, reason })
      : t("Couldn't play this audio: {reason}.", { reason });
  const err = new Error(message);
  err.reported = true;
  err.mediaFailure = true;
  const now = Date.now();
  if (message === lastFailure.key && now - lastFailure.at < 2000) return err;
  lastFailure = { key: message, at: now };
  // Shell round 27 -- HELD for a moment rather than shown at once. Every load
  // here is retried once (see loadRetry below), and a hiccup that the retry
  // fixes should never have interrupted the reader with a prompt at all: if
  // sound starts within this window, cancelPendingFailure() throws the message
  // away. A failure that really is a failure is announced a beat later, which
  // costs nothing.
  clearTimeout(pendingFailure?.timer);
  pendingFailure = {
    url: currentMediaUrl,
    timer: setTimeout(() => {
      pendingFailure = null;
      if (onPlaybackError) onPlaybackError(message, meta);
    }, 700),
  };
  return err;
}

/**
 * THE FILE THAT FAILED is really playing now, so whatever went wrong fixed
 * itself and the reader never needs to hear about it.
 *
 * Comparing the url is what makes this correct rather than merely convenient
 * (caught by a test): with two reciters, the next thing to start playing after
 * a Bangla file fails is the ARABIC one -- and cancelling on any playback at
 * all would swallow the explanation for why Bangla went quiet.
 */
function cancelPendingFailure() {
  if (!pendingFailure || pendingFailure.url !== currentMediaUrl) return;
  clearTimeout(pendingFailure.timer);
  pendingFailure = null;
  lastFailure = { key: "", at: 0 }; // it was never shown, so it must not suppress a later repeat
}

/**
 * Shell round 27 -- ONE silent retry on a load that fails.
 *
 * The owner's case: a Range playing Arabic and Bangla, paused, then played
 * again -- and the Bangla file, which had been playing perfectly a moment
 * earlier, came back "not available" and stopped everything. A file that
 * worked and then did not is a transient failure (a dropped connection, a
 * range request archive.org refused on the way back, a mobile browser
 * releasing a paused media resource), and the honest answer to a transient
 * failure is to ask again before telling anyone.
 *
 * Forgetting currentMediaUrl is the point: it is what makes the element
 * genuinely reload rather than decide it already has the file.
 */
function loadRetry(el, url) {
  currentMediaUrl = null;
  setMediaSource(el, url);
}

/**
 * Every place this module starts playback goes through here, so a rejected
 * play() is reported exactly once, in the same words as the error event, and
 * handed back marked. An AbortError is NOT a failure: it is what the browser
 * throws when a new load interrupts one already in flight, which is normal
 * every time playback moves to the next ayah.
 */
/**
 * Point the element at a file and play it, asking a second time if the first
 * attempt fails to load (round 27 -- see loadRetry). Every direct-reciter path
 * goes through here, so "one retry" is one rule rather than four copies.
 */
function playUrl(el, url) {
  setMediaSource(el, url);
  return startPlayback(el).catch((err) => {
    if (err?.name === "AbortError" || !err?.mediaFailure) throw err;
    loadRetry(el, url);
    return startPlayback(el);
  });
}

function startPlayback(el) {
  atEndOfRun = false;
  // A pause taken while a run was between two āyāt (isRunContinuing) holds: the next āyah, arriving after its seek,
  // waits for ▶ (resume() clears the flag) instead of starting by itself.
  if (userPaused && drillAbortController) return Promise.resolve();
  const p = el.play();
  if (!p || typeof p.catch !== "function") return Promise.resolve();
  return p.catch((err) => {
    if (err?.name === "AbortError") return;
    throw reportFailure(describePlayRejection(err), { name: err?.name });
  });
}

function clearBoundaryListener() {
  if (audioEl && currentBoundaryListener) audioEl.removeEventListener("timeupdate", currentBoundaryListener);
  currentBoundaryListener = null;
  if (boundaryClock) { clearInterval(boundaryClock); boundaryClock = null; }
}

// The Owner, 3 Dec 2026 (al-Wāqiʿah: "Aʿūdhu gets cut", the next block lit while the last still sounds). `timeupdate` fires only about every 250 ms, so a boundary was noticed up to a
// quarter of a second late: the reciting went on into the next stretch, was paused, and the next step started that stretch again. A 20 ms clock beside it notices the boundary
// within a few milliseconds. One clock at a time: clearBoundaryListener() stops it with the listener.
let boundaryClock = null;

// The Owner, 3 Dec 2026: Aʿūdhu, the Basmalah and āyah 1 are ONE unbroken stretch of the al-Wāqiʿah recording. Pausing at each seam threw away the end of what was still to be
// heard (the output holds a fraction of a second more than the clock shows: "Aʿūdhu gets cut"), and starting the next step from a seek replayed a piece of it. The opening
// now leaves the recording PLAYING at its end and hands the clock to the next step, which, when it is the same recording starting where the opening stopped, simply carries on.
// Nobody claiming it within 600 ms (a translation went first, the run was stopped) pauses it.
let continuation = null; // { url, atMs, guard }
function dropContinuation() { if (continuation) { clearTimeout(continuation.guard); continuation = null; } }
/** Takes the hand-over (and cancels its guard). Returns it, or null when there is none. */
function takeContinuation() { const c = continuation; dropContinuation(); return c; }
function leaveRecordingPlaying(el, url, atMs) {
  dropContinuation();
  const me = { url, atMs, guard: null };
  me.guard = setTimeout(() => { if (continuation === me) { continuation = null; el.pause(); } }, 600);
  continuation = me;
}
/** True when `c` is a hand-over of THIS recording that stopped where this step starts, and the element is still playing it. */
function continuesFrom(c, el, url, startMs) {
  return !!c && c.url === url && Math.abs(c.atMs - startMs) <= 60 && currentMediaUrl === url && !el.paused && !el.error;
}

function armBoundary(el, handler) {
  clearBoundaryListener();
  currentBoundaryListener = handler;
  el.addEventListener("timeupdate", handler);
  boundaryClock = setInterval(handler, 20);
}

/**
 * The ONE place the shared element's source is ever set. Round 4 (Aug 2026)
 * removed a hand-tracked `dataset.segUrl` flag because other code paths set
 * `el.src` directly and left it stale, and used the element's own `currentSrc`
 * instead; round 26 found the other end of that trade. `currentSrc` is only
 * updated when the browser reaches a stable state, so straight after a source
 * is assigned it still names the PREVIOUS file -- and seekTo(), asking
 * "different file?", was answered "no" and skipped the load entirely. That was
 * reachable in real use: any Play following a failed one.
 *
 * A tracked value is right after all -- as long as there is exactly one writer,
 * which is what this function is. Nothing else in this module assigns el.src.
 */
function setMediaSource(el, url) {
  currentMediaUrl = url;
  el.src = localBlobUrls.get(url) ?? url; // a recording kept on this device plays from the kept copy (no network)
}

// The Owner, 2 Dec 2026 ("Enable both Archive and offline options" for ZikrullahTV Studio): the Wāqiʿah recording lives in this repository, not on archive.org,
// so when the reader has SAVED it for offline (recitation-offline.js puts it in the worker's mm-audio cache) it is played from that kept copy. Nothing changes
// for a reader who has not saved it, or for any archive.org reciter: they still stream.
const LOCAL_RECITATION_RE = /^\/tools\/quran-data-pull\/output\/audio\/[^/]+\.webm$/;
const localBlobUrls = new Map();
let localCacheName = null; // the worker's recitation cache: told by recitation-offline.js (the one place that names it), so this file never spells it
export function setLocalRecitationCache(name) { localCacheName = name; }
export function isLocalRecitationUrl(u) { return typeof u === "string" && LOCAL_RECITATION_RE.test(u); }
async function prepareLocalSource(url) {
  // The Owner, 11 Dec 2026 (airplane mode, Al-Fātiḥah: "Recitation needs the internet" before the sūrah played): the Aʿūdhu clip is kept on the device by
  // "Save for offline" (offline-files.json lists it), but nothing played it from there, so with no internet it went to the network and failed. It is looked
  // up in whichever cache holds it; online and not kept, it streams as before.
  const own = isLocalRecitationUrl(url) && localCacheName;
  if ((!own && url !== AUDHU_AUDIO_URL) || localBlobUrls.has(url) || typeof caches === "undefined") return;
  try {
    const hit = await caches.match(new URL(url, location.href).href, own ? { cacheName: localCacheName } : undefined);
    if (hit) localBlobUrls.set(url, URL.createObjectURL(await hit.blob()));
  } catch { /* no kept copy: stream as usual */ }
}
/** The kept copy was removed: let go of its memory, so the next play streams again. */
export function forgetLocalRecitation(url) {
  const b = localBlobUrls.get(url);
  if (b) { try { URL.revokeObjectURL(b); } catch { /* nothing to free */ } localBlobUrls.delete(url); }
  if (currentMediaUrl === url) currentMediaUrl = null; // the shared element still holds the old copy: make the next play load again
}

/** True while the shared element is holding nothing but the silent unlock clip. */
function isSilentUnlock() {
  return currentMediaUrl === SILENT_SRC;
}

function ensureAudioEl() {
  if (!audioEl) {
    audioEl = new Audio();
    applyRate(audioEl);
    audioEl.addEventListener("ended", handleEnded);
    // Shell round 21: one button is Play AND Pause now, so its label has to
    // follow the audio's REAL state rather than whatever the last click
    // implied. Without this it goes stale the moment a clip finishes on its
    // own -- the button would sit there reading "Pause" with nothing playing.
    // "error" is in this list for a reason found in round 22: a failed load
    // fires `play` first and `error` after, so without it the button sat there
    // reading "Pause" while nothing was playing and nothing ever would.
    for (const ev of ["play", "playing", "pause", "ended", "emptied", "error", "abort"]) {
      audioEl.addEventListener(ev, () => { if (onPlaybackState) onPlaybackState(); });
    }
    // Round 27: sound really started, so any failure being held back (see
    // reportFailure) was a hiccup the retry fixed -- throw it away unshown.
    audioEl.addEventListener("playing", cancelPendingFailure);
    audioEl.addEventListener("error", () => {
      // The silent unlock clip is not a recitation and its troubles are not the
      // reader's business -- and it must never tear down a run that is starting.
      if (isSilentUnlock()) return;
      currentPlaylist = null;
      currentRange = null;
      clearBoundaryListener();
      reportFailure(describeMediaError(audioEl.error?.code), { code: audioEl.error?.code });
    });
  }
  return audioEl;
}

function handleEnded() {
  // Round 4 bug fix (owner click-through, 8 Aug 2026): this listener is
  // permanent -- attached once, when the shared <audio> element is first
  // created -- so it used to fire on every 'ended' event including ones
  // that belong to a drill step (playOneAndWait). If Loop was left on from
  // an earlier, unrelated bit of testing, a direct reciter's clip finishing
  // mid-drill would get replayed from here *as well as* resolving the
  // drill's own await on the same event -- observed as a reciter playing
  // twice while its neighbours played once. playOneAndWait owns 'ended'
  // handling for its own step; this global playlist/range/loop machinery
  // must stay out of the way while it's active.
  if (oneShotActive) return;
  // The unlock clip is zero-length, so it "ends" the instant it starts. It is
  // not a recitation: it must not be looped, advanced or counted as a run.
  if (isSilentUnlock()) return;
  if (currentRange) {
    advanceRange();
    return;
  }
  if (loopEnabled && audioEl) {
    audioEl.currentTime = 0;
    startPlayback(audioEl).catch(() => {});
    return;
  }
  if (currentPlaylist && currentPlaylist.index < currentPlaylist.urls.length - 1) {
    currentPlaylist.index++;
    setMediaSource(audioEl, currentPlaylist.urls[currentPlaylist.index]);
    startPlayback(audioEl).catch(() => {});
    return;
  }
  atEndOfRun = true; // nothing left to play: the next Play starts afresh, it does not "resume"
}

// J198 stage 1b: the reader's speed (Approach Card). Kept on the element's default too, so loading the next file does not put it back to 1x.
let playbackRate = 1;
function applyRate(el) { el.defaultPlaybackRate = playbackRate; el.playbackRate = playbackRate; }
export function setPlaybackRate(rate) { playbackRate = [0.75, 1, 1.25].includes(rate) ? rate : 1; if (audioEl) applyRate(audioEl); }
export function getPlaybackRate() { return playbackRate; }

// J196: told when an āyah (or a Bangla stretch of āyāt) has played to its END in a run, never on a stop or a failure.
let onAyahFinished = null;
export function setAyahFinishedHandler(fn) { onAyahFinished = fn; }

export function setLoop(enabled) {
  loopEnabled = enabled;
}
/** J200: Quick Task repeats one āyah and then puts the reader's own repeat choice back. */
export const getLoop = () => loopEnabled;

/** Play a single ayah (direct reciters with a perAyahUrl -- Arabic, English Ibraheem Walk). Standalone -- not part of a range, just finishes and stops. */
export function playAyah(surahNum, ayahNum, reciterId) {
  const reciter = RECITERS[reciterId];
  if (!reciter || reciter.kind !== "direct" || !reciter.perAyahUrl) {
    throw new Error(`"${reciterId}" has no per-ayah audio configured yet.`);
  }
  segToken++;
  currentPlaylist = null;
  currentRange = null;
  clearBoundaryListener();
  const el = ensureAudioEl();
  nowPlaying = { surahNum, ayahNum, reciterId };
  return playUrl(el, reciter.perAyahUrl(surahNum, ayahNum));
}

function playCurrentRangeAyah() {
  const { surahNum, ayahs, index, reciterId } = currentRange;
  const ayahNum = ayahs[index];
  if (onAyahChange) onAyahChange(surahNum, ayahNum);
  const reciter = RECITERS[reciterId];
  if (reciter.kind === "segmented") return playSegmentedAyahInternal(surahNum, ayahNum, reciterId);
  segToken++;
  clearBoundaryListener();
  const el = ensureAudioEl();
  nowPlaying = { surahNum, ayahNum, reciterId };
  return playUrl(el, reciter.perAyahUrl(surahNum, ayahNum));
}

function advanceRange() {
  if (!currentRange) return;
  if (currentRange.index < currentRange.ayahs.length - 1) {
    currentRange.index++;
    playCurrentRangeAyah().catch(() => {}); // already reported; the run has ended either way
    return;
  }
  if (loopEnabled) {
    currentRange.index = 0;
    playCurrentRangeAyah().catch(() => {});
    return;
  }
  currentRange = null;
  clearBoundaryListener();
  if (audioEl) audioEl.pause();
  atEndOfRun = true;
}

/**
 * Play a run of ayahs, auto-advancing from one to the next until the range
 * ends (or looping the whole range, if loop is on) -- works for BOTH direct
 * per-ayah reciters (Arabic, English Ibraheem Walk) and segmented reciters
 * (Bangla: one file per surah, seek + boundary per ayah). This is what
 * "Play whole surah" actually calls for any reciter with per-ayah playback
 * at all -- see playSurah() for the one reciter (English Kevan Brighting)
 * that has only a single whole-surah file and never needs to advance.
 */
export function playAyahRange(surahNum, fromAyah, toAyah, reciterId) {
  if (!reciterSupportsSingleAyah(reciterId)) {
    throw new Error(`"${reciterId}" can't play ayah by ayah -- use playSurah() for its single whole-file playback instead.`);
  }
  const ayahs = [];
  for (let a = fromAyah; a <= toAyah; a++) ayahs.push(a);
  currentPlaylist = null;
  atEndOfRun = false;
  currentRange = { surahNum, ayahs, index: 0, reciterId };
  return playCurrentRangeAyah();
}

/** Play the reciter's single whole-surah file if that's all it has (English Kevan Brighting -- one continuous file, nothing to advance between); otherwise play the whole surah ayah-by-ayah via playAyahRange, which auto-advances for both direct and segmented reciters. */
export function playSurah(surahNum, reciterId, ayahCount) {
  const reciter = RECITERS[reciterId];
  if (reciter?.kind === "direct" && reciter.surahUrl && !reciter.perAyahUrl) {
    segToken++;
    currentPlaylist = null;
    currentRange = null;
    clearBoundaryListener();
    const el = ensureAudioEl();
    nowPlaying = { surahNum, ayahNum: null, reciterId };
    return playUrl(el, reciter.surahUrl(surahNum));
  }
  if (!ayahCount) throw new Error("playSurah: no whole-surah file for this reciter, and no ayahCount given to play it ayah by ayah.");
  return playAyahRange(surahNum, 1, ayahCount, reciterId);
}

/** { surahNumber(string) -> [{verse_key, timestamp_from, timestamp_to}, ...] }, ms-based, one shared shape across segmented reciters for now. */
async function getTimestamps(reciterId) {
  const reciter = RECITERS[reciterId];
  if (!reciter?.timestampsUrl) throw new Error(`"${reciterId}" has no ayah-timing data configured yet.`);
  if (!timestampsCache.has(reciterId)) {
    timestampsCache.set(reciterId, fetch(reciter.timestampsUrl).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status} loading timestamps for "${reciterId}".`);
      return res.json();
    }).catch((err) => { timestampsCache.delete(reciterId); throw err; }));
  }
  return timestampsCache.get(reciterId);
}

/**
 * Warms the (~460KB) Bangla ayah-timing map so that the `await
 * getTimestamps()` inside playSegmentedAyah() resolves from memory -- a
 * microtask, not a network round trip -- by the time anyone taps Play.
 *
 * WHY THAT MATTERS, and why this is not simply deleted: browsers only allow
 * audio.play() through without blocking it when it runs inside (or very soon
 * after) a real user gesture. An `await` on a genuine network fetch between
 * the Play tap and el.play() can break that association and get the play()
 * promise silently rejected. So the fetch has to happen BEFORE the tap.
 *
 * LOAD SPEED (v07.39, owner's call: "giving priority in loading speed").
 * This used to run automatically the moment this module loaded -- which
 * meant 460KB downloaded on every single visit to the app's landing page,
 * whether or not the person ever played Bangla audio, competing for a
 * phone's bandwidth with everything the page actually needed to draw.
 *
 * Now the page calls it on a real user gesture that always PRECEDES a Play
 * tap: opening the Listening settings card (which is the only place Play
 * lives) and choosing a reciter. Both leave ample time for a 460KB fetch,
 * and neither is on the load path -- so someone who never opens Listening
 * settings never downloads it at all.
 *
 * Idempotent and best-effort: getTimestamps() caches the in-flight promise,
 * so calling this repeatedly costs nothing, and a real failure still
 * surfaces to the person at click time rather than being swallowed here.
 */
export function warmSegmentedTimestamps() {
  for (const reciter of Object.values(RECITERS)) {
    if (reciter.kind === "segmented" && reciter.timestampsUrl) {
      getTimestamps(reciter.id).catch(() => {});
    }
  }
}

/**
 * Seeks an <audio> element to a position, waiting for loadedmetadata first
 * if the src just changed -- setting currentTime before the browser knows
 * the media's seekable range is silently ignored in some browsers.
 *
 * Round 4 bug fix (owner click-through, 8 Aug 2026): this used to track
 * "did the src just change" with a hand-set `el.dataset.segUrl` flag that
 * only this function ever wrote. Every OTHER path that plays audio on the
 * same shared element (direct reciters in playAyah/playCurrentRangeAyah/
 * playOneAndWait) sets `el.src` directly and never touched that flag -- so
 * after a drill stepped Arabic -> English -> Bangla, dataset.segUrl still
 * named the Bangla surah file from an earlier round while el.src was
 * actually pointing at whatever direct reciter played last. The next
 * Bangla turn compared the (stale-but-matching) flag, decided nothing had
 * changed, and just set currentTime on the wrong loaded file -- audibly,
 * "Bangla doesn't play at all". That fix read the element's own `currentSrc`
 * instead; round 26 replaced it again with setMediaSource()'s single tracked
 * value, because `currentSrc` lags a source assignment by a task -- see that
 * function's own note. The lesson from round 4 still holds and is what makes
 * this safe: one writer, or a tracked value goes stale.
 */
function seekTo(el, url, seconds) {
  // `el.error` is part of the question (round 26, found by a test): after a
  // load FAILS the element still names the file that failed -- so asking only
  // "is this a different file?" answered no, no reload was attempted, and
  // pressing Play again did nothing at all for the rest of the session.
  if (currentMediaUrl !== url || el.error) {
    return prepareLocalSource(url).then(() => new Promise((resolve, reject) => {
      // Shell round 26 -- TWO real defects fixed here, both invisible until a
      // file actually fails to load (which is exactly the owner's case):
      //
      //   1. This used to listen for `loadedmetadata` and nothing else. A load
      //      that FAILS never fires it, so the promise stayed pending for ever:
      //      the await above it never returned, the drill's Play button stayed
      //      disabled, and nothing ever told the reader why. Now an `error`
      //      rejects it, reported once through the same channel as everything
      //      else.
      //   2. The `{ once: true }` listener survived a failed load, so the NEXT
      //      successful load fired it and seeked to the PREVIOUS ayah's
      //      position -- audibly, Bangla starting in the wrong place.
      //      Both listeners are removed together now, whichever fires.
      let tried = 0;
      const cleanup = () => {
        el.removeEventListener("loadedmetadata", onMeta);
        el.removeEventListener("error", onErr);
      };
      const onMeta = () => { cleanup(); el.currentTime = seconds; resolve(); };
      const onErr = () => {
        // Round 27 -- ask once more before giving up. A surah file that was
        // playing a moment ago and now will not load is the owner's own
        // pause-then-replay case, and it is usually transient.
        if (tried++ === 0) { loadRetry(el, url); return; }
        cleanup();
        reject(reportFailure(describeMediaError(el.error?.code), { code: el.error?.code }));
      };
      el.addEventListener("loadedmetadata", onMeta);
      el.addEventListener("error", onErr);
      setMediaSource(el, url); // setting src triggers the load that will fire one of the two above
    }));
  }
  el.currentTime = seconds;
  return Promise.resolve();
}

/**
 * J95 (the Owner: "Bangla audio sometimes plays part of the previous āyah and part of the next"). The Bangla files are
 * VBR MP3s, one per surah; a browser seeks one by ESTIMATE (a 100-point Xing table, or none at all in 002), and the
 * MSA Architect measured the element landing up to 147 s early in Al-Baqarah. So each āyah is fetched as its own byte
 * range (frame-exact offsets from bn-audio-bytes.json, the starts lined up with this recording's pauses) and played
 * from 0 to its own end: no seek, no boundary listener, ~100 KB instead of an 82 MB stream.
 *
 * Resolves to a blob: URL, or null when there is no map, no row, or the server ignored the Range (then the old seek
 * path plays, as before). A network failure rejects, and is reported like any other load failure (I15).
 */
function getByteMap(reciter) {
  if (!reciter?.byteMapUrl || typeof fetch !== "function") return Promise.resolve(null);
  if (!byteMapCache) {
    byteMapCache = fetch(reciter.byteMapUrl)
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .then((map) => { if (!map?.surahs) byteMapCache = null; return map?.surahs ? map : null; });
  }
  return byteMapCache;
}

/**
 * J95 E -- what one play of this āyah covers. A row's third field is 1 (checked against this recording), 2 (not
 * checked, but its own map times sit in the recording's pauses) or 0 (not checked). An āyah plays its own row when its
 * start and the next āyah's start are both usable (1 or 2); otherwise it plays the nearest CHECKED STRETCH, from the
 * last usable start at or before it to the next usable start after it (or the end of the file), so a guessed boundary
 * never cuts a word. That includes a checked āyah followed by unchecked ones: its own end is a guess.
 * Returns { bytes: [start, endExclusive], from, to, note } or null when there is no row.
 */
export function bnSpan(map, surahNum, ayahNum) {
  const s = map?.surahs?.[String(surahNum)];
  const rows = s?.ayahs;
  const i = ayahNum - 1;
  const row = rows?.[i];
  if (!row || !(row[1] > row[0])) return null;
  const usable = (k) => rows[k][2] !== 0; // a map without the third field (older) counts every row as checked
  let p = i;
  while (p > 0 && !usable(p)) p--;
  let q = i + 1;
  while (q < rows.length && !usable(q)) q++;
  if (p === i && q === i + 1) return { bytes: [row[0], row[1]], from: ayahNum, to: ayahNum, note: row[2] === 2 ? "unchecked" : null };
  return { bytes: [rows[p][0], q < rows.length ? rows[q][0] : s.size], from: p + 1, to: q, note: "stretch" };
}

const CLIP_CACHE_SIZE = 6;
async function clipFor(reciter, surahNum, ayahNum) {
  return (await spanClip(reciter, surahNum, ayahNum))?.url ?? null;
}
/** { url (blob:), span } for this āyah's clip, or null (no map, no row, or the server ignored the Range). */
async function spanClip(reciter, surahNum, ayahNum) {
  const map = await getByteMap(reciter);
  const span = bnSpan(map, surahNum, ayahNum);
  if (!span) return null;
  const [b0, b1] = span.bytes;
  const key = `${surahNum}:${b0}-${b1}`; // one stretch is one clip, whichever of its āyāt asked for it
  if (!clipCache.has(key)) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const p = fetch(reciter.surahUrl(surahNum), { headers: { Range: `bytes=${b0}-${b1 - 1}` }, signal: controller?.signal })
      .then(async (res) => {
        // 200 means the whole file is coming: stop it, and let the seek path play this one
        if (res.status !== 206) { controller?.abort(); return null; }
        const bytes = await res.arrayBuffer();
        return URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
      })
      .catch((err) => { clipCache.delete(key); throw err; });
    clipCache.set(key, p);
    while (clipCache.size > CLIP_CACHE_SIZE) {
      const [oldKey, oldP] = clipCache.entries().next().value;
      clipCache.delete(oldKey);
      oldP.then((url) => { if (url && url !== currentMediaUrl) URL.revokeObjectURL(url); }).catch(() => {});
    }
  }
  const url = await clipCache.get(key);
  return url ? { url, span } : null;
}

/** { url, span } for this āyah, or null; a failed download is reported (I15) and rethrown marked. */
async function segmentedClip(reciter, surahNum, ayahNum) {
  try {
    return await spanClip(reciter, surahNum, ayahNum);
  } catch (err) {
    if (err?.name === "AbortError") return null;
    throw reportFailure(describeMediaError(2), { clip: true });
  }
}

/**
 * Core segmented-ayah playback: seek to this ayah's boundary and stop at
 * the next one -- OR, if this ayah is part of an active currentRange,
 * advance to the next ayah in the range instead of just stopping. Shared by
 * the standalone playSegmentedAyah() below and by playCurrentRangeAyah()
 * above; the only difference between those two callers is whether
 * currentRange happens to be set when this runs.
 */
async function playSegmentedAyahInternal(surahNum, ayahNum, reciterId) {
  const reciter = RECITERS[reciterId];
  const token = ++segToken;
  nowPlaying = { surahNum, ayahNum, reciterId };
  const clip = await segmentedClip(reciter, surahNum, ayahNum);
  if (token !== segToken) return; // a newer play or a stop came while this clip was downloading
  if (clip) {
    clearBoundaryListener();
    const el = ensureAudioEl();
    const { span } = clip;
    timingNote(span.note ? { kind: span.note, surahNum, from: span.from, to: span.to } : null);
    if (currentRange?.reciterId === reciterId) {
      // J95 E: a stretch has played every āyah of the range it holds, so the range carries on after the last of them
      while (currentRange.index < currentRange.ayahs.length - 1 && currentRange.ayahs[currentRange.index + 1] <= span.to) currentRange.index++;
      // the next āyah of a range, fetched while this one plays, so the step between them is short
      if (currentRange.index < currentRange.ayahs.length - 1) {
        clipFor(reciter, surahNum, currentRange.ayahs[currentRange.index + 1]).catch(() => {});
      }
    }
    // 'ended' (handleEnded) moves a range on, loops, or ends the run: the same path a one-file-per-āyah reciter takes
    return playUrl(el, clip.url);
  }
  timingNote(null);
  const timestamps = await getTimestamps(reciterId);
  if (token !== segToken) return;
  const surahEntries = timestamps[String(surahNum)];
  const entry = surahEntries?.find((e) => e.verse_key === `${surahNum}:${ayahNum}`);
  if (!entry) throw new Error(`No timing data for surah ${surahNum}, ayah ${ayahNum}.`);

  const { timestamp_from: startMs, timestamp_to: endMs } = entry;
  clearBoundaryListener(); // never leave the previous ayah's boundary check (with its own stale endMs) attached alongside this one
  const el = ensureAudioEl();
  const url = reciter.surahUrl(surahNum);
  nowPlaying = { surahNum, ayahNum, reciterId };
  await seekTo(el, url, startMs / 1000);

  const stopAtBoundary = () => {
    if (el.currentTime * 1000 < endMs) return;
    clearBoundaryListener();
    if (currentRange && currentRange.reciterId === reciterId) {
      advanceRange();
      return;
    }
    if (loopEnabled) {
      el.currentTime = startMs / 1000;
      armBoundary(el, stopAtBoundary);
    } else {
      // Shell round 26: this ayah is FINISHED, not paused half-way. Without
      // saying so, isPaused() saw a paused element part-way through a surah
      // file and the next Play "resumed" it -- carrying straight on into the
      // rest of the surah with no boundary listener left to stop it.
      el.pause();
      atEndOfRun = true;
    }
  };
  armBoundary(el, stopAtBoundary);
  return startPlayback(el);
}

/** Play one Bangla-style segmented ayah standalone (e.g. the "Play ayah" button) -- not part of a range, just finishes and stops (or loops on itself, if loop is on). */
export function playSegmentedAyah(surahNum, ayahNum, reciterId) {
  const reciter = RECITERS[reciterId];
  if (!reciter || reciter.kind !== "segmented") throw new Error(`"${reciterId}" is not a segmented reciter.`);
  currentPlaylist = null;
  currentRange = null;
  atEndOfRun = false;
  return playSegmentedAyahInternal(surahNum, ayahNum, reciterId);
}

export function stop() {
  dropContinuation();
  segToken++;
  timingNote(null);
  currentPlaylist = null;
  currentRange = null;
  clearBoundaryListener();
  if (audioEl) audioEl.pause();
  atEndOfRun = true; // Stop means stop: the next Play starts the unit again, it does not resume
  userPaused = false;
}

export function isPlaying() {
  // `error` is part of this answer (round 22): a source that fails to load
  // fires `play` optimistically and `error` afterwards, and the element can be
  // left un-paused with nothing sounding -- which made the reading screen's
  // merged button sit there reading "Pause" after every failed playback.
  // The silent unlock clip is not playback either (round 26) -- it is a
  // zero-length placeholder claiming the user gesture, and treating it as
  // "playing" would make the very next Play tap read as a Pause.
  return !!audioEl && !audioEl.paused && !audioEl.error && !isSilentUnlock();
}

/**
 * Shell round 18 — Pause and Stop are NOT the same button, and the difference
 * is the whole reason both exist on the reading screen. stop() above clears
 * currentPlaylist/currentRange, so a whole-surah run ends and Play starts it
 * again from the top. pause() deliberately leaves both alone: the element
 * keeps its position and its queue, so resume() carries on mid-ayah and the
 * surah playlist continues to the next ayah exactly as if nothing happened.
 */
export function pause() {
  if (isRunContinuing() || (audioEl && !audioEl.paused)) userPaused = true;
  if (audioEl && !audioEl.paused) audioEl.pause();
}

/** Resumes whatever pause() left loaded. Safe to call when nothing is paused. */
export function resume() {
  // In a "Pause between" silence the element still holds the clip just finished: playing it would repeat that āyah. Only let go of the hold.
  if (inGap && userPaused) { userPaused = false; return Promise.resolve(true); }
  if (!audioEl || !audioEl.paused || !audioEl.src || isSilentUnlock()) return Promise.resolve(false);
  userPaused = false;
  return startPlayback(audioEl).then(() => true);
}

/**
 * QR Lead (28 Oct 2026, behaviour 38e's intermittent failure, measured): between two āyāt of a run the element is
 * PAUSED while the next āyah seeks or loads (a segmented reciter's boundary pause, a direct reciter's new file), so
 * isPlaying() is false for that moment and the reading screen's ▶/⏸ flashed "▶ Play" at every āyah -- long enough on
 * a phone streaming a big surah file to be seen, and a tap in it "resumed" rather than paused. True while a run is
 * going and nothing but that gap has paused it: the run will sound again by itself, so the button still means Pause.
 */
export function isRunContinuing() {
  return !!drillAbortController && !userPaused && !!audioEl && audioEl.paused && !audioEl.error && !atEndOfRun;
}

/**
 * Shell round 19 — call this SYNCHRONOUSLY inside a Play tap, before any
 * `await`.
 *
 * Why it exists: a browser only lets audio start from inside a real user
 * gesture, and awaiting a network fetch between the tap and `play()` can lose
 * that association — which is the entire reason v07.39 had to pre-fetch the
 * Bangla reciter's 460KB timing map on an EARLIER gesture (opening the
 * Listening card). Round 19 removed that card, and the owner's point was the
 * right one: someone can arrive at the reading screen from a bookmark, never
 * open Study options at all, and simply press Play.
 *
 * So the map is still warmed from every gesture that might precede Play, and
 * this is the safety net for when none of them happened: touching the shared
 * <audio> element inside the gesture marks it as user-activated, after which a
 * later programmatic play() on that same element is allowed. It plays nothing
 * — a paused element with no source — so it is silent and costs nothing.
 */
export function unlockAudio() {
  const el = ensureAudioEl();
  // Shell round 26. This used to call play() on an element with NO source at
  // all, which does not fail quietly: the browser runs its resource-selection
  // algorithm, fails to find anything, and fires a real `error` event carrying
  // code 4. That is one of the owner's own phantom prompts ("the audio source
  // isn't available" for a file nobody asked for), and worse, the error
  // listener above tore down currentRange/currentPlaylist as it went -- killing
  // the very playback this tap was unlocking. A one-sample silent clip really
  // does load, so the gesture is claimed with nothing to go wrong.
  //
  // An element that already holds a real recitation is left strictly alone: it
  // has been played from a gesture before (so it is already unlocked), and
  // replacing its source would throw away a paused position that Play is about
  // to resume.
  if (currentMediaUrl && currentMediaUrl !== SILENT_SRC && !el.error) return;
  try {
    setMediaSource(el, SILENT_SRC);
    const p = el.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch {
    /* the activation still counts even if this rejects outright */
  }
}

/** True when something is loaded and sitting paused part-way through -- what the
    reading screen's Play button needs in order to know whether to resume or
    start afresh. `atEndOfRun` (round 26) is what tells a real mid-ayah pause
    from a run that has FINISHED: a segmented reciter stops at an ayah boundary
    part-way through a whole-surah file, which looks identical to a pause and
    used to make the next Play carry on into the rest of the surah. */
export function isPaused() {
  if (isSilentUnlock()) return false;
  // A pause held while a run was between āyāt (28 Oct 2026) is a pause even before the next āyah's file has loaded
  // (currentTime still 0): ▶ resumes it rather than starting the unit over.
  if (userPaused && drillAbortController && audioEl && !audioEl.error) return true;
  return !!audioEl && audioEl.paused && !!audioEl.src && audioEl.currentTime > 0
    && !audioEl.ended && !audioEl.error && !atEndOfRun;
}

// ---------------------------------------------------------------------------
// Phase 5 — multi-reciter drill/repeat playback (legacy parity: select
// several reciters, Repeat count 1/2/3/5/10x, Repeat mode "Each Ayah" vs
// "Whole Unit" — PHASE-5-STATUS.md parity gap). Deliberately independent of
// the currentRange/loop machinery above, which stays exactly as it was for
// the simple Play/Play-whole-surah buttons — this is a separate, additive
// sequencer built on top of one new primitive: "play this one ayah and tell
// me when it's actually finished," which nothing above needed until now.
// ---------------------------------------------------------------------------

/**
 * Plays exactly one ayah (direct or segmented) and resolves when it
 * finishes — no auto-advance, no loop, just "play this and tell me when
 * it's done." Rejects (AbortError) if `signal` fires before playback ends,
 * or on a real playback error. Used only by the drill sequencer below.
 */
export function playOneAndWait(surahNum, ayahNum, reciterId, { signal, announce = true } = {}) {
  const reciter = RECITERS[reciterId];
  if (!reciter) return Promise.reject(new Error(`Unknown reciter "${reciterId}".`));
  if (signal?.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));

  currentPlaylist = null;
  currentRange = null;
  atEndOfRun = false;
  clearBoundaryListener();
  const handedOver = takeContinuation(); // a recording the opening left playing (see leaveRecordingPlaying)
  if (onAyahChange && announce) onAyahChange(surahNum, ayahNum); // the opening's Basmalah (1:1, heard before another sūrah) is not an āyah of the sūrah being read
  nowPlaying = { surahNum, ayahNum, reciterId };
  const el = ensureAudioEl();
  if (reciter.kind !== "segmented") timingNote(null);

  // Resolves with the last āyah this play covered: ayahNum, or a Bangla stretch's last āyah (J95 E), so a drill can
  // carry on after it instead of playing the same stretch again for each āyah inside it.
  return new Promise((resolve, reject) => {
    let settled = false;
    oneShotActive = true;
    const finish = (fn, arg) => { if (settled) return; settled = true; cleanup(); fn(arg); };
    let coveredTo = ayahNum;
    const onEnded = () => finish(resolve, coveredTo);
    const onAbort = () => { el.pause(); finish(reject, new DOMException("Aborted", "AbortError")); };
    function cleanup() {
      oneShotActive = false;
      el.removeEventListener("ended", onEnded);
      clearBoundaryListener();
      signal?.removeEventListener("abort", onAbort);
    }
    signal?.addEventListener("abort", onAbort);

    if (reciter.kind === "segmented") {
      const token = ++segToken;
      segmentedClip(reciter, surahNum, ayahNum)
        .then((clip) => {
          if (settled) return null;
          // something else took the player while this clip downloaded: this step ends, as an abort would end it
          if (token !== segToken) { finish(reject, new DOMException("Aborted", "AbortError")); return null; }
          if (!clip) { timingNote(null); return getTimestamps(reciterId); }
          const { span } = clip;
          timingNote(span.note ? { kind: span.note, surahNum, from: span.from, to: span.to } : null);
          coveredTo = Math.max(ayahNum, span.to);
          el.addEventListener("ended", onEnded);
          return playUrl(el, clip.url).then(() => null);
        })
        .then((timestamps) => {
          if (!timestamps || settled) return;
          const entry = timestamps[String(surahNum)]?.find((e) => e.verse_key === `${surahNum}:${ayahNum}`);
          if (!entry) throw new Error(`No timing data for surah ${surahNum}, ayah ${ayahNum}.`);
          const { timestamp_from: startMs, timestamp_to: endMs } = entry;
          const carryOn = continuesFrom(handedOver, el, reciter.surahUrl(surahNum), startMs); // already playing exactly here: no seek, no gap
          return (carryOn ? Promise.resolve() : seekTo(el, reciter.surahUrl(surahNum), startMs / 1000)).then(() => {
            // Round 4 bug fix: this used to only resolve() on reaching the
            // boundary, never pause() -- the promise settled (the drill
            // moved on to the next reciter/ayah) but the shared <audio>
            // element itself just kept playing straight into the rest of
            // the surah file. Observed as "Bangla plays the entire Surah"
            // on a single-ayah drill.
            const stopAtBoundary = () => {
              if (el.currentTime * 1000 < endMs) return;
              el.pause();
              finish(resolve);
            };
            armBoundary(el, stopAtBoundary);
            return startPlayback(el);
          });
        })
        .catch((err) => finish(reject, err));
      return;
    }

    if (!reciter.perAyahUrl) { finish(reject, new Error(`"${reciterId}" has no per-ayah audio configured.`)); return; }
    el.addEventListener("ended", onEnded);
    playUrl(el, reciter.perAyahUrl(surahNum, ayahNum)).catch((err) => finish(reject, err));
  });
}

/**
 * The opening steps a run owes before its first āyah (the Owner, 30 Nov 2026; demo ticks 1A 2A 3A): only a run that starts the sūrah (from āyah 1) and plays
 * more than that one āyah; Aʿūdhu billāh, then the Basmalah, except At-Tawbah (no Basmalah) and Al-Fātiḥah (its own āyah 1 is the Basmalah): Aʿūdhu alone.
 * Pure. A run on one āyah, or one that starts further in, gets no opening.
 */
export function openingStepsFor(surahNum, fromAyah, toAyah) {
  if (Number(fromAyah) !== 1 || !(Number(toAyah) > 1)) return [];
  const n = Number(surahNum);
  return n === 1 || n === 9 ? ["taawwudh"] : ["taawwudh", "basmalah"];
}

/** Plays one whole file and resolves when it ends. The same one-shot contract as playOneAndWait(): no auto-advance, AbortError if `signal` fires. */
function playClipAndWait(url, signal) {
  if (signal?.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
  currentPlaylist = null;
  currentRange = null;
  atEndOfRun = false;
  clearBoundaryListener();
  segToken++;
  timingNote(null);
  const el = ensureAudioEl();
  return new Promise((resolve, reject) => {
    let settled = false;
    oneShotActive = true;
    const finish = (fn, arg) => { if (settled) return; settled = true; cleanup(); fn(arg); };
    const onEnded = () => finish(resolve);
    const onAbort = () => { el.pause(); finish(reject, new DOMException("Aborted", "AbortError")); };
    function cleanup() { oneShotActive = false; el.removeEventListener("ended", onEnded); signal?.removeEventListener("abort", onAbort); }
    signal?.addEventListener("abort", onAbort);
    el.addEventListener("ended", onEnded);
    prepareLocalSource(url).then(() => { if (!settled) return playUrl(el, url); }).catch((err) => finish(reject, err)); // a kept copy plays with no internet
  });
}

/**
 * Plays one or more CONSECUTIVE stretches of a longer file, from spans[0].fromMs to the last span's toMs (seek once, then the clock), calling each span's onStart as the clock
 * reaches it, and resolves at the end of the last one. With keepPlaying the recording is left playing at that end for the next step to carry on from (leaveRecordingPlaying).
 */
function playSpansAndWait(url, spans, signal, { keepPlaying = false } = {}) {
  if (signal?.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
  dropContinuation();
  currentPlaylist = null;
  currentRange = null;
  atEndOfRun = false;
  clearBoundaryListener();
  segToken++;
  timingNote(null);
  const el = ensureAudioEl();
  return new Promise((resolve, reject) => {
    let settled = false;
    oneShotActive = true;
    const finish = (fn, arg) => { if (settled) return; settled = true; cleanup(); fn(arg); };
    const onEnded = () => finish(resolve);
    const onAbort = () => { el.pause(); finish(reject, new DOMException("Aborted", "AbortError")); };
    function cleanup() { oneShotActive = false; el.removeEventListener("ended", onEnded); clearBoundaryListener(); signal?.removeEventListener("abort", onAbort); }
    signal?.addEventListener("abort", onAbort);
    el.addEventListener("ended", onEnded);
    seekTo(el, url, spans[0].fromMs / 1000).then(() => {
      let k = 0;
      spans[0].onStart?.();
      const atBoundary = () => {
        const ms = el.currentTime * 1000;
        while (k < spans.length && ms >= spans[k].toMs) {
          if (k === spans.length - 1) {
            if (keepPlaying) leaveRecordingPlaying(el, url, spans[k].toMs); else el.pause();
            finish(resolve);
            return;
          }
          k++;
          spans[k].onStart?.();
        }
      };
      armBoundary(el, atBoundary);
      return startPlayback(el);
    }).catch((err) => finish(reject, err));
  });
}

/** Plays one stretch of a longer file, from fromMs to toMs, and resolves at the end of it (seek + boundary, as a segmented reciter's āyah plays). */
function playSpanAndWait(url, fromMs, toMs, signal) {
  return playSpansAndWait(url, [{ fromMs, toMs }], signal);
}

/**
 * The opening of a run (see openingStepsFor): Aʿūdhu billāh is the shared clip; the Basmalah is the first ticked reciter's OWN (a recording with its own
 * opening span plays that, any other reciter that offers Al-Fātiḥah plays its 1:1). A step that cannot play never ends the run: playUrl/startPlayback
 * already told the reader why, and the run carries on with the next step. Only a stop (AbortError) ends it.
 */
async function playOpening(surahNum, steps, reciterIds, signal) {
  const emit = (id) => { if (onOpeningStep) onOpeningStep(surahNum, id); };
  // The Owner, 2 Dec 2026 ("the 1st āyah's translation starts before the Arabic"): the Basmalah is Arabic, so an ARABIC reciter says it whatever order the reciters are
  // listed in. Taking simply the first reciter offering Al-Fātiḥah made a translation (listed first) read "In the name of Allah" ahead of the Arabic.
  const basmalahReciter = (reciterIds ?? []).find((id) => RECITERS[id]?.openingSpan && reciterIsReady(id) && reciterOffersSurah(id, surahNum))
    ?? (reciterIds ?? []).find((id) => RECITERS[id]?.lang === "ar" && reciterOffersSurah(id, 1) && reciterSupportsSingleAyah(id))
    ?? (reciterIds ?? []).find((id) => reciterOffersSurah(id, 1) && reciterSupportsSingleAyah(id));
  try {
    // al-Wāqiʿah (and any recording that holds both): Aʿūdhu then Basmalah as ONE unbroken play, ending with the recording still playing into āyah 1.
    const own = basmalahReciter && RECITERS[basmalahReciter];
    if (own?.audhuSpan && own.openingSpan && steps.length === 2 && steps[0] === "taawwudh" && steps[1] === "basmalah") {
      getTimestamps(basmalahReciter).catch(() => {}); // āyah 1's times are read before the hand-over, so nothing waits for them while the recording plays on
      try {
        await playSpansAndWait(own.surahUrl(surahNum), [
          { fromMs: own.audhuSpan.fromMs, toMs: own.audhuSpan.toMs, onStart: () => emit("taawwudh") },
          { fromMs: own.openingSpan.fromMs, toMs: own.openingSpan.toMs, onStart: () => emit("basmalah") },
        ], signal, { keepPlaying: true });
      } catch (err) {
        if (err?.name === "AbortError") throw err;
      }
      return;
    }
    for (const id of steps) {
      emit(id);
      try {
        if (id === "taawwudh") {
          const ar = basmalahReciter && RECITERS[basmalahReciter];
          if (ar?.audhuSpan && ar.openingSpan) await playSpanAndWait(ar.surahUrl(surahNum), ar.audhuSpan.fromMs, ar.audhuSpan.toMs, signal);
          else await playClipAndWait(AUDHU_AUDIO_URL, signal);
        } else if (basmalahReciter) {
          const r = RECITERS[basmalahReciter];
          if (r.openingSpan) await playSpanAndWait(r.surahUrl(surahNum), r.openingSpan.fromMs, r.openingSpan.toMs, signal);
          else await playOneAndWait(1, 1, basmalahReciter, { signal, announce: false });
        }
      } catch (err) {
        if (err?.name === "AbortError") throw err;
      }
    }
  } finally {
    emit(null);
  }
}

let drillAbortController = null;

/**
 * "Each Ayah" mode: for every ayah in the range, cycle all selected
 * reciters for `repeatCount` rounds before moving to the next ayah. "Whole
 * Unit" mode: each selected reciter plays the whole range once; that whole
 * pass repeats `repeatCount` times. Matches the legacy app's two repeat
 * modes exactly (PHASE-5-STATUS.md). Resolves when the drill finishes
 * normally; rejects with an AbortError if stopDrill() is called mid-way.
 */
export async function playDrill({ surahNum, fromAyah, toAyah, reciterIds, repeatCount, mode, pauseBetween = "none" }) {
  if (drillAbortController) drillAbortController.abort();
  const controller = new AbortController();
  drillAbortController = controller;
  userPaused = false;
  const { signal } = controller;
  // The Owner, 2 Dec 2026 ("Waqia 1st Ayah in Arabic, then the chosen translations follow"): unless they have set an order with ▲ ▼, the Arabic reciter says each āyah first
  // (a stable sort: the order inside each group is the order ticked), so a translation ticked earlier can never open an āyah.
  if (!reciterOrderTouched && reciterIds?.length > 1) reciterIds = [...reciterIds.filter((id) => RECITERS[id]?.lang === "ar"), ...reciterIds.filter((id) => RECITERS[id]?.lang !== "ar")];
  const ayahs = [];
  for (let a = fromAyah; a <= toAyah; a++) ayahs.push(a);
  // Nothing to play must not become an infinite Loop below, spinning the tab.
  if (!reciterIds?.length || !ayahs.length || !(repeatCount > 0)) {
    drillAbortController = null;
    return;
  }

  // Shell round 27 -- one reciter's trouble no longer ends everybody's run.
  //
  // The owner's report: a Range playing Arabic and Bangla, and when one Bangla
  // file would not load the whole thing "came to a total stop". A recitation
  // that stops dead because ONE of two reciters has a missing file is worse
  // than one that carries on with the other and says so once. So a reciter
  // that fails is set aside for the rest of this run; the run only ends when
  // there is nobody left who can play.
  const failed = new Set();
  let lastError = null;
  // J95 E: a Bangla stretch plays several āyāt in one clip. covered[reciter] = { from, to } of the last one, so the
  // āyāt after `from` inside it are not played again by that reciter in the same pass (the other reciters still are).
  const covered = new Map();
  let lastMs = null; // how long the step before this one sounded; null before the first
  const step = async (surah, ayahNum, reciterId) => {
    if (failed.has(reciterId)) return;
    const c = covered.get(reciterId);
    if (c && ayahNum > c.from && ayahNum <= c.to) return;
    if (lastMs !== null) await gapWait(pauseBetween === "2s" ? 2000 : pauseBetween === "ayah" ? lastMs : 0, signal);
    // "Length of the āyah": the time the clip really sounded (a reader's pause does not count).
    let soundedMs = 0;
    const tick = pauseBetween === "ayah" ? setInterval(() => { if (audioEl && !audioEl.paused) soundedMs += 100; }, 100) : null;
    try {
      const to = await playOneAndWait(surah, ayahNum, reciterId, { signal });
      lastMs = soundedMs;
      if (to > ayahNum) covered.set(reciterId, { from: ayahNum, to });
      try { onAyahFinished?.(surah, ayahNum, to ?? ayahNum); } catch { /* counting must never stop a recitation */ }
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      failed.add(reciterId);
      lastError = err;
      if (failed.size >= reciterIds.length) throw err; // nobody left to carry the run
    } finally {
      clearInterval(tick);
    }
  };

  try {
    // Shell round 26 -- Loop applies here too. This is now the ONE sequencer
    // behind both Play buttons (Study options' and the reading screen's), so a
    // ticked Loop has to mean the same thing here as it did in the old
    // single-reciter range player it replaces: when the whole selection has
    // been through, start it again.
    // The Owner, 30 Nov 2026: a run that starts a sūrah says Aʿūdhu billāh and the Basmalah first, once (a Loop's next pass does not say them again).
    const openingSteps = openingStepsFor(surahNum, fromAyah, toAyah);
    if (openingSteps.length) await playOpening(surahNum, openingSteps, reciterIds, signal);
    do {
      covered.clear(); // a Loop's next pass plays every stretch again
      if (mode === "each") {
        for (const ayahNum of ayahs) {
          for (let round = 0; round < repeatCount; round++) {
            for (const reciterId of reciterIds) {
              await step(surahNum, ayahNum, reciterId);
            }
          }
        }
      } else {
        for (let round = 0; round < repeatCount; round++) {
          for (const reciterId of reciterIds) {
            covered.delete(reciterId); // each Whole Unit round is a pass of its own
            for (const ayahNum of ayahs) {
              await step(surahNum, ayahNum, reciterId);
            }
          }
        }
      }
      // Every reciter dropped out along the way: looping would only replay the
      // same silence, so the run ends with the failure that caused it.
      if (failed.size >= reciterIds.length && lastError) throw lastError;
    } while (loopEnabled && !signal.aborted);
    atEndOfRun = true; // finished, not paused: the next Play starts the unit again
  } finally {
    if (drillAbortController === controller) drillAbortController = null;
  }
}

/**
 * The Owner, 2 Dec 2026 ("How to set the order of play?"): playDrill plays the reciters EXACTLY in the order it is given, and that order is the Owner's to set.
 * Two pure helpers keep it in one place for both lists (Listening, and the Play options card):
 *  - insertReciterByDefault(): ticking a reciter puts an Arabic one BEFORE the first translation already ticked (so Waqiah, ticked after the English and Bangla,
 *    still says each āyah first), and a translation at the end;
 *  - moveReciter(): ▲ ▼ moves one place earlier / later, and never past either end.
 */
export function insertReciterByDefault(ids, id) {
  const rest = (ids ?? []).filter((x) => x !== id);
  if (RECITERS[id]?.lang !== "ar") return [...rest, id];
  const at = rest.findIndex((x) => RECITERS[x]?.lang !== "ar");
  return at < 0 ? [...rest, id] : [...rest.slice(0, at), id, ...rest.slice(at)];
}
let reciterOrderTouched = false;
/** True once the reader has used ▲ ▼ : from then on playDrill plays EXACTLY their order; until then Arabic reciters come before translations. */
export function reciterOrderIsChosen() { return reciterOrderTouched; }
export function moveReciter(ids, id, dir) {
  reciterOrderTouched = true;
  const a = [...(ids ?? [])], i = a.indexOf(id), k = i + (dir < 0 ? -1 : 1);
  if (i < 0 || k < 0 || k >= a.length) return a;
  [a[i], a[k]] = [a[k], a[i]];
  return a;
}


/** The Approach Card's "Pause between": a silent wait before the next āyah, ended at once by Stop or a new run. */
function gapWait(ms, signal) {
  if (!(ms > 0)) return Promise.resolve();
  inGap = true;
  return new Promise((resolve, reject) => {
    let timer = 0;
    const done = () => { inGap = false; signal.removeEventListener("abort", abort); };
    const abort = () => { clearTimeout(timer); done(); reject(new DOMException("aborted", "AbortError")); };
    // A reader's Pause needs nothing here: the next āyah's file loads but does not start until ▶ (startPlayback).
    timer = setTimeout(() => { done(); resolve(); }, ms);
    if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
  });
}

/** Stops a running drill (if any) and any other playback — safe to call any time. */
export function stopDrill() {
  if (drillAbortController) { drillAbortController.abort(); drillAbortController = null; }
  stop();
}
