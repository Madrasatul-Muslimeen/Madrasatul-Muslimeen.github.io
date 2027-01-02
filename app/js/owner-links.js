// A Home menu link only the Platform Owner sees (the Owner, 2 Jan 2027: the feature discussions file, "only by me").
// "Only me" is userIndex.platformAdmin, which no client can set (I10); every sign-up is "owner" of its own tenant, so the
// tenant role would not do. One userIndex read per browser tab, after first paint and never awaited (I9). The file itself
// is private to the Owner's claude.ai account, so this only decides who sees the link.
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db } from "./firebase-init.js";
import { TENANT } from "./collections.js";
import { t, ensureCatalogueReady } from "./i18n.js";

const URL_ = "https://claude.ai/artifact/BJUwQ8hfgnu4FJFo7stqY1";
const ID = "navOwnerLinks";

async function isPlatformOwner(uid) {
  const key = `mmsa.platformOwner.${uid}`;
  try { const seen = sessionStorage.getItem(key); if (seen !== null) return seen === "1"; } catch { /* storage off: read */ }
  const snap = await getDoc(doc(db, TENANT.USER_INDEX, uid));
  const yes = snap.exists() && snap.data().platformAdmin === true;
  try { sessionStorage.setItem(key, yes ? "1" : "0"); } catch { /* storage off */ }
  return yes;
}

/** Appended beside #navHomeExtra, not inside it: each page replaces that element's contents when roles arrive. */
function show() {
  const extra = document.getElementById("navHomeExtra");
  if (!extra || document.getElementById(ID)) return;
  const group = document.createElement("div");
  group.id = ID;
  group.className = "nav-cat-group";
  const a = document.createElement("a");
  a.className = "nav-link";
  a.href = URL_;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = `💬 ${t("Feature discussions")}`;
  group.append(a);
  extra.after(group);
}

onAuthStateChanged(auth, (user) => {
  document.getElementById(ID)?.remove();
  if (!user) return;
  setTimeout(async () => {
    try {
      if (!(await isPlatformOwner(user.uid))) return;
      await ensureCatalogueReady();
      if (auth.currentUser?.uid === user.uid) show();
    } catch (error) { console.warn("Owner links not shown", error); }
  }, 1500);
});
