# Waqiah recording: archive.org item recorded as the intended future host (3 Dec 2026)

The Owner uploaded Sūrah al-Wāqiʿah to archive.org: https://archive.org/details/surah-waqiah_202612 (file `Surah Waqiah.webm`, 13,036,416 bytes, md5 `e9d4b8bac80a47c119ee19629eea9b24`, identical to `tools/quran-data-pull/output/audio/waqiah.webm`; HTTP Range supported; direct URL `https://archive.org/download/surah-waqiah_202612/Surah%20Waqiah.webm`).

**Decision (the MSA Architect, 3 Dec 2026, option A):** the repository copy stays the playing and offline source for now. Nothing was switched.

If the Owner later says freeing the 13 MB file matters, the switch is a separate round after #1873: Waqiʿah moves from the same-origin "local recording" path (`isLocalRecitationUrl`, blob playback, `waqiah-offline-browser` nolocal/noplay/noforget) to the archive reciters' path (`sw.js` handleRecitationAudio, the Architect's file, which must answer the file name with a space), and the real-audio suites (`opening-audio-browser`, `sync-audit-browser`, `waqiah-*`) need a Range-serving route for that item in place of the silent archive.org mock.
