// MSA's "QuranRevival Knowledge" page (app/knowledge.html). The words are features-data.js, shared with QR.
import { getAppLang } from "./prefs.js";
import { FEATURES_TITLE, featuresNodes } from "./features-data.js";

const el = (tag, props = {}, kids = []) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k === "text") e.textContent = v; else e.setAttribute(k, v);
  for (const k of kids) e.append(k);
  return e;
};

const bn = getAppLang() === "bn";
document.querySelector("[data-kn-features-title]").textContent = FEATURES_TITLE;
document.querySelector("[data-kn-only]").hidden = !bn;
const back = document.querySelector("[data-kn-back]");
if (bn) back.textContent = "← ফিরুন";
document.getElementById("knList").append(...featuresNodes(el));
// A link to one section (Stumble's "How to use"): the sections are drawn here, after the browser looked for it.
if (/^#feature-[a-z-]+$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView();
// The way-back law: to exactly the page the reader came from, when it is on this site; else the front page.
back.addEventListener("click", (e) => {
  let fromHere = false;
  try { fromHere = new URL(document.referrer).origin === location.origin; } catch { /* no referrer */ }
  if (fromHere && history.length > 1) { e.preventDefault(); history.back(); }
});
