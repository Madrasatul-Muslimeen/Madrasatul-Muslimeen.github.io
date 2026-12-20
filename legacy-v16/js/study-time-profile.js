// Study profile: the user name people see instead of their email, and the two switches (the Owner, 15 Dec 2026:
// "Enabling to have a user name, hide their email address"; "Turn-Off switch. Okay."; "A comparative study ladder with
// other users (motivate to contest)"; 18 Dec: "Weekly leagues only", with the country shown). Loaded only when My account
// or the Study time page opens.
//
//   studyProfiles/{uid}  { uid, name, email, userName, userNameLower, record, ladder, country, league, leagueWeek }
//                        + envelope stamps. `ladder` is the "Show me in the weekly leagues" switch; `league` (0-4) and
//                        `leagueWeek` are the league the person plays in and the week they last joined.
//                        Read by the person and the platform admin only.
//   userNames/{lower}    { uid } + stamps, create-only: the first person to save a name keeps it.

import { auth, db } from "./firebase-init.js";
import {
  doc, getDoc, writeBatch, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { t } from "./i18n.js";
import { STUDY_PROFILES, cacheProfile } from "./study-time.js";

export const USER_NAMES = "userNames";
export const USER_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 _.-]{2,23}$/;

/** Fields a profile create and a profile update send (the Rules check compares these with the Rules). */
export const PROFILE_CREATE_FIELDS = Object.freeze(["uid", "name", "email", "userName", "userNameLower", "record", "ladder",
  "country", "league", "leagueWeek", "icon", "schemaVersion", "createdAt", "updatedAt", "createdBy"]);
export const PROFILE_UPDATE_FIELDS = Object.freeze(["name", "email", "userName", "userNameLower", "record", "ladder", "country",
  "league", "leagueWeek", "icon", "updatedAt"]);

const DEFAULTS = { userName: "", userNameLower: "", record: true, ladder: false, country: "", league: 0, leagueWeek: "", icon: "" };

export async function loadProfile(user = auth.currentUser) {
  if (!user) return null;
  const snap = await getDoc(doc(db, STUDY_PROFILES, user.uid));
  const data = snap.exists() ? { ...DEFAULTS, ...snap.data(), exists: true } : { ...DEFAULTS, exists: false };
  cacheProfile(user.uid, data);
  return data;
}

/** Adds the profile writes to `batch`: a create (with the person's Google name and email) or an update. */
export function profileWrite(batch, user, current, patch) {
  const ref = doc(db, STUDY_PROFILES, user.uid);
  if (current?.exists) {
    batch.update(ref, { ...patch, updatedAt: serverTimestamp() });
  } else {
    batch.set(ref, {
      uid: user.uid, name: user.displayName || "", email: user.email || "", ...DEFAULTS, ...patch,
      schemaVersion: 1, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), createdBy: user.uid,
    });
  }
}

/** Makes the profile if this person has none yet, so the owner's list can name them. */
export async function ensureProfile(user = auth.currentUser) {
  const p = await loadProfile(user);
  if (!p || p.exists) return p;
  const batch = writeBatch(db);
  profileWrite(batch, user, p, {});
  await batch.commit();
  return loadProfile(user);
}

/** Saves a user name. Returns { ok: true } or { ok: false, why } in words the person can act on. */
export async function saveUserName(raw) {
  const user = auth.currentUser;
  if (!user) return { ok: false, why: t("Sign in first.") };
  const name = String(raw || "").trim().replace(/\s+/g, " ");
  const current = await loadProfile(user);
  if (!name) {
    const batch = writeBatch(db);
    profileWrite(batch, user, current, { userName: "", userNameLower: "", ladder: false });
    await batch.commit();
    cacheProfile(user.uid, { ...current, userName: "", ladder: false });
    import("./study-league.js").then((m) => m.leaveThisWeek(user.uid)).catch(() => {}); // no entry this week is fine
    return { ok: true };
  }
  if (!USER_NAME_RE.test(name)) {
    return { ok: false, why: t("A user name has 3 to 24 letters or numbers (English letters), and may have spaces, dots, dashes or underscores.") };
  }
  const lower = name.toLowerCase();
  const claimRef = doc(db, USER_NAMES, lower);
  const claim = await getDoc(claimRef);
  if (claim.exists() && claim.data().uid !== user.uid) return { ok: false, why: t("Someone already uses that user name. Try another.") };
  const batch = writeBatch(db);
  if (!claim.exists()) {
    batch.set(claimRef, { uid: user.uid, schemaVersion: 1, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), createdBy: user.uid });
  }
  profileWrite(batch, user, current, { userName: name, userNameLower: lower });
  await batch.commit();
  cacheProfile(user.uid, { ...current, userName: name });
  return { ok: true };
}

