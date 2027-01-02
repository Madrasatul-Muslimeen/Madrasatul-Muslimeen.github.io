// The second half of invite-gate.js: who is signed in, and do they belong to an account?
import { auth, db } from "./firebase-init.js";
import { onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const KEY = "mm_member_uid";
const WORDS = {
  en: { title: "This app is by invitation only.", signIn: "Sign in with Google", join: "New? Open the invite link you were sent.",
    no: "This Google account has not been invited.", signOut: "Sign out", net: "Could not check. Connect to the internet and try again.",
    again: "Try again", failed: "Sign-in failed." },
  bn: { title: "এই অ্যাপটি শুধু আমন্ত্রিতদের জন্য।", signIn: "Google দিয়ে সাইন ইন করুন", join: "নতুন? আপনাকে পাঠানো আমন্ত্রণ লিংকটি খুলুন।",
    no: "এই Google অ্যাকাউন্টটিকে আমন্ত্রণ করা হয়নি।", signOut: "সাইন আউট", net: "যাচাই করা গেল না। ইন্টারনেটে যুক্ত হয়ে আবার চেষ্টা করুন।",
    again: "আবার চেষ্টা করুন", failed: "সাইন ইন হয়নি।" },
};
const store = (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch {} };
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const words = () => { let l; try { l = localStorage.getItem("mm_app_lang"); } catch {} return WORDS[l] || WORDS.en; };
const domReady = new Promise((r) => document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", r, { once: true }) : r());

async function show(message, button, act) {
  await domReady;
  if (!document.getElementById("mmGateStyle")) {
    const s = document.createElement("style"); s.id = "mmGateStyle";
    s.textContent = "html.mm-locked body > *:not(#mmGate) { display: none !important; }"
      + "#mmGate { position: fixed; inset: 0; z-index: 2147483647; display: flex; flex-direction: column; align-items: center;"
      + " justify-content: center; gap: 1rem; padding: 1.5rem; text-align: center; background: #FBF8F1; color: #1B2A41;"
      + " font: 1.0625rem/1.5 system-ui, sans-serif; overflow: auto; }"
      + "#mmGate button { font: inherit; padding: .75rem 1.25rem; min-height: 2.75rem; border: 0; border-radius: .5rem;"
      + " background: #1B2A41; color: #fff; cursor: pointer; }";
    document.head.append(s);
  }
  document.documentElement.classList.add("mm-locked");
  let box = document.getElementById("mmGate");
  if (!box) { box = document.createElement("div"); box.id = "mmGate"; box.setAttribute("role", "dialog"); document.body.append(box); }
  const h = document.createElement("strong"); h.textContent = words().title;
  const p = document.createElement("div"); p.textContent = message;
  const b = document.createElement("button"); b.type = "button"; b.textContent = button; b.addEventListener("click", () => act(p));
  box.replaceChildren(h, p, b);
}

// A device that was open and must now close reloads, so nothing of the page stays running behind the screen.
function close() {
  const wasOpen = !document.documentElement.classList.contains("mm-locked");
  store(null);
  if (wasOpen) location.reload();
  return wasOpen;
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    if (close()) return;
    show(words().join, words().signIn, (p) => signInWithPopup(auth, new GoogleAuthProvider().setCustomParameters({ prompt: "select_account" }))
      .catch((err) => { p.textContent = `${words().failed} ${err.message}`; }));
    return;
  }
  if (stored() === user.uid) {
    if (document.documentElement.classList.contains("mm-locked")) location.reload();
    return;
  }
  let snap = null;
  try { snap = await getDocs(query(collection(db, "tenantMemberUids"), where("uid", "==", user.uid))); } catch {}
  if (snap && !snap.empty) {
    store(user.uid);
    if (document.documentElement.classList.contains("mm-locked")) location.reload();
  } else if (!snap || snap.metadata?.fromCache) {
    show(words().net, words().again, () => location.reload());
  } else {
    if (close()) return;
    show(`${words().no} (${user.email}) ${words().join}`, words().signOut, () => signOut(auth));
  }
});
