// app/version-history.html (the Owner, 25 Dec 2026 Sydney): Home ▸ 🆕 Version History. Each entry is titled
// "What's NEW in v…", newest first; a grouped older month keeps its month as the title. The entries are English;
// the Bangla page says so. The way back steps back to the page the reader came from (decision 86).
import { APP_VERSION } from "./version.js";
import { VERSIONS } from "./version-history-data.js";

const TEXT = {
  en: { back: "← Back", title: "Version History", current: "You have v{v}.", only: "" },
  bn: { back: "← ফিরুন", title: "সংস্করণের ইতিহাস", current: "আপনার সংস্করণ v{v}।", only: "এই পাতার লেখা এখন শুধু ইংরেজিতে।" },
};
const lang = document.documentElement.lang === "bn" ? "bn" : "en";
const tx = (k) => TEXT[lang][k] ?? TEXT.en[k];
document.querySelectorAll("[data-vh-t]").forEach((e) => { e.textContent = tx(e.dataset.vhT).replace("{v}", APP_VERSION); });
document.querySelector("[data-vh-only]").hidden = !tx("only");
if (lang === "bn") document.title = document.title.replace(TEXT.en.title, TEXT.bn.title);

const list = document.getElementById("vhList");
for (const r of VERSIONS) {
  const box = document.createElement("section");
  box.className = "vh-item";
  if (r.v) box.id = `v${r.v}`;
  const h = document.createElement("h2");
  h.textContent = r.v ? `What's NEW in v${r.v}` : r.month;
  box.append(h);
  if (r.date) { const d = document.createElement("p"); d.className = "vh-date"; d.textContent = r.date; box.append(d); }
  const ul = document.createElement("ul");
  for (const line of r.lines) { const li = document.createElement("li"); li.textContent = line; ul.append(li); }
  box.append(ul);
  list.append(box);
}

// Opened in the computer's page window (page-window.js loads it with ?inWindow=1): the window's own ← Back and ✕ close
// it, so the page's Back is hidden (it would send the whole tab away). Same as the other menu pages.
let inWin = new URLSearchParams(location.search).get("inWindow") === "1";
try { inWin = inWin || window.self !== window.top; } catch { inWin = true; }
if (inWin) document.querySelector(".vh-top").hidden = true;
document.querySelector("[data-vh-back]").addEventListener("click", (e) => {
  let fromHere = false;
  try { fromHere = new URL(document.referrer).origin === location.origin; } catch { /* no referrer */ }
  if (fromHere && history.length > 1) { e.preventDefault(); history.back(); }
});
