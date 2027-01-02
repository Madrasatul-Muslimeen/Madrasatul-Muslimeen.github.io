// J195 stage 4: the top bar and the module headings are on every page, so every signed-in page reads the Owner's titles
// once, after first paint and never awaited (I9). Imported for its effect by account-card.js and lang-sync.js, which
// between them are on every page with a top bar.
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { auth, db } from "./firebase-init.js";
import { getAppLang } from "./prefs.js";
import { applyTitles } from "./titles.js";
import { refreshTitlesOnce } from "./titles-store.js";

onAuthStateChanged(auth, (user) => {
  if (!user) return;
  setTimeout(() => {
    refreshTitlesOnce(db).then(() => applyTitles(document.body, getAppLang()))
      .catch((error) => console.warn("Titles not read; the app's own words stay", error));
  }, 1500);
});
