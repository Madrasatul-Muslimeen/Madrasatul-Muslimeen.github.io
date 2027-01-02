// PCF MSA (the Owner, 2 Jan 2027: "Build exactly the same windows/ blocks feature applicable for Hadith, Dua modules"):
// Dua Study on a computer in three blocks, the shared js/pc-blocks.js as Quran Study uses it. Block 1 the dua groups,
// block 2 the page's own live #duaRoot, block 3 the intention card, and over it the Note, the poster and the card's
// other pop-ups. Phones and tablets are untouched. Saved places are this module's own.
import { initPcBlocks } from "./pc-blocks.js";
import { loadDuaGroups, groupName, partName, countOf, GROUP_IDS } from "./dua-study.js";
import { t, num } from "./i18n.js";
import { el } from "./hadith-shared-ui.js";

const CSS = `
#duaShelf, #pcDock { display: none; }
body.pc-blocks.dua-pc { display: flex; flex-direction: column; box-sizing: border-box; height: 100vh; height: 100dvh; max-width: none; margin: 0; padding: 0.3rem 0.75rem 0; overflow: hidden; }
body.pc-blocks.dua-pc.zab-bar-on { padding-bottom: 2.75rem; }
body.pc-blocks.dua-pc > * { flex: 0 0 auto; }
body.pc-blocks.dua-pc > h1 { margin: 0.2rem 0; font-size: 1.1rem; }
body.pc-blocks.dua-pc > .dua-topnav { margin: 0.2rem 0; }
body.pc-blocks.dua-pc > #pcStage { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; }
body.pc-blocks.dua-pc #pcDock { display: block; position: fixed; bottom: 0; left: 0; width: 100%; height: 0; pointer-events: none; }
body.pc-blocks.dua-pc.zab-bar-on #pcDock { height: 2.75rem; }
.pcb-block #duaShelf { display: flex; flex-direction: column; gap: 0.35rem; flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0.5rem; background: var(--card-bg); color: var(--card-text); }
.pcb-block #duaShelf .dua-shelf-item { flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; min-height: 44px; padding: 0.35rem 0.6rem; border: 0; border-radius: 0.4rem; background: transparent; color: inherit; font: inherit; text-align: start; cursor: pointer; }
.pcb-block #duaShelf .dua-shelf-item:hover { background: rgba(201,162,75,0.18); }
.pcb-block #duaShelf .dua-shelf-count { color: var(--card-text-muted); font-size: 0.85rem; }
.pcb-block #duaShelf [aria-current] { color: var(--hadith-gold); font-weight: 700; }
.pcb-block #duaShelf .dua-shelf-part { margin-inline-start: 0.8rem; }
.pcb-block #duaShelf [aria-current] { border-color: var(--hadith-gold); box-shadow: inset 3px 0 0 var(--hadith-gold); }
.pcb-block #duaRoot { flex: 1 1 auto; min-height: 0; min-width: 0; overflow: auto; padding: 0.5rem 0.6rem; background: #fff; color: #222; }
.pcb-block #duaLanding { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0.6rem; background: #fff; color: #222; }
.pcb-block .pcb-bar[data-pcb-tools] { flex-wrap: wrap; }
.pcb-block .pcb-bar[data-pcb-tools] .pcb-title { flex: 1 1 11em; }
@media screen {
  .dua-pop.pcb-act { display: block !important; overflow: auto !important; background: var(--card-bg) !important; }
  .dua-pop.pcb-act > .dua-popcard { width: 100% !important; max-width: none !important; max-height: none !important; margin: 0 !important; border: 0; box-shadow: none; }
  .dua-pop.pcb-act .dua-pophead { display: none; }
}
`;

/** study: what mountDuaStudy() returned; root: #duaRoot. */
export function mountDuaPcBlocks(study, root) {
  const landing = document.getElementById("duaLanding");
  if (!study || !root || !landing) return null;
  const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);
  document.body.classList.add("dua-pc");
  const stage = document.createElement("div"); stage.id = "pcStage";
  const shelf = document.createElement("div"); shelf.id = "duaShelf";
  const dock = document.createElement("div"); dock.id = "pcDock";
  root.before(stage); stage.appendChild(shelf); document.body.appendChild(dock);
  let seen = "";
  let blocks = null;
  function draw() {
    if (!blocks?.active()) return;
    const data = study.data();
    if (!data) return;
    const w = study.where, key = [w.g, w.part, w.books, data.groups.size].join("|");
    if (key === seen && shelf.firstChild) return;
    seen = key;
    shelf.textContent = "";
    const row = (label, count, current, go, cls = "") => {
      const b = el("button", `dua-shelf-item ${cls}`.trim()); b.type = "button";
      b.appendChild(el("span", "dua-shelf-label", label));
      if (count != null) b.appendChild(el("span", "dua-shelf-count", num(count)));
      if (current) b.setAttribute("aria-current", "true");
      b.addEventListener("click", go);
      shelf.appendChild(b);
      return b;
    };
    for (const id of GROUP_IDS) {
      const g = data.groups.get(id);
      row(groupName(id), countOf(g), !w.books && w.g === id, () => study.go({ g: id })).dataset.shelfGroup = id;
      if (w.g === id && g.parts) for (const p of g.parts) row(partName(p), p.items.length, w.part === p.id, () => study.go({ g: id, part: p.id }), "dua-shelf-part").dataset.shelfPart = p.id;
    }
    row(t("Dua chapters"), null, w.books, () => study.openBooks()).dataset.shelfBooks = "";
  }
  new MutationObserver(draw).observe(root, { childList: true, subtree: false });
  blocks = initPcBlocks({
    els: { surah: shelf, approaches: root, wheel: landing },
    stageEl: stage,
    dockEl: dock,
    storeKey: "mmsa-pc-blocks-dua-v1",
    cols: { surah: 0.23, approaches: 0.45, wheel: 0.32 },
    onLanding: () => true,
    onEnter: () => { loadDuaGroups().then(draw).catch(() => {}); queueMicrotask(draw); },
    landingBack: () => t("Back"),
    titles: { surah: () => t("Dua groups"), approaches: () => t("Reading"), wheel: () => t("Your intention today") },
    acts: [
      { sel: "#noteOpener", titleEl: ".no-title", title: (n) => n.querySelector(".no-title").textContent, close: ".no-close", tools: (n) => n.noteTools, onPlace: (n, on) => n.setNoteHosted?.(on) },
      { sel: "body > .dua-pop", title: (n) => n.getAttribute("aria-label"), close: ".dua-pop-close" },
    ],
  });
  blocks.sync();
  return blocks;
}
