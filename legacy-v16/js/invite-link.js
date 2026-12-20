// Which app an invitation opens (the Owner, 30 Nov 2026: "Why do sharing the QR app shows MM site? It should show QR site", then "A, do it").
// PURE: no Firebase, no DOM. An invite is created on the People page and its link is the accept-invite page of ONE of the two sites: MMSA (the page the link
// was made on) or QuranRevival (its own accept-invite page, built from the same source; the title and look are QuranRevival's). Both sites use the same
// Firebase project (D1), so the same invite token works on either. The default stays MMSA, as every link has always been.
export const INVITE_APPS = Object.freeze(["msa", "qr"]);
export const QR_ORIGIN = "https://quranrevival.github.io"; // bound to app/apps/qr.json "address" by tools/i18n-verify/invite-link.mjs

/** "qr" or "msa": anything else (a stale or odd saved value) is MMSA. */
export function inviteAppOf(value) {
  return value === "qr" ? "qr" : "msa";
}

/** The address a person opens to accept the invite. `hereHref` is the page the link is made on (MMSA's own origin for "msa"). */
export function buildInviteLink(token, app, hereHref) {
  const q = `accept-invite.html?token=${encodeURIComponent(String(token ?? ""))}`;
  return inviteAppOf(app) === "qr" ? `${QR_ORIGIN}/app/${q}` : new URL(q, hereHref).href;
}
