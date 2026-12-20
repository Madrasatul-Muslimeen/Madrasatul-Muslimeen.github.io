// QR Stage 1 (PCF J30, Owner decision 15 Oct 2026): today's app becomes
// QuranRevival. These four modules are HIDDEN from every entry point, not
// deleted -- they wait for a future MMSA app. Their pages, module ids,
// catalogue entries, data and saved keys are untouched, and each page still
// opens at its own address. To turn them back on, empty this list.
export const HIDDEN_FROM_QR = ["general", "naturelife", "lifeskill", "health"];

export function isHiddenFromQr(moduleId) {
  return HIDDEN_FROM_QR.includes(moduleId);
}

// The Owner, 13 Dec 2026 (QR): "hide/ block all approaches except 'Writing' to function ... Plan is to release approaches one by
// one upon completing of their proper functions". The catalogue ids of the Approaches that work; every other Approach is shown
// locked with a coming-soon card. null (MSA) locks nothing. QR's build sets its own list (apps/qr/edits.json): to open an
// Approach in QR, add its catalogue id there.
export const OPEN_APPROACHES = null;

// The Owner, 13 Dec 2026 (QR): "block everything on 'Explore' for all users in QR for now". true shows Explore's buttons locked and
// opens a coming-soon card in its place; false (MSA) leaves Explore as it is. QR's build sets it (apps/qr/edits.json); to open
// Explore in QR again, set QR's edit back to false.
export const EXPLORE_LOCKED = false;

// The Owner, 14 Dec 2026 (QR, "A global Change of QR"): the Read view with Read on off is the ONE Ayah view. true locks it to one
// āyah (a scroll or swipe no longer moves to the next; Read on, ⏮ ⏭ and the pickers still do), shows an ⓘ Info button left of the
// bar's ⋮, gives ☰ its icon alone on a phone, and makes the bar's 🔍 open a search field only. false (MSA) leaves the view as it
// is. The Owner, 14 Dec 2026 ("Any changes in MSA-QR related to USER must update the QR and vice versa"): on in MSA's Quran Study
// too, so both apps have it; QR's own edit that set it is gone.
export const ONE_AYAH_VIEW = true;
