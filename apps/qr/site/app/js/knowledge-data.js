// QR-only (the Owner, 14 Dec 2026 Sydney: "QuranRevival Knowledge"): what app/knowledge.html shows.
//   HOWTO    one entry per part of the app a reader can use today: a picture (img/knowledge/<id>.jpg, taken by
//            tools/apps/qr-verify/knowledge-browser.mjs with SHOTS=…, refreshed after each release by the
//            qr-knowledge-shots workflow) and two or three plain steps. A part that is locked for now goes in SOON.
//            purpose: one plain line, "What it is for" (PCF MSA J137, the Owner's B of 10 Nov 2026: a reader-facing
//            guide to what each part is for), drawn above the picture. Every HOWTO part has one.
//   SOON     parts that show a lock or are gone for now: one line each, no picture.
//   RELEASES newest first. A release that changes what a QR reader sees adds ONE plain line here (or two), in the
//            same PR; MSA-only changes (Hadith books, Stumble, other modules) are left out. Older months are grouped.
// English only for now: the page says so in Bangla. Keep every step true to the screen it describes.

export const HOWTO = [
  {
    group: "Getting started",
    items: [
      { id: "front", title: "The front page",
        purpose: "One door into QuranRevival's two parts, and one place to choose the language and the look for the whole app.", steps: [
        "Tap Quran Study or Asma ul Husna to open it.",
        "EN / বাং changes the language everywhere in the app; Night / Light changes the look.",
        "The version number at the bottom opens What's new.",
      ] },
      { id: "home-menu", title: "The Home menu",
        purpose: "Your account and the app's own pages in one place: sign in so what you study is kept, and find this guide again.", steps: [
        "In Quran Study, tap Home at the top left.",
        "Sign in with Google here to keep your progress and notes in your account.",
        "QuranRevival Knowledge and the Screensaver settings are here too.",
      ] },
    ],
  },
  {
    group: "Quran Study",
    items: [
      { id: "approach", title: "The Approach wheel",
        purpose: "An āyah can be studied in many ways. The wheel gives each way its own slice, so you see at a glance which ways you have gone far in and which you have not begun.", steps: [
        "Quran Study opens on the wheel of Approaches: the ways to study an āyah.",
        "Tap Writing to study by writing. The other Approaches show a lock for now.",
      ] },
      { id: "study-menu", title: "The Study menu",
        purpose: "Every tool for the āyah in front of you starts here, so you never leave the āyah to go and find one.", steps: [
        "Tap Study in the bottom bar.",
        "Choose Read, Notes, Writing sheet, Vocabulary or Options.",
      ] },
      { id: "read", title: "Reading an āyah",
        purpose: "Study one āyah closely, or turn Read on to keep reading from there: one view, two ways of reading.", steps: [
        "Tap Study, then Read.",
        "◂ ▸ move one āyah; ⏮ ⏭ move one unit. ▶ plays the recitation and ■ stops it.",
        "Show chooses English, Bangla and Word by Word under the Arabic.",
      ] },
      { id: "mushaf", title: "The printed Mushaf page",
        purpose: "See the āyāt as they sit on the printed page, so the place you study in the app matches the place in your own Mushaf.", steps: [
        "On the Read bar, tap 📜 Mushaf to see the printed page.",
        "‹ › turn one page back or on.",
      ] },
      { id: "where", title: "Where this āyah is",
        purpose: "Know where an āyah sits in the Qur'an's divisions, so you can study it as part of the larger unit around it.", steps: [
        "Tap 📍 on the Read bar.",
        "It lists the āyah's Ruku', Page, Hizb, Juz and Surah; tap one to open its card.",
      ] },
      { id: "search", title: "Search the Qur'an",
        purpose: "Go straight to the word, sūrah or āyah you have in mind, instead of scrolling to find it.", steps: [
        "Tap 🔍 on the Read bar.",
        "Type a word, a surah's name or an āyah number to go there.",
      ] },
      { id: "word-card", title: "The Word card",
        purpose: "It turns the Qur'an you read into Arabic you learn: you meet each word in its own āyah, see what it belongs to and how well you know it, so what you learn grows from the words you actually read.", steps: [
        "Tap an Arabic word while reading to open its Word card.",
        "It shows the word's meaning, its root and its forms, level by level.",
        "Mark how well you know the word; Vocabulary keeps the count.",
      ] },
      { id: "notes", title: "Notes",
        purpose: "Your own thinking about an āyah lives beside the āyah. Each Note stays linked to the āyah you wrote it on, so your reflections are waiting when you come back.", steps: [
        "Tap Study, then Notes.",
        "Write what you learned from the āyah on screen. Sign in to keep your notes.",
      ] },
      { id: "writing", title: "Writing sheet",
        purpose: "Writing an āyah slows you down to every letter and word, which helps you remember it and notice what you would read past.", steps: [
        "Tap Study, then Writing sheet.",
        "Practise writing the Arabic of the āyah on screen.",
      ] },
      { id: "vocabulary", title: "Vocabulary",
        purpose: "Spend your effort on the words the Qur'an uses most: the most common come first, so each word you learn opens the most of the Qur'an.", steps: [
        "Tap Study, then Vocabulary.",
        "Learn next lists the Qur'an's words, the most frequent first, and shows how many you know.",
      ] },
      { id: "options", title: "Options",
        purpose: "Decide how you want to study before you begin. People learn in different ways, and so does one person on different days, so these choices are yours.", steps: [
        "Tap Study, then Options.",
        "Choose what to study (surah or unit) and how the reading shows.",
      ] },
      { id: "journey", title: "Mapping My Journey",
        purpose: "Keep the whole of your study journey in one place, so nothing you reflect on is lost and you can look back and see how your understanding has grown.", steps: [
        "Tap The Map in the bottom bar.",
        "Your notes, kept in folders. You need to be signed in.",
      ] },
    ],
  },
  {
    group: "Asma ul Husna",
    items: [
      { id: "asma", title: "The 99 Names",
        purpose: "Come to know Allah by His Names: each Name's meaning, and where it is named in the Qur'an and the hadith.", steps: [
        "On the front page, tap Asma ul Husna.",
        "Tap a Name for its meaning, its poster, and the āyāt and hadith it is named in.",
        "Mark a Name as studied; the ticks stay on this device. No sign-in needed.",
      ] },
      { id: "asma-groups", title: "Groups",
        purpose: "See which Names belong together, so each Name is understood beside the Names closest to it.", steps: [
        "Tap Groups to see the Names in their groups, on a wheel.",
      ] },
    ],
  },
];