/** Turns "Record my study time" or "Show me in the weekly leagues" on or off. */
export async function saveSwitch(key, on) {
  const user = auth.currentUser;
  if (!user || !["record", "ladder"].includes(key)) return;
  const current = await loadProfile(user);
  const batch = writeBatch(db);
  profileWrite(batch, user, current, { [key]: !!on });
  await batch.commit();
  cacheProfile(user.uid, { ...current, [key]: !!on });
  if (key === "ladder" && !on) {
    // Take this week's entry out of the leagues now, not only from the next week.
    const { leaveThisWeek } = await import("./study-league.js");
    await leaveThisWeek(user.uid);
    const { leaveBoards } = await import("./study-boards.js");
    await leaveBoards(user.uid);
  }
}

/** Saves the profile picture (one of the pictures of non-living things; "" shows none). */
export async function saveIcon(icon) {
  const user = auth.currentUser;
  if (!user) return;
  const { PROFILE_ICONS } = await import("./study-boards.js");
  const pick = PROFILE_ICONS.includes(icon) ? icon : "";
  const current = await loadProfile(user);
  const batch = writeBatch(db);
  profileWrite(batch, user, current, { icon: pick });
  await batch.commit();
  cacheProfile(user.uid, { ...current, icon: pick });
}

/** Saves the country shown beside the user name in the weekly leagues ("" shows none). */
export async function saveCountry(code) {
  const user = auth.currentUser;
  if (!user) return;
  const { COUNTRY_CODES } = await import("./study-league.js");
  const country = COUNTRY_CODES.includes(code) ? code : "";
  const current = await loadProfile(user);
  const batch = writeBatch(db);
  profileWrite(batch, user, current, { country });
  await batch.commit();
  cacheProfile(user.uid, { ...current, country });
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** The "Study profile" block, used by My account and by the Study time page's Settings. */
export async function mountStudySettings(container, { onChange = () => {} } = {}) {
  const user = auth.currentUser;
  if (!user) { container.textContent = t("Sign in to choose a user name and your study time settings."); return; }
  container.innerHTML = `<p style="margin:0.4rem 0">${esc(t("Loading…"))}</p>`;
  let p;
  try { p = await loadProfile(user); } catch (err) {
    container.textContent = t("Your study settings could not load ({why}).", { why: err?.code || err?.message || err });
    return;
  }
  const { COUNTRY_CODES, countryName, flagOf, guessCountry } = await import("./study-league.js");
  const { PROFILE_ICONS } = await import("./study-boards.js");
  const lang = document.documentElement.lang || "en";
  const countries = COUNTRY_CODES.map((c) => [c, countryName(c, lang)]).sort((a, b) => a[1].localeCompare(b[1]));
  const guess = guessCountry();
  const shownCountry = p.country || guess;
  container.innerHTML = `
    <div class="study-settings" style="display:flex;flex-direction:column;gap:0.6rem;font-size:0.9rem">
      <strong>${esc(t("Study profile"))}</strong>
      <label style="display:flex;flex-direction:column;gap:0.25rem">${esc(t("User name (shown instead of your email)"))}
        <span style="display:flex;gap:0.4rem"><input type="text" maxlength="24" data-st-name value="${esc(p.userName)}"
          style="flex:1;min-height:36px;min-width:0" placeholder="${esc(t("e.g. Abdullah 21"))}" />
          <button type="button" data-st-save style="min-height:36px">${esc(t("Save"))}</button></span></label>
      <div data-st-msg role="status" style="font-size:0.82rem"></div>
      <label style="display:flex;gap:0.5rem;align-items:center"><input type="checkbox" data-st-switch="record" ${p.record !== false ? "checked" : ""} />
        ${esc(t("Record my study time"))}</label>
      <label style="display:flex;gap:0.5rem;align-items:center"><input type="checkbox" data-st-switch="ladder" ${p.ladder ? "checked" : ""} ${p.userName ? "" : "disabled"} />
        ${esc(t("Show me in the leagues and boards"))}</label>
      ${p.userName ? "" : `<div data-st-needname style="font-size:0.8rem;opacity:0.85">${esc(t("Save a user name above first, then this switch can be turned on."))}</div>`}
      <div style="display:flex;flex-direction:column;gap:0.25rem">${esc(t("Profile picture (shown beside your user name)"))}
        <div data-st-icons role="radiogroup" style="display:flex;flex-wrap:wrap;gap:0.25rem">
          <button type="button" role="radio" data-st-icon="" aria-checked="${p.icon ? "false" : "true"}" style="min-width:36px;min-height:36px;font-size:0.75rem">${esc(t("None"))}</button>
          ${PROFILE_ICONS.map((i) => `<button type="button" role="radio" data-st-icon="${i}" aria-checked="${p.icon === i ? "true" : "false"}" style="min-width:36px;min-height:36px;font-size:1.2rem;${p.icon === i ? "outline:2px solid currentColor;" : ""}">${i}</button>`).join("")}
        </div></div>
      <label style="display:flex;flex-direction:column;gap:0.25rem">${esc(t("Country (shown beside your user name)"))}
        <select data-st-country style="min-height:36px">
          <option value="">${esc(t("Don't show my country"))}</option>
          ${countries.map(([c, n]) => `<option value="${c}" ${c === shownCountry ? "selected" : ""}>${flagOf(c)} ${esc(n)}${!p.country && c === guess ? ` (${esc(t("suggested from your device"))})` : ""}</option>`).join("")}
        </select></label>
      <div style="font-size:0.8rem;opacity:0.85">${esc(t("The leagues and boards show only your user name, picture, country, points, words and Approaches done, and when you last studied. Choose a user name first."))}
        <a href="privacy.html?navBack=1">${esc(t("Privacy"))}</a> · <a href="study-time.html?navBack=1">📊 ${esc(t("Study time"))}</a></div>
    </div>`;
  const msg = container.querySelector("[data-st-msg]");
  const say = (text, bad = false) => { msg.textContent = text; msg.style.color = bad ? "#b3261e" : ""; };
  container.querySelector("[data-st-save]").addEventListener("click", async (e) => {
    e.target.disabled = true;
    say(t("Saving…"));
    try {
      const r = await saveUserName(container.querySelector("[data-st-name]").value);
      if (r.ok) {
        say(t("Saved."));
        container.querySelector('[data-st-switch="ladder"]').disabled = !container.querySelector("[data-st-name]").value.trim();
        container.querySelector("[data-st-needname]")?.remove();
        onChange();
      } else say(r.why, true);
    } catch (err) {
      say(t("Could not save ({why}).", { why: err?.code || err?.message || err }), true);
    }
    e.target.disabled = false;
  });
  const countryBox = container.querySelector("[data-st-country]");
  const saveCountryNow = async () => {
    say(t("Saving…"));
    try { await saveCountry(countryBox.value); say(t("Saved.")); onChange(); } catch (err) {
      say(t("Could not save ({why}).", { why: err?.code || err?.message || err }), true);
    }
  };
  countryBox.addEventListener("change", saveCountryNow);
  container.querySelector("[data-st-icons]").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-st-icon]");
    if (!b) return;
    say(t("Saving…"));
    try {
      await saveIcon(b.dataset.stIcon);
      for (const x of container.querySelectorAll("[data-st-icon]")) {
        const on = x === b;
        x.setAttribute("aria-checked", String(on));
        x.style.outline = on && x.dataset.stIcon ? "2px solid currentColor" : "";
      }
      say(t("Saved."));
      onChange();
    } catch (err) { say(t("Could not save ({why}).", { why: err?.code || err?.message || err }), true); }
  });
  for (const box of container.querySelectorAll("[data-st-switch]")) {
    box.addEventListener("change", async () => {
      say(t("Saving…"));
      try {
        await saveSwitch(box.dataset.stSwitch, box.checked);
        if (box.dataset.stSwitch === "ladder" && box.checked && !p.country && countryBox.value) await saveCountry(countryBox.value);
        say(t("Saved."));
        onChange();
      } catch (err) {
        box.checked = !box.checked;
        say(t("Could not save ({why}).", { why: err?.code || err?.message || err }), true);
      }
    });
  }
}
