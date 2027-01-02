// J200 Quick Task: the Firestore half (see quick-task-model.js). `userPrefs/{uid}`, field `quickTask` only, always
// setDoc(..., { merge: true }): the deployed Rules already allow a person to read and write their own document, so
// there is no Rules change, and `themeColors` / `mmsaNotes` in the same document are never touched.
// Nothing here runs until the person opens Quick Task or presses an "Add to Quick Task" button (I9).
import { cleanItem, splitItems, ayahKey, LIMITS } from "./quick-task-model.js";
import { t, num } from "./i18n.js";

// Firebase is loaded on first use, never with this file: the Hadith and Du'ā cards import this file and must still
// draw when Firebase cannot load.
async function fire() {
  const [{ db, auth }, fs] = await Promise.all([import("./firebase-init.js"), import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")]);
  await auth.authStateReady?.();
  const uid = auth.currentUser?.uid ?? null;
  return { uid, fs, ref: uid ? fs.doc(db, "userPrefs", uid) : null };
}

async function readMap(f) {
  const snap = await f.fs.getDoc(f.ref);
  return snap.exists() ? (snap.data()?.quickTask?.items ?? {}) : {};
}
const writeItem = (f, item) => f.fs.setDoc(f.ref, { quickTask: { schemaVersion: 1, items: { [item.key]: item } } }, { merge: true });

/** -> { live, learnt }. Throws when it cannot be read; null when nobody is signed in. */
export async function loadQuickTasks() {
  const f = await fire();
  return f.uid ? splitItems(await readMap(f)) : null;
}

/** Adds an item, or brings a learnt one back. -> { ok } | { ok:false, why }. A failed write throws (I15). */
export async function addQuickTask(raw) {
  const f = await fire();
  if (!f.uid) return { ok: false, why: "signed-out" };
  const item = cleanItem({ ...raw, addedAt: Date.now(), doneAt: null });
  if (!item) return { ok: false, why: "invalid" };
  const map = await readMap(f);
  const old = cleanItem(map[item.key]);
  if (old && !old.doneAt) return { ok: true, already: true };
  if (splitItems(map).live.length >= LIMITS.live) return { ok: false, why: "full" };
  await writeItem(f, item);
  return { ok: true };
}

export async function setLearnt(item, learnt) {
  const f = await fire();
  if (!f.uid) throw new Error("signed-out");
  await writeItem(f, { ...item, doneAt: learnt ? Date.now() : null });
}

/** An āyah, with its words read from the app's own Qur'an text (loaded on first use). */
export async function ayahItem(surah, ayah, title) {
  const { getAyah } = await import("./quran-data.js");
  const a = await getAyah(surah, ayah);
  return { kind: "ayah", key: ayahKey(surah, ayah), surah, ayah, title: title || `${num(surah)}:${num(ayah)}`, ar: a?.uthmaniText ?? "", en: a?.translations?.en ?? "", bn: a?.translations?.bn ?? "" };
}

/** The words a press of "Add to Quick Task" leaves on the button or beside it. */
export function addMessage(res) {
  if (res?.ok) return t("In Quick Task");
  if (res?.why === "signed-out") return t("Sign in to use Quick Task.");
  if (res?.why === "full") return t("Quick Task is full. Mark some as learnt first.");
  return t("Could not save. Please try again.");
}

/** One "⚡ Add to Quick Task" button for a card. `getItem` may be async; it runs on the press, never before. */
export function quickTaskButton(getItem, className = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = className;
  b.dataset.quickAdd = "";
  b.textContent = `⚡ ${t("Add to Quick Task")}`;
  b.addEventListener("click", async () => {
    if (b.getAttribute("aria-busy") === "true") return;
    b.setAttribute("aria-busy", "true");
    let res;
    try { res = await addQuickTask(await getItem()); } catch (err) { console.warn("Quick Task add failed:", err && err.message); res = null; }
    b.removeAttribute("aria-busy");
    b.textContent = res?.ok ? `✓ ${addMessage(res)}` : addMessage(res);
  });
  return b;
}
