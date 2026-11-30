// Which app an invitation opens (the Owner, 30 Nov 2026): the data rules in app/js/invite-link.js, and the QR build holding the accept-invite page.
// Pure. Run from the repository root:  node tools/i18n-verify/invite-link.mjs [--mutate=NAME]
//   --mutate=qrmsa      "qr" builds an MMSA address                          -> "a QuranRevival invite opens QuranRevival's own accept page" FAILS
//   --mutate=defqr      anything but "msa" becomes QuranRevival              -> "an unknown or stale choice is MMSA" FAILS
//   --mutate=noenc      the token is not escaped                             -> "the token is escaped" FAILS
//   --mutate=drift      QR_ORIGIN drifts from qr.json's address              -> "QR_ORIGIN is QuranRevival's own address (app/apps/qr.json)" FAILS
//   --mutate=heldqr     qr.json no longer holds the accept-invite page       -> "QuranRevival holds the accept-invite page" FAILS
//   --mutate=awayqr     QR's links still send accept-invite to MMSA          -> "a link to accept-invite inside QuranRevival stays in QuranRevival" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const F = "app/js/invite-link.js", QRJSON = "app/apps/qr.json", LINKS = "apps/qr/site/app/js/qr-links.js";
const MUT = {
  qrmsa: [F, 'return inviteAppOf(app) === "qr" ? `${QR_ORIGIN}/app/${q}`', 'return inviteAppOf(app) === "xx" ? `${QR_ORIGIN}/app/${q}`'],
  defqr: [F, 'return value === "qr" ? "qr" : "msa";', 'return value === "msa" ? "msa" : "qr";'],
  noenc: [F, "encodeURIComponent(String(token ?? \"\"))", "String(token ?? \"\")"],
  drift: [F, 'export const QR_ORIGIN = "https://quranrevival.github.io";', 'export const QR_ORIGIN = "https://quranrevival.example";'],
  heldqr: [QRJSON, '"accept-invite.html"', '"accept-invite-x.html"'],
  awayqr: [LINKS, '"about.html", "bookmarks.html",', '"about.html", "accept-invite.html", "bookmarks.html",'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const dir = fs.mkdtempSync("/tmp/invl-");
const read = (f) => {
  let src = fs.readFileSync(f, "utf8");
  if (MUTATE && MUT[MUTATE][0] === f) {
    const [, a, b] = MUT[MUTATE];
    if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
    src = src.split(a).join(b);
  }
  return src;
};
fs.writeFileSync(`${dir}/invite-link.js`, read(F));
const M = await import(`${dir}/invite-link.js`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const HERE = "https://madrasatul-muslimeen.github.io/app/people.html";
const T = "06798f57-e689-4c34-9ca2-cee3ea52c347";

check("an MMSA invite opens MMSA's accept page, as every link always has", M.buildInviteLink(T, "msa", HERE) === `https://madrasatul-muslimeen.github.io/app/accept-invite.html?token=${T}`, M.buildInviteLink(T, "msa", HERE));
check("a QuranRevival invite opens QuranRevival's own accept page", M.buildInviteLink(T, "qr", HERE) === `https://quranrevival.github.io/app/accept-invite.html?token=${T}`, M.buildInviteLink(T, "qr", HERE));
check("an unknown or stale choice is MMSA", ["", null, undefined, "x", "QR", 5].every((v) => M.inviteAppOf(v) === "msa") && M.inviteAppOf("qr") === "qr" && M.inviteAppOf("msa") === "msa" && M.buildInviteLink(T, "zzz", HERE).startsWith("https://madrasatul-muslimeen.github.io/"));
check("the token is escaped", M.buildInviteLink("a b&c=d", "qr", HERE).endsWith("?token=a%20b%26c%3Dd") && M.buildInviteLink("a b&c=d", "msa", HERE).endsWith("?token=a%20b%26c%3Dd"));
check("a missing token gives an empty one, never the word undefined", M.buildInviteLink(undefined, "qr", HERE).endsWith("?token=") && M.buildInviteLink(null, "msa", HERE).endsWith("?token="));
check("the link follows the page it is made on for MMSA (a different host stays that host)", M.buildInviteLink(T, "msa", "https://example.org/app/people.html").startsWith("https://example.org/app/accept-invite.html"));

// Bound back to the source of truth, not retyped (the standing lesson on hardcoded ids).
const qr = JSON.parse(read(QRJSON));
check("QR_ORIGIN is QuranRevival's own address (app/apps/qr.json)", `${M.QR_ORIGIN}/` === qr.address, `${M.QR_ORIGIN} vs ${qr.address}`);
check("QuranRevival holds the accept-invite page", qr.pages.includes("accept-invite.html"), JSON.stringify(qr.pages));
const links = read(LINKS);
const away = links.match(/MMSA_HOME_PAGES = Object\.freeze\(\[([\s\S]*?)\]\)/)?.[1] ?? "";
const held = links.match(/QR_PAGES = Object\.freeze\(\[([\s\S]*?)\]\)/)?.[1] ?? "";
check("a link to accept-invite inside QuranRevival stays in QuranRevival", /accept-invite\.html/.test(held) && !/accept-invite\.html/.test(away), `held=${/accept-invite/.test(held)} away=${/accept-invite/.test(away)}`);

console.log(`\n==== Invite link (which app): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
