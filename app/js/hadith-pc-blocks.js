// PCF MSA (the Owner, 2 Jan 2027: "Build exactly the same windows/ blocks feature applicable for Hadith, Dua modules"):
// Hadith Study on a computer in three blocks, the shared js/pc-blocks.js as Quran Study uses it. Block 1 the books,
// block 2 the reading area (the page's own live #hadithCorpusRoot), block 3 the intention card, and over it the Note.
// Phones and tablets are untouched (pc-blocks.js's one media query). Saved places are this module's own.
import { initPcBlocks } from "./pc-blocks.js";
import { renderOpenitiBookList } from "./hadith-browser.js";
import { loadOpenitiBookSummaries } from "./openiti-corpus.js";
import { t } from "./i18n.js";

const CSS = `
#hadithShelf, #hadithPcHint, #pcDock { display: none; }
body.pc-blocks.hadith-pc { display: flex; flex-direction: column; box-sizing: border-box; height: 100vh; height: 100dvh; max-width: none; margin: 0; padding: 0.3rem 0.75rem 0; overflow: hidden; }
body.pc-blocks.hadith-pc.zab-bar-on { padding-bottom: 2.75rem; }
body.pc-blocks.hadith-pc > * { flex: 0 0 auto; }
body.pc-blocks.hadith-pc > .page-title-row h1 { margin: 0; font-size: 1.1rem; }
body.pc-blocks.hadith-pc > #topNav { margin: 0; border: 0; padding: 0.2rem 0; }
body.pc-blocks.hadith-pc > #hadithCorpusSection { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; }
body.pc-blocks.hadith-pc > #app { max-height: 30vh; overflow: auto; }
body.pc-blocks.hadith-pc #pcDock { display: block; position: fixed; bottom: 0; left: 0; width: 100%; height: 0; pointer-events: none; }
body.pc-blocks.hadith-pc.zab-bar-on #pcDock { height: 2.75rem; }
.pcb-block #hadithShelf { display: block; flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0.5rem; background: #fff; color: #222; }
.pcb-block #hadithShelf .hadith-list { gap: 0.35rem; }
.pcb-block #hadithShelf .hadith-row.on { border-color: var(--hadith-gold); box-shadow: inset 3px 0 0 var(--hadith-gold); }
.pcb-block #hadithCorpusRoot { flex: 1 1 auto; min-height: 0; min-width: 0; overflow: auto; padding: 0.5rem 0.6rem; background: #fff; color: #222; }
.pcb-block[data-pcb="approaches"] .pcb-body { container-type: size; }
.pcb-block #hadithCorpusRoot .openiti-body > .hadith-list { display: none; }
.pcb-block #hadithCorpusRoot:has(.openiti-body > .hadith-list) #hadithPcHint { display: block; padding: 2rem 1rem; text-align: center; color: #555; }
.pcb-block #hadithLanding { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0.6rem; background: #fff; color: #222; }
/* the Note's tools wrap to a second line, so its title, – and ✕ are never cut off */
.pcb-block .pcb-bar[data-pcb-tools] { flex-wrap: wrap; }
.pcb-block .pcb-bar[data-pcb-tools] .pcb-title { flex: 1 1 11em; }
.pcb-block .hadith-reader { --reader-w: 100%; width: 100%; margin: 0.4rem 0 0; }
.pcb-block .hadith-reader-grid { grid-template-columns: minmax(12rem, var(--c1, 26%)) 8px var(--c2, 30%) 8px minmax(0, 1fr); height: calc(100cqh - 10.5rem); min-height: 18rem; }
.pcb-block .hadith-reader-grid[data-max] { grid-template-columns: minmax(0, 1fr); }
`;

/** corpus: what mountHadithBrowser() returned; root: #hadithCorpusRoot. */
export function mountHadithPcBlocks(corpus, root) {
  const section = document.getElementById("hadithCorpusSection");
  const landing = document.getElementById("hadithLanding");
  if (!corpus || !section || !landing) return null;
  const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);
  document.body.classList.add("hadith-pc");
  const shelf = document.createElement("div"); shelf.id = "hadithShelf";
  const dock = document.createElement("div"); dock.id = "pcDock";
  section.appendChild(shelf); document.body.appendChild(dock);
  const hint = document.createElement("p"); hint.id = "hadithPcHint"; hint.textContent = t("Choose a book in block 1.");
  let books = null, filling = false;
  const mark = () => {
    const uri = corpus.state.view === "books" ? corpus.state.oi?.bookUri : null;
    for (const row of shelf.querySelectorAll("[data-openiti-book]")) row.classList.toggle("on", row.dataset.openitiBook === uri);
  };
  async function fill() {
    if (filling || shelf.firstChild) return mark();
    filling = true;
    try {
      books = await loadOpenitiBookSummaries();
      // The same rows the page draws (renderOpenitiBookList); a press opens that book in block 2.
      const pick = { books, bookUri: null, chapterId: null };
      renderOpenitiBookList(shelf, pick, () => {
        corpus.state.view = "books"; corpus.state.editionId = null;
        corpus.state.oi = { bookUri: pick.bookUri, chapterId: null, books, showAllChapters: false };
        corpus.render();
      });
      mark();
    } catch (err) {
      shelf.textContent = String(err?.message ?? err); // I15
    }
    filling = false;
  }
  new MutationObserver(() => { if (!hint.isConnected) root.appendChild(hint); mark(); }).observe(root, { childList: true, subtree: true });
  root.appendChild(hint);
  const blocks = initPcBlocks({
    els: { surah: shelf, approaches: root, wheel: landing },
    stageEl: section,
    dockEl: dock,
    storeKey: "mmsa-pc-blocks-hadith-v1",
    cols: { surah: 0.23, approaches: 0.47, wheel: 0.3 },
    onLanding: () => true,
    onEnter: fill,
    landingBack: () => t("Back"),
    titles: { surah: () => t("Books|Hadith Study menu"), approaches: () => t("Reading"), wheel: () => t("Your intention today") },
    acts: [
      { sel: "#noteOpener", titleEl: ".no-title", title: (el) => el.querySelector(".no-title").textContent, close: ".no-close", tools: (el) => el.noteTools, onPlace: (el, on) => el.setNoteHosted?.(on) },
    ],
  });
  blocks.sync();
  return blocks;
}
