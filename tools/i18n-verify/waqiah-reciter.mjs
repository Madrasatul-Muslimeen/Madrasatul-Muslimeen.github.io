// MSA · QR J121 -- the Owner's Sūrah al-Wāqiʿah recording as a reciter. Run from the repository root.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RECITERS, orderRecitersArabicFirst, reciterIsReady, reciterSupportsSingleAyah, reciterOffersSurah } from "../../app/js/audio-player.js";

let pass = 0, fail = 0;
function check(label, fn) {
  try {
    const r = fn();
    if (r && typeof r.then === "function") throw new TypeError("check() is synchronous.");
    pass++; console.log("PASS", label);
  } catch (e) { fail++; console.log("FAIL", label, "-", e.message); }
}

const times = JSON.parse(readFileSync("tools/quran-data-pull/output/waqiah-timestamps.json", "utf8"));
const rows = times["56"];

check("96 rows, in order, 56:1..56:96", () => {
  assert.equal(rows.length, 96);
  rows.forEach((r, i) => assert.equal(r.verse_key, `56:${i + 1}`));
});
check("every āyah has from < to, inside the 776.85 s recording", () => {
  for (const r of rows) { assert.ok(r.timestamp_from >= 0 && r.timestamp_to > r.timestamp_from, r.verse_key); assert.ok(r.timestamp_to <= 776850, r.verse_key); }
});
check("every āyah has its OWN span: starts strictly increase and each āyah ends where the next begins", () => {
  // Updated in place: this used to pin four joined pairs (22/23, 28/29, 30/31, 93/94) sharing one span, so
  // either āyah played both. The Owner reported mistimed āyāt (30 Nov 2026) and each pair was split at the
  // quietest point of its window nearest the letter-proportional split.
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i].timestamp_from > rows[i - 1].timestamp_from, `${rows[i].verse_key} shares or precedes its neighbour's start`);
    assert.equal(rows[i].timestamp_from, rows[i - 1].timestamp_to, `${rows[i].verse_key} is not contiguous with the one before`);
  }
});
check("the four former pairs are split where the recitation pauses (22|23, 28|29, 30|31, 93|94)", () => {
  const at = { 23: 162370, 29: 212200, 31: 229500, 94: 738330 };
  for (const [n, ms] of Object.entries(at)) assert.equal(rows[n - 1].timestamp_from, ms, `56:${n} start`);
});
check("no āyah window is implausibly long for its letters (pairs once made 19 s for 10 letters)", () => {
  const long = rows.filter(r => (r.timestamp_to - r.timestamp_from) / 1000 > 12.5).map(r => r.verse_key);
  assert.deepEqual(long, [], `windows over 12.5 s: ${long.join(", ")}`);
});
check("the reciter covers sūrah 56 only", () => {
  assert.equal(reciterOffersSurah("waqiah", 56), true);
  assert.equal(reciterOffersSurah("waqiah", 55), false);
  assert.equal(reciterOffersSurah("waqiah", 1), false);
  assert.equal(reciterOffersSurah("ar", 1), true, "positive control: an all-sūrah reciter is offered everywhere");
  assert.equal(reciterOffersSurah("nobody", 56), false);
});
check("its audio URL exists for 56 and for no other sūrah", () => {
  assert.ok(RECITERS.waqiah.surahUrl(56));
  assert.equal(RECITERS.waqiah.surahUrl(2), null);
});
check("it is a segmented reciter with its own timing file and no byte map", () => {
  assert.equal(RECITERS.waqiah.kind, "segmented");
  assert.ok(RECITERS.waqiah.timestampsUrl.endsWith("waqiah-timestamps.json"));
  assert.equal(RECITERS.waqiah.byteMapUrl, undefined);
});
check("the picker never offers it while the audio file is not in the repository", () => {
  const present = (() => { try { readFileSync("tools/quran-data-pull/output/audio/waqiah.webm"); return true; } catch { return false; } })();
  assert.equal(reciterIsReady("waqiah"), present);
  assert.equal(reciterSupportsSingleAyah("waqiah"), present);
});

// The Owner, 2 Dec 2026: with Waqiah ticked AFTER the English and Bangla, the translations began ahead of its Arabic.
// Mutation: make orderRecitersArabicFirst return its input unchanged -> the two order checks FAIL.
check("Arabic reciters play before the translations, whatever order the picker listed them in", () => {
  assert.deepEqual(orderRecitersArabicFirst(["en_ibraheemwalk", "bn", "waqiah"]), ["waqiah", "en_ibraheemwalk", "bn"]);
  assert.deepEqual(orderRecitersArabicFirst(["bn", "ar", "en_ibraheemwalk"]), ["ar", "bn", "en_ibraheemwalk"]);
});
check("the order inside each group is the picker's own, and a list that is already right is unchanged", () => {
  assert.deepEqual(orderRecitersArabicFirst(["ar", "en_ibraheemwalk", "bn"]), ["ar", "en_ibraheemwalk", "bn"]);
  assert.deepEqual(orderRecitersArabicFirst(["bn", "en_ibraheemwalk"]), ["bn", "en_ibraheemwalk"]);
  assert.deepEqual(orderRecitersArabicFirst(undefined), []);
});
check("exactly the two Arabic reciters are marked Arabic", () => {
  assert.deepEqual(Object.values(RECITERS).filter((r) => r.lang === "ar").map((r) => r.id).sort(), ["ar", "waqiah"]);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
