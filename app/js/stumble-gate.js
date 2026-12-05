// Stumble to Unlock: the public gate for every INBOUND link (Word Card, Ayah Card, the Grammar approach entry, Hadith and Dua cards).
// The module ships hidden until the Owner approves it from the demo. Until then no shared page may show a link into it, so each link renders
// only when isStumblePublic() is true. The ARCHITECT flips STUMBLE_PUBLIC in the release that registers the module; the Lead never does.
export const STUMBLE_PUBLIC = false;
export function isStumblePublic() { return STUMBLE_PUBLIC; }
