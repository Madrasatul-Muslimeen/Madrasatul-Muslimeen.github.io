// QR-only: app/knowledge.html, "QuranRevival Knowledge" (the Owner, 14 Dec 2026 Sydney). Two parts, one shown at a time:
// How to use (a picture and two or three steps per part of the app) and What's new (#whats-new). The words come from
// knowledge-data.js; the pictures from img/knowledge/ (a missing one is simply left out). Language uses MMSA's
// prefs.js key, as the front page and Asma do. The way back steps back to the page the reader came from.
import { getAppLang, setAppLang } from "./prefs.js";
import { APP_VERSION } from "./qr-version.js";
import { HOWTO, SOON, RELEASES } from "./knowledge-data.js";
import { featuresNodes } from "./features-data.js";

const TEXT = {
  en: { back: "← Back", howto: "How to use", whatsnew: "Version History", features: "Feature n Functions", soon: "Coming soon, En Shaa Allah", current: "You have v{v}.",
    only: "" },
  bn: { back: "← ফিরুন", howto: "ব্যবহারের নিয়ম", whatsnew: "সংস্করণের ইতিহাস", features: "Feature n Functions", soon: "শীঘ্রই আসছে, ইন শা আল্লাহ", current: "আপনার সংস্করণ v{v}।",
    only: "এই পাতার লেখা এখন শুধু ইংরেজিতে।" },
};

const el = (tag, props = {}, kids = []) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k === "text") e.textContent = v; else e.setAttribute(k, v);
  for (const k of kids) e.append(k);
  return e;
};

function drawHowto(root) {
  for (const g of HOWTO) {
    root.append(el("h2", { class: "kn-group", text: g.group }));
    for (const it of g.items) {
      const fig = el("section", { class: "kn-item", id: `how-${it.id}` });
      fig.append(el("h3", { text: it.title }));
      // What it is for (PCF MSA J137): English, like the title and steps; the Bangla page says the words are English.
      if (it.purpose) fig.append(el("p", { class: "kn-purpose" }, [el("strong", { text: "What it is for: " }), it.purpose]));
      const img = el("img", { src: `./img/knowledge/${it.id}.jpg`, alt: `${it.title}: the screen`, loading: "lazy", width: "390", height: "844" });
      img.addEventListener("error", () => img.remove(), { once: true });
      fig.append(img);
      fig.append(el("ol", {}, it.steps.map((s) => el("li", { text: s }))));
      root.append(fig);
    }
  }
  root.append(el("h2", { class: "kn-group", "data-k-t": "soon" }));
  const box = el("section", { class: "kn-item kn-soon" });
  box.append(el("ul", {}, SOON.map((s) => el("li", { text: s }))));
  root.append(box);
}

function drawReleases(root) {
  root.append(el("p", { class: "kn-current", "data-k-t": "current" }));
  for (const r of RELEASES) {
    const box = el("section", { class: "kn-item kn-release" });
    box.append(el("h3", { text: r.month || `What's NEW in v${r.v}` }));
    if (r.date) box.append(el("p", { class: "kn-date", text: r.date }));
    box.append(el("ul", {}, r.lines.map((s) => el("li", { text: s }))));
    root.append(box);
  }
}

function show() {
  const part = location.hash === "#whats-new" ? "whatsnew" : /^#feature/.test(location.hash) ? "features" : "howto";
  document.querySelectorAll("[data-k-part]").forEach((p) => { p.hidden = p.dataset.kPart !== part; });
  document.querySelectorAll("[data-k-tab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kTab === part)));
}

function paint() {
  const lang = getAppLang() === "bn" ? "bn" : "en";
  const tx = (k) => TEXT[lang][k] ?? TEXT.en[k];
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-k-t]").forEach((e) => { e.textContent = tx(e.dataset.kT).replace("{v}", APP_VERSION); });
  document.querySelectorAll("[data-k-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kSet === lang)));
  const only = document.querySelector("[data-k-only]");
  only.hidden = !tx("only");
}

drawHowto(document.querySelector('[data-k-part="howto"]'));
drawReleases(document.querySelector('[data-k-part="whatsnew"]'));
document.querySelector('[data-k-part="features"]').append(...featuresNodes(el));
document.querySelectorAll("[data-k-set]").forEach((b) => b.addEventListener("click", () => { setAppLang(b.dataset.kSet); paint(); }));
document.querySelectorAll("[data-k-tab]").forEach((b) => b.addEventListener("click", () => {
  history.replaceState(null, "", b.dataset.kTab === "whatsnew" ? "#whats-new" : b.dataset.kTab === "features" ? "#features" : location.pathname + location.search);
  show();
  scrollTo(0, 0);
}));
addEventListener("hashchange", show);

// Way back (decision 86): to exactly the page the reader came from, when it is on this site; else the front page.
document.querySelector("[data-k-back]").addEventListener("click", (e) => {
  let fromHere = false;
  try { fromHere = new URL(document.referrer).origin === location.origin; } catch { /* no referrer */ }
  if (fromHere && history.length > 1) { e.preventDefault(); history.back(); }
});

paint();
show();
if (/^#feature-[a-z-]+$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView(); // one section: Stumble's "How to use"
