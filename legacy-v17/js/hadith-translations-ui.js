/**
 * The Owner-only panel under a Musnad hadith: the AI translation (English and Bangla) and a tick that lets readers see it.
 * Nothing is drawn unless hadith-translations-switch.js is ON, and then only for the signed-in OWNER; every other reader gets
 * null here (and the Rules would refuse them an unticked document anyway). No reader-facing display lives in this file:
 * showing a ticked translation to readers is a later round. Loaded Firebase-free: the data comes from
 * hadith-study-actions.js on first use (I9).
 */
import { t } from "./i18n.js";
import { el, loadHadithStudyActions } from "./hadith-shared-ui.js";
import { translationsEnabled } from "./hadith-translations-switch.js";
import { visibleToReaders } from "./hadith-translations-model.js";

/** A collapsed owner-only section for hadith `n` of `collectionName`, or null (switch off). */
export function hadithTranslationBox({ collectionName, n }) {
  if (!translationsEnabled() || collectionName !== "musnad-ahmad" || !Number.isInteger(n) || n < 1) return null;
  const box = el("details", "hadith-translation-box");
  box.dataset.hadithTranslationBox = String(n);
  box.appendChild(el("summary", "", t("AI translation (only you can see this)")));
  const body = el("div", "hadith-translation-body");
  box.appendChild(body);
  let loaded = false;
  box.addEventListener("toggle", async () => {
    if (!box.open || loaded) return;
    loaded = true;
    body.textContent = t("Loading…");
    try {
      const actions = await loadHadithStudyActions();
      const session = await actions.getTranslationOwnerSession();
      if (!session) { box.remove(); return; }
      const draw = async () => {
        const data = await actions.getTranslationDoc(session.tenantId, collectionName, n);
        body.textContent = "";
        if (!data) { body.appendChild(el("p", "", t("No translation has been loaded for this hadith yet."))); return; }
        const ticked = visibleToReaders(data);
        body.appendChild(el("p", "hadith-translation-status", ticked ? t("Ticked: readers can see this translation.") : t("Not ticked: only you can see this translation.")));
        const en = el("p", "", data.en ?? ""); en.lang = "en";
        const bn = el("p", "", data.bn ?? ""); bn.lang = "bn";
        body.append(en, bn);
        if (data.note) body.appendChild(el("p", "hadith-translation-note", t("Note for a scholar: {note}", { note: data.note })));
        const btn = el("button", "", ticked ? t("Hide from readers") : t("Tick: let readers see it"));
        btn.type = "button"; btn.style.minHeight = "44px";
        btn.addEventListener("click", async () => {
          btn.disabled = true;
          const ok = await actions.saveTranslationTick({ tenantId: session.tenantId, collectionName, n, approved: !ticked, uid: session.uid });
          if (ok) await draw(); else btn.disabled = false;
        });
        body.appendChild(btn);
      };
      await draw();
    } catch (err) {
      body.textContent = t("This translation could not be read right now.");
    }
  });
  return box;
}