export const SOON = [
  "Explore: it opens once every level of Understanding Words (Word by Word, Family words, Root, Taṣrīf and Depth) is at 50% or more. Its card has buttons to the Vocabulary List and the Word Cards.",
  "The Approaches other than Writing: locked for now. Each opens once it is released and your word levels are at 50%, En Shaa Allah.",
];

export const RELEASES = [
  { v: "17.45", date: "26 Dec 2026", lines: ["On the Āyah card, tap any word of the Full text to open its Word card; \"Back to Āyah card\" brings you back.", "On a computer, the Āyah card's buttons (Back, Home, ×, Location, Ayah, ‹ ▶ › and ⋮) now sit in the Full text row, right above the āyah."] },
  { v: "17.44", date: "26 Dec 2026", lines: ["Aʿūdhu and Bismillah are now two closed chips at the start of a sūrah (At-Tawbah: Aʿūdhu alone); tap a chip to open it. In Al-Fātiḥah the Bismillah stays open, with an empty circle where its number was. (J192)."] },
  { v: "17.43", date: "26 Dec 2026", lines: ["In the Surah list, Page now comes right after Surah, and a 🔖 beside ← Back opens your Bookmarks. On the Āyah card, Mark Your Level of Understanding, Related hadith, Connected āyāt and Study Next, and on the Word card, How You Already Knew this Word, now sit under their titles with a switch, closed until you open them."] },
  { v: "17.42", date: "26 Dec 2026", lines: ["In Know Your Status, the Marks wheel's word views now show a gold ring for every word you already knew (How You Already Knew this Word: Allah's Names, Prophet's Names and the other groups), with how many in the list under the wheel."] },
  { v: "17.40", date: "26 Dec 2026", lines: ["ONE Ayah view: the \"ONE AYAH View\" row with ‹ › now also shows at the end, after the note, so you can go to the next āyah from the bottom (J193)."] },
  { v: "17.38", date: "26 Dec 2026", lines: ["Know Your Status with large text on a phone: the title no longer breaks into letters or pushes ✕ off the screen, the list no longer slides sideways, and the Approach pull-down is readable (J191)."] },
  { v: "17.37", date: "26 Dec 2026", lines: ["With larger text on a narrow phone, the Learn and Practise window keeps ✕ on the screen (J190)."] },
  { v: "17.36", date: "26 Dec 2026", lines: ["Learn next with large text on a narrow phone: the step tabs and switches no longer split words, ✕ stays beside the title, and the word list gives each meaning room (J189)."] },
  { v: "17.34", date: "26 Dec 2026", lines: ["Larger text on a narrow phone: the Poster page's title no longer drops to one letter a line and its choices fit the screen (J187); on the Word card's WbW tab the Root, Dictionary word and Form boxes no longer split a word in two (J188)."] },
  { v: "17.33", date: "26 Dec 2026", lines: ["Coming back from a poster (← Back) now returns to the same reading view you left: the ONE Ayah view or Read on no longer turns into the Mushaf, and Tajweed colours, Word by Word, Root and Derivatives are no longer switched on by themselves (J182)."] },
  { v: "17.32", date: "26 Dec 2026", lines: ["In the teacher's view of what students marked, each student now shows the eight levels of understanding for āyāt and whole hadith (words keep their three marks), and the \"marked by most students\" list counts every level but Easy; an old Done counts as Easy and nothing saved is changed (J183)."] },
  { v: "17.31", date: "26 Dec 2026", lines: ["In the āyāt view, the Know Your Status wheel is now titled \"My Level of Understanding\" and has eight bands, one for each level (Easy outermost), with the eight counts under it; an old Done counts as Easy and nothing you saved is changed. The word views keep their three marks (J183)."] },
  { v: "17.30", date: "26 Dec 2026", lines: ["On a hadith card, the marks are now the same eight levels of understanding as on the Āyah card (Easy, A little hard, Difficult, Need practice, Didn't understand, Need Reconciliation, Need Clarification, Have questions); an old Done reads as Easy and nothing you saved is changed. A hadith word keeps its three marks (J183)."] },
  { v: "17.29", date: "26 Dec 2026", lines: ["In the ONE AYAH view, the note at the bottom is now a quiet tinted box with three short tips (WbW for word-by-word meaning, tap a word for the Word Card, tap the Arabic number for the Ayah Card), and \"AYAH\" is written in capitals in the label and the note (J184)."] },
  { v: "17.28", date: "26 Dec 2026", lines: ["On the Āyah card, the difficulty chips are now eight levels of understanding (Easy, A little hard, Difficult, Need practice, Didn't understand, Need Reconciliation, Need Clarification, Have questions) under the title \"Mark Your Level of Understanding\"; an old Done reads as Easy. \"Related hadith\" and \"Connected āyāt\" now match the card's other titles (J183)."] },
  { v: "17.26", date: "26 Dec 2026", lines: ["In Study Options, the Arabic font now sits just above Transliteration; after Listening come Full screen hides, Printed pages and the PDF file, then the Al-Fātiḥah count, End-of-unit prompt and Mark words, and the Intention reminder and Question card are last. Nothing else changed, and your saved settings stay as they were."] },
  { v: "17.25", date: "26 Dec 2026", lines: ["On the Word card, the Forms pop-up (\"Forms of …\", from Forms ▸) now has ⛶ beside ✕ on a phone, tablet and computer: tap it to read the forms full screen, and tap it again to go back to the normal size.", "On the Word card, Mark the Word's six buttons are one row on a tablet and computer too, the line repeating your pick is gone, \"Already Known\" is now \"How You Already Knew this Word\", and \"How hard was it, in this sūrah\" and the new \"Know Your Progress of Words\" (it shows or hides your totals) are titles with a toggle switch."] },
  { v: "17.24", date: "26 Dec 2026", lines: ["Home ▸ 🆕 Version History lists what is new in each version, newest first; What's new here is now called Version History too."] },
  { v: "17.23", date: "25 Dec 2026", lines: ["In the pop-out writing paper, on a phone the buttons along the top (A+, size, Close) are no longer pushed off the right edge: when they do not fit, they take a second line (J180)."] },
  { v: "17.22", date: "25 Dec 2026", lines: ["The Writing sheet's two tool rows now fit a small phone: the ✕ no longer covers 🗑, and with larger text the second row steps down instead of running off the screen (J173)."] },
  { v: "17.21", date: "25 Dec 2026", lines: ["In Mapping My Journey, with your phone's text set larger, Folders, Timeline and Path are no longer cut: they take a line of their own under ← and ⋯ (J172)."] },
  { v: "17.20", date: "25 Dec 2026", lines: ["The ONE Ayah View now says what it is: \"ONE Ayah View\" on the left of the āyah's title, ‹ › on its right to go to the previous or next āyah, and the ⓘ note under the āyah (J174)."] },
  { v: "17.19", date: "25 Dec 2026", lines: ["In the Āyah card's Take an Approach list, each section shows its number (S1, S2 …) and each Approach its number (1, 2 …), the same numbers as on the home page (J176)."] },
  { v: "17.18", date: "25 Dec 2026", lines: ["In the Āyah card, Status of Approach now comes first, above Take an Approach (J177)."] },
  { v: "17.17", date: "25 Dec 2026", lines: ["Read ▸ the Surah list: tapping a Surah (or a Juz, or a typed āyah) now goes straight to the reading screen; the home page no longer shows for a moment in between (J175)."] },
  { v: "17.16", date: "25 Dec 2026", lines: ["In the Asma ul Husna app, the tabs, Back, \"Mark as studied\" and the cited āyāt and hadith now grow when your phone's text is set larger, and on a small phone the title no longer runs under the EN and Night switches (J171)."] },
  { v: "17.15", date: "25 Dec 2026", lines: ["In Explore ▸ Asma ul Husna, a Name's page (its āyāt, hadith and groups) now grows when your phone's text is set larger, and its 📖 Qur'an buttons are big enough for a finger (J170)."] },
  { v: "17.14", date: "25 Dec 2026", lines: ["On a Page unit, Word by Word now offers \"Study this page\": the whole page opens in Read on with the words under every āyah (J167)."] },
  { v: "17.13", date: "25 Dec 2026", lines: ["Learn next has a new list, Connector words: and, so, then, or, but and more, with your marks kept as on the Word card (J168)."] },
  { v: "17.12", date: "25 Dec 2026", lines: ["In the full screen on a tablet, Read on keeps its ▶ Play and ■ Stop buttons on the bar (J164)."] },
  { v: "17.11", date: "25 Dec 2026", lines: ["On a tablet, Read on's bar is now one row: 📍 and 🔍 are in the ⋮ menu (J165)."] },
  { v: "17.03", date: "21 Dec 2026", lines: ["The Āyah card's gold \"Level of Difficulty\" line is no longer cut when your phone's text is set larger (J157)."] },
  { v: "17.02", date: "21 Dec 2026", lines: ["Study time, its leagues and boards, the feedback form and the Privacy page are now in Bangla (J155)."] },
  { v: "17.01", date: "21 Dec 2026", lines: ["In Bangla, Mark the Word now grows when your phone's text is larger, and its small line stays readable (J156)."] },
  { v: "16.99", date: "21 Dec 2026", lines: ["QuranRevival Knowledge says what each part is for, in one line under its title."] },
  { v: "16.95", date: "21 Dec 2026", lines: ["In Stumble, a sūrah that failed to load says so with Try again, and switching Owner review shows the āyah's lesson at once."] },
  { v: "16.94", date: "21 Dec 2026", lines: ["On the Word card, the Allah's Names, Prophet's Names and Well-Known Names chips can be tapped to mark a word into that list."] },
  { v: "16.93", date: "21 Dec 2026", lines: ["On the Āyah card, Status of Hifz is gone (Hifz shows under Status of Approach), and Related āyāt is a 🔗 row with its own switch, like the rows above it."] },
  { v: "16.92", date: "21 Dec 2026", lines: ["On the Āyah card, the related hadith's Arabic is 10% larger."] },
  { v: "16.91", date: "21 Dec 2026", lines: ["On the Āyah card, Connected āyāt answers at once for an āyah that has no Note."] },
  { v: "16.90", date: "21 Dec 2026", lines: ["On a phone, Mark the Word's six buttons stay in one row, also when the phone's text is set larger."] },
  { v: "16.89", date: "20 Dec 2026", lines: ["In Stumble, the Sūrah and Āyah pull-downs list all 114 sūrahs and every āyah; an āyah with no lesson yet says so."] },
  { v: "16.88", date: "20 Dec 2026", lines: ["On a tablet in full screen, ⏮ ⏭ ▶ ■ stay on the bar, in the space between 📍 and Read on."] },
  { v: "16.87", date: "20 Dec 2026", lines: ["The Scholars Database is v1.56: a ❄ Freeze switch on its menu bar (off at first on phones and tablets), the century card shows its scholar list on the left with boxes you can resize from any side, and each scholar opens in a pop-up of their own."] },
  { v: "16.85", date: "20 Dec 2026", lines: ["On a tablet, the ONE Ayah Read bar fits on one row: 📍 Where and 🔍 Search are now in the ⋮ menu."] },
  { v: "16.82", date: "20 Dec 2026", lines: ["Stumble to Unlock has a Surah pull-down and an Āyah pull-down beside Lessons and Lists: choose an āyah to open its lesson."] },
  { v: "16.81", date: "19 Dec 2026", lines: ["On a phone, Learn next scrolls again after you come back to it from a word."] },
  { v: "16.80", date: "19 Dec 2026", lines: ["The Scholars Database cites classical biographies for 11 more scholars, and modern ones cite al-A'lam where no classical biography exists."] },
  { v: "16.79", date: "19 Dec 2026", lines: ["Study time: see how long you study and in which part of the app, in Home menu > Study time. Choose a user name so others never see your email, and a picture (flowers, the moon, stars and other things that are not alive). Join the weekly leagues (groups of up to 20 ranked by study time, the top 5 move up each week) and the Boards: words known at each Word card level, each Approach by Surah and by Ayat, and the Approach wheel in three designs. You can also send feedback from Home menu > Feedback, and switch the recording off any time in Settings."] },
  { v: "16.78", date: "18 Dec 2026", lines: ["If you joined by invitation, the language you choose now saves to your account, so it follows you to your other devices."] },
  { v: "16.76", date: "18 Dec 2026", lines: ["The Scholars Database is v1.18: the century boxes can be resized from any side and all take the same size, FOCUS also folds everything above the table, each fact sits on its own arrow line, and the pop-up boxes stay inside the screen and can be edited by double-clicking. Two new columns wait for research: each scholar's key fatwā issue and a fact check with sources."] },
  { v: "16.75", date: "18 Dec 2026", lines: ["The wheel grows when you drag its corner, the bottom tab is now called The Map, the language changes straight away, the Word card shows your progress, Vocabulary opens, and the reading bar has Home and Back buttons."] },
  { v: "16.74", date: "17 Dec 2026", lines: ["In Learn next, the four switches (About, Vocabulary, Coverage, Word groups) now sit side by side in one row, and the page scrolls more reliably on phones when Word groups is open."] },
  { v: "16.71", date: "17 Dec 2026", lines: ["The Scholars Database is v1.16: two new Approach groups for today's scholars. \"37 Salafi senior scholars (Ibn Bāz circle)\" holds Ibn Bāz, Ibn ʿUthaymīn, al-Albānī, Ṣāliḥ al-Fawzān, Ṣāliḥ al-Luḥaydān and others; \"38 Opposing views\" holds the Ṣaḥwah and the Ashʿarī and Sufi scholars who disagree with them. All 16 new scholars are drafts to check.", "Then v1.17: the century bar has its own colour with the Hijrī and CE years as chips, and five boxes under it, including the Khalīfahs of the century and the major scholars with or against the authority. A Filter menu picks a group in three steps (Hadith scholars, Madhab scholars, Mufassirūn, any Approach). Columns can be folded, scholars pop out, and a new column, Understanding of the ʿUlamāʾ, places scholars on today's issues; Help › About Approaches explains it. All of these placements are drafts to check."] },
  { v: "16.70", date: "15 Dec 2026", lines: ["The Scholars Database is v1.15: the top rows and the first columns stay in view as you scroll, the Century list can also sort every row, each bar can be shown or hidden, and the header bar is deep green. Six more scholars and thirteen more books come from the older scholars table, with the years their books were printed."] },
  { v: "16.69", date: "15 Dec 2026", lines: ["The Bookmarks card has three tabs: 🎒 On-the-Go (My Study On-the-Go), 📋 My List and 📁 All. Each row now has one ⋮ menu for Rename, Remove and Put in On-the-Go or My List, so a folder can sit in the tab you study it from."] },
  { v: "16.68", date: "15 Dec 2026", lines: ["In Word groups, a word can show all its forms with how often each comes: kāna has 49, from كَانَ and كَانُوا to كُنتُمْ. Tap a form to open its first āyah. There is also a new qāla list, the verb to say with all its forms."] },
  { v: "16.67", date: "15 Dec 2026", lines: ["Learn next's Word groups now has six more lists, made the same way: inna and its sisters, ẓanna and its sisters, kāda and its sisters, question words, negation words and condition words."] },
  { v: "16.66", date: "15 Dec 2026", lines: ["Learn next has a new Word groups block: the prepositions, each with its meaning, uses and āyāt, in three study paths (Most used first, By meaning, Short sūrahs first). A second list does the same for kāna and its sisters. Your mark here is the same mark as the word's Word card."] },
  { v: "16.65", date: "14 Dec 2026", lines: ["In Read on, each āyah's ⋮ menu now has the same buttons as the ONE Ayah view's, in the same order: Root, Derivatives, Collapse, Text size, Mark complete, Approach, Record and Status are there too. Text size now sits after Share."] },
  { v: "16.61", date: "14 Dec 2026", lines: ["On a computer too, the Ayah Card's 📖 Ayah opens that āyah in the ONE Ayah view."] },
  { v: "16.62", date: "14 Dec 2026", lines: ["A scholar's name opens the new Scholars Database: a spreadsheet you can sort and filter, each scholar's generation, four colour-coded notes under each century, columns you can drag, centuries you can fold or focus on, pop-out panels for any century or scholar, and 106 more scholars from the Ṣaḥābah to today."] },
  { v: "16.59", date: "14 Dec 2026", lines: ["On the Ayah Card, 📖 Ayah opens that āyah in the ONE Ayah view, and the card's Arabic is 30% bigger.", "Search fills the whole window in full screen. After you open a result, 🔍 takes you back to your results, just as you left them."] },
  { v: "16.56", date: "14 Dec 2026", lines: ["On a phone, the ⋮ menu fills the screen's width with five buttons a row: Ayah Card to Bookmark, Copy to Mark complete, English to Derivatives, then Approach to Status."] },
  { v: "16.55", date: "14 Dec 2026", lines: ["The ONE Ayah view: with Read on off, the Ayah view stays on one āyah for study and contemplation. ⓘ Info tells you about it and this āyah, and 🔍 opens a search box."] },
  { v: "16.54", date: "14 Dec 2026", lines: ["🏠 Home is on a computer too: in the Ayah view beside the Surah list, and in Read on."] },
  { v: "16.50", date: "14 Dec 2026", lines: ["An āyah's ⋮ menu: Copy shows its list and copies the āyah, with a short Copied note."] },
  { v: "16.46", date: "14 Dec 2026", lines: [
    "New: QuranRevival Knowledge, with how to use each part of the app and what each release brings. Find it in the Home menu, on the front page, under Asma ul Husna, or tap the version number.",
  ] },
  { v: "16.45", date: "14 Dec 2026", lines: ["Explore opens once every word level is at 50%. The other Approaches need the same, once each is released."] },
  { v: "16.44", date: "14 Dec 2026", lines: ["Explore's card explains when it opens, with buttons to the Vocabulary List and the Word Cards."] },
  { v: "16.43", date: "14 Dec 2026", lines: ["Asma ul Husna's hadith now say Rasulullah Sallallahu A'laihi Wa Sallam, and Rabb where it means Allah."] },
  { v: "16.42", date: "14 Dec 2026", lines: ["The hadith shown with an āyah use the same words."] },
  { v: "16.41", date: "14 Dec 2026", lines: ["Explore is locked for now."] },
  { v: "16.40", date: "14 Dec 2026", lines: ["Only the Writing Approach works for now; the others show a lock and open one by one."] },
  { v: "16.39", date: "14 Dec 2026", lines: ["Learn Deen On-the-Go is no longer part of QuranRevival."] },
  { v: "16.37", date: "14 Dec 2026", lines: ["Track: choose the Approach first."] },
  { v: "16.36", date: "13 Dec 2026", lines: ["Every item in the Study menu has its own icon."] },
  { v: "16.32 to 16.35", date: "13 Dec 2026", lines: [
    "The Āyah card's Approach panel in four titled parts; Learn next's Word by Word in three blocks.",
    "Choose a Unit: the boxes fit their choices, and pull-downs replace the chip.",
  ] },
  { v: "16.30", date: "13 Dec 2026", lines: ["The view buttons are tiles, with the icon above the name."] },
  { v: "16.27 to 16.31", date: "13 Dec 2026", lines: ["In the Mushaf, Aʿūdhu billāh and the Bismillah sit in one gold-framed band, in the Qur'an's font, with room for the ḥarakāt."] },
  { v: "16.26", date: "13 Dec 2026", lines: ["The surah list's top bar is tidier, and the Writing sheet's buttons no longer overlap."] },
  { v: "16.21 to 16.24", date: "13 Dec 2026", lines: [
    "Al-Fātiḥah starts with the Bismillah always in its band.",
    "The Approach walk card gives three ways to its āyah.",
  ] },
  { v: "16.19", date: "12 Dec 2026", lines: ["🏠 Home is in the Ayah view on phones."] },
  { v: "16.16", date: "12 Dec 2026", lines: ["Al-Fātiḥah's Aʿūdhu billāh plays offline."] },
  { v: "16.13", date: "6 Dec 2026", lines: ["Fixes: the Aʿūdhu card, Bangla bookmark captions and the offline list."] },
  { v: "15.62 to 15.66", date: "5 Dec 2026", lines: ["A text-size sheet; the Approach walk gets pull-downs and a Word card link."] },
  { v: "15.55 to 15.61", date: "3 to 4 Dec 2026", lines: [
    "Aʿūdhu billāh and the Bismillah open their Āyah card, and their words open the Word card.",
    "Words you are learning get a tint; a new Mastered stage; tappable Already-known chips.",
  ] },
  { v: "15.51 to 15.54", date: "3 Dec 2026", lines: [
    "The Approach walk: a question, ways to study, a check and a record.",
    "English, Bangla and Word by Word on the Read bar menu in every view; 44 Bangla āyāt corrected by hand.",
  ] },
  { v: "15.29 to 15.50", date: "30 Nov to 3 Dec 2026", lines: [
    "Aʿūdhu billāh and the Bismillah at the start of every sūrah, on screen and in the recitation.",
    "Built-in bookmarks under \"Bookmark Set for You\".",
    "Choose the order of reciters; a refresh brings you back to where you were reading.",
    "The al-Wāqiʿah recording can be saved for offline and downloaded.",
    "Invites can open in QuranRevival.",
  ] },
  { month: "November 2026", lines: [
    "One Ayah view with \"Read on\", and the printed Mushaf page.",
    "The Word card: five levels, Root and Forms, and marks for how well you know a word.",
    "Learn next: the words left to learn in the range you choose, and \"Already known\".",
    "Notes written offline are kept and saved later; recitation can be saved for offline, a sūrah at a time or the whole Qur'an.",
    "Each āyah shows a status stripe; the Āyah card gains Eras and Tafsīr tabs.",
    "Pop-ups can be minimised, made full screen, moved and resized.",
    "The Bewley English translation, and a choice of English translation.",
    "QuranRevival installs as its own app; Google sign-in works in Brave, Safari and Firefox.",
  ] },
  { month: "October 2026 (from v11.39)", lines: [
    "QuranRevival is built from the same source as the Madrasah's app, so both get each fix together.",
    "The Word card's five levels, and Go to its āyah.",
    "Bookmarks for the whole family, with a choice of unit.",
    "Learn next: the Qur'an's words in order of how often they occur, and the Vocabulary review schedule kept in your account.",
    "Āyah posters; Bangla transliteration everywhere.",
    "The Notes pane as a window beside the reading.",
    "QuranRevival opens offline and its first visit is about 2 seconds faster.",
    "Large text sizes fit across Quran Study.",
  ] },
];
