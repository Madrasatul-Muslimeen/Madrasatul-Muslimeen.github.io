// Stumble to Unlock: the public gate for every INBOUND link (Word Card, Ayah Card, the Grammar approach entry, Hadith and Dua cards).
// The module ships hidden until the Owner approves it from the demo. Until then no shared page may show a link into it, so each link renders
// only when isStumblePublic() is true. The ARCHITECT flips STUMBLE_PUBLIC in the release that registers the module; the Lead never does.
export const STUMBLE_PUBLIC = false;
export function isStumblePublic() { return STUMBLE_PUBLIC; }
// The āyāt that have a LIVE lesson on the Stumble page, so a link into a lesson is offered only where one exists (never a dead end).
// Al-Fatihah only today; a check binds this list to data/stumble/surah-001.json, so a lesson approved or withdrawn fails it until this is updated.
export const STUMBLE_LESSON_AYAT = Object.freeze({ 1: Object.freeze([1, 2, 3, 4, 5, 6, 7]) });
export function hasStumbleLesson(surah, ayah) { return !!STUMBLE_LESSON_AYAT[surah]?.includes(ayah); }
export function stumbleLessonHref(surah, ayah) { return `./stumble.html?surah=${surah}&ayah=${ayah}&back=1`; }
