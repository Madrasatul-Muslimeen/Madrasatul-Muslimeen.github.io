# v18 build plan: the ONE Approach Card, and the PC in three blocks

The Owner opened the v18 line on 28 Dec 2026 ("This will take the app to new version"; "Start this feature modification
as a new version."). PCF MSA J198 (Job 1) and J199 (Job 2). This file is the build brief; the Owner's words win over it.

## Job 1: ONE Approach Card (AC) — approved, build it as the demo shows

The Owner, 28 Dec 2026: "Approach Card: a BIG and a MAIN feature of MMSA n QR. There are two views that currently an
approach take to. These should be called as Approach Cards, or we should make one. An Approach Card should have general
prompts for study of that particular approach and then, be able to choose the next or another approach. Be able to see the
status of that approach and be able to see the status of all approaches, approach counts, approach difficulty levels, and AC
should be designed in a way so that all these are visible in the AC briefly, expandable to detail, and prompt to the wheel,
the AC should be in full screen in Mob n Tab. In PC, as the third block. So, combined these two AC to ONE AC with all general
features n functions in it as described. And then, YOU design each particular AC according to its particular type, all tools
related to that particular approach. We will fix them individually as we go." On the Listening card: "Each approach should have
relevant stuff. For listening, all listening option should be here." After the demo: **"Make sure the JOB is built as you shown in
DEMO."**

- **Demo:** `docs/demos/approach-card-demo.html` (https://claude.ai/artifact/8sW6RoX8HNkiNJfqK4G7pa). Same parts, same order, same words.
- **Replaces** the walk sheet (`openApproachWalk` / `paintApproachWalk`, `approach-walk.js`) and the "Track this unit" card
  (`renderApproachEmbedHtml` / `wireApproachEmbed`, `openApproachCardInPane`). Every way into either opens the AC.
- **Nothing the two views do today is lost:** unit pull-downs, "Study this page", choose an āyah (Word by Word), Ayah Card / Read /
  Mushaf buttons with "Back to the walk", cover and uncover, 👥 who it records for, confirm by a teacher, Guide, Breakdown, Coverage.
- **Real data only:** the tenant's own Approach list, numbers, sections and names; status from records; attempts from J196; difficulty
  from the eight levels of understanding (`ayah-keys.js`, permanent ids). Where a value is not kept yet for an Approach, say so; never
  invent one. Any Firestore Rules need goes to the Owner first.
- **New module** `app/js/approach-card.js` (shared shell) and `app/js/approach-tools.js` (one entry per Approach family, by catalogue
  id, so a tenant's copy works through `sourceTemplateId`). Tools reuse what exists (player, writing sheet, Word card, Stumble, The
  Map, Asma, Scholars Database); a tool that does not exist yet is not drawn as if it works.
- QR keeps its lock: only released Approaches open (`isApproachLocked`).
- **Stages:** 1a the shell for every Approach, in place of the two views; 1b Listening, Word by Word, Hifz; 1c Reading, Meaning, Writing,
  Grammar, Journaling; 1d the rest, one family at a time.

## Job 2: the PC in three blocks

The Owner, 28 Dec 2026, word for word:

> The big build: Job2: In PC:
> - Opening the app's entire layout in full screen.
> - Make it of three blocks, all individually pop-outable, resizable, full screnable, through any corner and sides.
>   Block 1: The Surah List. Block 2: The Approaches list. Block 3: The Wheel
> - Enable each block to be collapsible to its title and move to the top-left corner upon clicking on the top bar.
> - Clicking a Surah from the Surah List (block1) will open the mushaf page in the 2nd Block (Approach list disappears); the first
>   block remains as it is; the wheel remains as the 3rd block.
> - Clicking a word/Ayah opens the Word/Ayah card in the 2nd block; the 1st block remains; the 3rd block (wheel) remains but
>   instantly shows the selected Word/ Ayah status in the wheel of whatever is chosen from the Word/Ayah Card.
> - Clicking any other action opens the act in the 3rd Block. (Example, note, Writing, Poster etc.)
> - When the notebook is opened, it opens with 2 blocks: The Folder tree on the left and the Blank note block on the right, having
>   the same characteristics of the block. (other actions accordingly)
> - Start this feature modification as a new version.

| What the reader does | Block 1 | Block 2 | Block 3 |
|---|---|---|---|
| Opens Quran Study | Sūrah list | Approaches list | Wheel |
| Taps a sūrah | Sūrah list | Mushaf page | Wheel |
| Taps a word or āyah | Sūrah list | Word / Āyah card, with ← back to the page | Wheel, showing that word's or āyah's status at once |
| Chooses an Approach (list or wheel) | Sūrah list | stays | the Approach Card (Job 1: "In PC, as the third block") |
| Note, Writing, Poster, any other action | Sūrah list | stays | that action, with ← back to the wheel |
| Opens the notebook | Sūrah list | Folder tree | Blank note |

- **The notebook row was corrected by the Owner, 28 Dec 2026** (in the Architect's chat, circling "Folder tree / Blank note / not
  used"): **"1st block Surah list."** So block 1 keeps the Sūrah list; the Architect reads the folder tree as block 2 and the blank
  note as block 3 (told to the Owner the same day). This replaces the "2 blocks" line in the first description above.
- **Every block:** a title bar with pop out, full screen and collapse; resize from all four sides and corners; clicking the title bar
  collapses it to its title and parks it at the top left, and clicking it again puts it back. A drag of the bar moves it and must not
  count as a click. When one collapses, the others take its room.
- **The way-back law holds:** a block that changes its content shows ← back to what it held, at the same place.
- **Whole window:** the blocks fill the browser window. A page may not enter the browser's own full screen without a tap, so ⛶ does that.
- **Only on a PC** (1100px and wider). Phone and tablet keep today's layout; their files' behaviour must measure unchanged.
- **New module** `app/js/pc-blocks.js`, on the shared `float-window.js` (eight handles) and `minimise.js`. It MOVES the live elements
  (`#readContentsCard`, `#readView`, `#wheelSection`, the cards) into blocks and back; it never makes a second copy of an id.
  Sizes and places are kept per device; "Reset layout" puts all three back.
- **Load speed:** no new read at startup.
- **Stages:** 2a the three blocks and their controls; 2b sūrah to Mushaf, word and āyah cards to block 2 with the wheel following;
  2c other actions to block 3; 2d the notebook: Sūrah list, folder tree, blank note; 2e Hadith, Dua and the other pages, asked first.

## Order and who

1. **v18.01 opens the line** and archives the last v17 release as `legacy-v17/` (same steps as `legacy-v16/`: commit f20ab9e59, its row in
   CLAUDE.md, its entry in `brief-integrity.mjs`).
2. **QR Lead builds Job 1** (stage 1a first). **The Architect builds Job 2** (stage 2a first) in its own module, so the two rarely touch
   the same lines. Every stage is its own PR, measured at 360, 390, 768, 1100, 1366 and 1920, English and Bangla, night and light.
3. v18.01 ships when 1a and 2a are both measured clean; later stages follow as v18.02 onward.
