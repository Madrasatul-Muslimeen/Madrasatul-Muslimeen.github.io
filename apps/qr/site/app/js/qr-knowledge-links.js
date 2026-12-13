// QR-only (the Owner, 14 Dec 2026 Sydney: "QuranRevival Knowledge", in the Home menu). Started by qr-copied-page.js on
// every page QR copies from MSA (Quran Study, Mapping My Journey, the āyah poster): it adds "QuranRevival Knowledge" at
// the top of the Home menu and makes the version number by the app's name open What's new. MSA's pages are untouched.

const KNOWLEDGE = "./knowledge.html";

export function startKnowledgeLinks() {
  const bn = () => document.documentElement.lang === "bn";
  const home = document.querySelector("#topNav .nav-cat-home .nav-cat-links");
  if (home && !home.querySelector("[data-qr-knowledge]")) {
    const a = document.createElement("a");
    a.href = KNOWLEDGE;
    a.className = "nav-legacy-link";
    a.dataset.qrKnowledge = "";
    a.textContent = "📘 QuranRevival Knowledge";
    home.insertBefore(a, home.firstChild);
  }
  const v = document.getElementById("appVersion");
  if (v && !v.dataset.qrKnowledge) {
    v.dataset.qrKnowledge = "";
    v.setAttribute("role", "link");
    v.tabIndex = 0;
    v.style.cursor = "pointer";
    v.style.textDecoration = "underline dotted";
    const tip = () => { v.title = bn() ? "নতুন কী এসেছে" : "What's new"; };
    tip();
    v.addEventListener("pointerenter", tip);
    v.addEventListener("focus", tip);
    const go = () => { location.href = `${KNOWLEDGE}#whats-new`; };
    v.addEventListener("click", go);
    v.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  }
}
