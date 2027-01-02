// Stumble to Unlock -- the student's unlocks in their account (the Owner, 5 Dec 2026: "saved in the student's account").
// docs/governance/2026-12-05-stumble-unlocks-in-the-account.md: read on arrival, write after each unlock, the device copy stays as the offline
// fallback, merge by `since`. Two collections, by document id only: stumbleTerms/{tenant}__{person} and stumblePrompts/{tenant}__{person}__s{surah}.
// Loaded only after the lesson is on screen, so the page still opens with no network and never waits for sign-in.
import { auth, db } from "./firebase-init.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { TENANT } from "./collections.js";
import { runEnvelopeTransaction } from "./envelope.js";
import { safeWrite } from "./errors.js";
import { getMyMembershipRoles, pickContext } from "./session-context.js";
import * as M from "./stumble-model.js";

const TERMS = "stumbleTerms", PROMPTS = "stumblePrompts";
const same = (a, b) => { // the same entries, whatever order the keys came in
  const ka = Object.keys(a ?? {}), kb = Object.keys(b ?? {});
  return ka.length === kb.length && ka.every((k) => b[k] && ["state", "since", "guess", "right", "at", "forgotten"].every((f) => (a[k][f] ?? null) === (b[k][f] ?? null)));
};

/** Who is signed in, as a person of their madrasah: { uid, tenantId, personId, key }, or null (signed out, or in no madrasah). */
export function whoAmI() {
  return new Promise((resolve, reject) => {
    const stop = onAuthStateChanged(auth, async (user) => {
      queueMicrotask(() => stop());
      if (!user) { resolve(null); return; }
      try {
        const membershipsPromise = getMyMembershipRoles(db, user.uid);
        membershipsPromise.catch(() => {});
        const userIndex = await getDoc(doc(db, TENANT.USER_INDEX, user.uid));
        const context = pickContext(await membershipsPromise, userIndex.exists() ? userIndex.data().defaultTenantId : null);
        if (!context?.tenantId || !context?.personId) { resolve(null); return; }
        resolve({ uid: user.uid, tenantId: context.tenantId, personId: context.personId, key: `${context.tenantId}__${context.personId}` });
      } catch (err) { reject(err); }
    });
  });
}

/**
 * Reads the account's copy, merges `local` (a saved form) into it and writes back only what changed, in one transaction so another device's
 * write in between is not lost. Returns { ok, merged }. A failed write reaches the reader through safeWrite() (I15).
 */
export async function syncStumble(who, local, { surahs = [1] } = {}) {
  let merged = M.restoreSaved(local);
  const res = await safeWrite(() => runEnvelopeTransaction(db, who.uid, async (tx) => {
    const want = [...new Set([...surahs, ...Object.keys(merged.prompts).map(M.promptSurah)])].filter((s) => s >= 1 && s <= 114);
    const [termsSnap, ...promptSnaps] = await Promise.all([tx.get(TERMS, who.key), ...want.map((s) => tx.get(PROMPTS, `${who.key}__s${s}`))]);
    const terms = termsSnap.exists() ? termsSnap.data() : null;
    const remote = { clock: terms?.clock ?? 0, unlocked: terms?.unlocked ?? {}, prompts: Object.assign({}, ...promptSnaps.map((s) => (s.exists() ? s.data().prompts : {}))) };
    const all = M.mergeSaved(local, remote);
    const ids = { tenantId: who.tenantId, personId: who.personId };
    if (!same(all.unlocked, terms?.unlocked)) {
      const data = { clock: all.clock, unlocked: all.unlocked };
      if (terms) tx.update(TERMS, who.key, data); else tx.create(TERMS, who.key, { ...ids, ...data });
    }
    want.forEach((surah, i) => {
      const mine = Object.fromEntries(Object.entries(all.prompts).filter(([id]) => M.promptSurah(id) === surah));
      const had = promptSnaps[i].exists() ? promptSnaps[i].data().prompts : null;
      if (same(mine, had ?? {})) return;
      if (had) tx.update(PROMPTS, `${who.key}__s${surah}`, { prompts: mine }); else tx.create(PROMPTS, `${who.key}__s${surah}`, { ...ids, surah, prompts: mine });
    });
    merged = all;
  }), { collection: TERMS, docId: who.key, action: "save your Stumble unlocks" });
  return { ok: res.ok, merged };
}
