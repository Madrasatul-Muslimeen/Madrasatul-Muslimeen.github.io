// The Knowledge boards tab of the Study time page (the Owner, 18-19 Dec 2026): Words known at each Word card level, each
// Approach by Surah and by Ayat, and the Approach wheel in three designs with a switch (Champions, Podium, You and the
// best), each learner shown by their profile picture (non-living things only). Loaded by import() when the tab opens.

import { t, num } from "./i18n.js";
import { getAppLang } from "./prefs.js";
import { localDate } from "./study-time.js";
import { countryName, flagOf } from "./study-league.js";
import { settingsNote } from "./study-time-page.js";
import {
  STUDY_BOARDS, WORD_BOARDS, SURAH_TOTAL, AYAH_TOTAL, badgeFor, readBoards, gainOf,
} from "./study-boards.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pctText = (p) => (p > 0 && p < 1 ? p.toFixed(1) : String(Math.round(p)));
const GOLD = "#C9A24B", SILVER = "#9aa5ad", BRONZE = "#b4723c", MINE = "#1F3A6E";

let approachNames = null;
async function approaches() {
  if (approachNames) return approachNames;
  const [{ APPROACH_TEMPLATES }, { OPEN_APPROACHES }] = await Promise.all([import("./catalogue-data.js"), import("./hidden-modules.js")]);
  approachNames = APPROACH_TEMPLATES
    .filter((a) => /^approach_\d\d$/.test(a.id) && (!Array.isArray(OPEN_APPROACHES) || OPEN_APPROACHES.includes(a.id)))
    .map((a) => ({ id: a.id, short: a.shortName?.[getAppLang()] || a.shortName?.en || a.name?.en || a.id }));
  return approachNames;
}

function seenText(e) {
  const at = e.lastAt?.toDate?.();
  if (!at) return "—";
  return `${localDate(at) === localDate() ? t("Today") : localDate(at)} ${at.toTimeString().slice(0, 5)}`;
}
const who = (e) => `${e.icon ? `<span aria-hidden="true">${esc(e.icon)}</span> ` : ""}${esc(e.userName)}${e.country ? ` <span title="${esc(countryName(e.country, getAppLang()))}">${flagOf(e.country)}</span>` : ""}`;

/** One board: rank, picture and user name, count, % with badge and bar, this week's gain, last seen. */
function boardHtml(rows, { total, unit, get, sort, scope, me, country, isAdmin }) {
  let list = rows.filter((e) => scope === "all" || e.country === country)
    .map((e) => ({ e, n: Math.max(0, Math.min(total, Number(get(e)) || 0)), g: gainOf(e, get) }))
    .filter((r) => r.n > 0 || r.e.id === me);
  list.sort((a, b) => (sort === "gain" ? b.g - a.g : b.n - a.n) || String(a.e.userName).localeCompare(String(b.e.userName)));
  const i = list.findIndex((r) => r.e.id === me);
  const key = sort === "gain" ? "g" : "n";
  let youLine = "";
  if (i === 0) youLine = t("You are number 1 of {all}.", { all: num(list.length) });
  else if (i > 0) {
    youLine = t("You are number {n} of {all}. {more} more {unit} takes you past {name}.",
      { n: num(i + 1), all: num(list.length), more: num(list[i - 1][key] - list[i][key] + 1), unit: t(unit), name: list[i - 1].e.userName });
  }
  const shown = list.slice(0, 100);
  if (i >= 100) shown.push(list[i]);
  return `${youLine ? `<p class="st-note">${esc(youLine)}</p>` : ""}
    ${shown.length ? `<table class="st-table"><thead><tr><th>#</th><th>${esc(t("User name"))}</th><th>${esc(t(unit))}</th><th>%</th><th>${esc(t("This week"))}</th><th>${esc(t("Last seen"))}</th>${isAdmin ? "<th></th>" : ""}</tr></thead><tbody>
      ${shown.map((r) => {
        const p = (r.n / total) * 100;
        return `<tr class="${r.e.id === me ? "st-me" : ""}"><td>${num(list.indexOf(r) + 1)}</td><td>${who(r.e)}</td><td style="white-space:nowrap">${esc(num(r.n))}</td>
          <td style="white-space:nowrap"><b>${esc(pctText(p))}%</b> ${badgeFor(p)}<span class="st-bar-track" style="display:block;height:0.35rem;margin-top:0.15rem"><span class="st-bar-fill" style="width:${Math.max(1, p)}%"></span></span></td>
          <td>+${esc(num(r.g))}</td><td class="st-muted">${esc(seenText(r.e))}</td>
          ${isAdmin ? `<td><button type="button" data-hide-board="${esc(r.e.id)}">${esc(t("Hide"))}</button></td>` : ""}</tr>`;
      }).join("")}</tbody></table>` : `<p class="st-muted">${esc(t("No one is on this board yet."))}</p>`}`;
}

/** An Approach's count from an entry, capped at the Qur'an's total, so a forged entry can never draw past the wheel's rim. */
const apprOf = (id, by) => (e) => Math.max(0, Math.min(by === "surah" ? SURAH_TOTAL : AYAH_TOTAL, Math.round(Number(e.appr?.[id]?.[by === "surah" ? "s" : "a"]) || 0)));

/** The Approach wheel: every Approach a slice, in one of three designs. */
function wheelHtml(rows, list, ctx) {
  const { design, by, me, sel } = ctx;
  const total = by === "surah" ? SURAH_TOTAL : AYAH_TOTAL;
  const N = list.length, step = (2 * Math.PI) / Math.max(1, N), R0 = 30, R1 = 168;
  const pt = (a, r) => [(r * Math.sin(a)).toFixed(1), (-r * Math.cos(a)).toFixed(1)];
  const wedge = (a0, a1, r0, r1, fill, extra = "") => {
    const [x0, y0] = pt(a0, r0), [x1, y1] = pt(a0, r1), [x2, y2] = pt(a1, r1), [x3, y3] = pt(a1, r0);
    return `<path d="M${x0} ${y0}L${x1} ${y1}A${r1} ${r1} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r0} ${r0} 0 0 0 ${x0} ${y0}Z" fill="${fill}" ${extra}/>`;
  };
  const arc = (a0, a1, r, stroke, dash = "") => {
    const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r);
    return `<path d="M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}" fill="none" stroke="${stroke}" stroke-width="2.2" ${dash}/>`;
  };
  const rr = (p) => R0 + (R1 - R0) * p;
  const ranked = list.map((a) => rows.map((e) => ({ e, n: apprOf(a.id, by)(e) })).filter((r) => r.n > 0).sort((x, y) => y.n - x.n));
  const hue = new Map();
  rows.forEach((e, i) => hue.set(e.id, Math.round((i * 137.5) % 360)));
  const colour = (id) => (id === me ? MINE : `hsl(${hue.get(id)} 60% 48%)`);
  let h = "";
  for (const q of [0.25, 0.5, 0.75, 1]) h += `<circle r="${rr(q)}" fill="none" stroke="#ddd" ${q < 1 ? 'stroke-dasharray="2 3"' : ""}/>`;
  const crowns = new Map(), medals = new Map();
  let lead = 0, near = 0;
  list.forEach((a, i) => {
    const a0 = i * step, a1 = a0 + step, top = ranked[i];
    h += wedge(a0, a1, R0, R1, i === sel ? "#f6f2e4" : "transparent", `stroke="#ddd" data-slice="${i}" style="cursor:pointer"`);
    const [lx, ly] = pt(a0 + step / 2, R1 + 13);
    if (design === "A") {
      const L = top[0];
      if (L) {
        crowns.set(L.e.id, (crowns.get(L.e.id) || 0) + 1);
        h += wedge(a0 + 0.01, a1 - 0.01, R0, rr(L.n / total), colour(L.e.id), `opacity="0.85" data-slice="${i}" style="cursor:pointer"`);
        h += `<text x="${lx}" y="${ly}" font-size="12" text-anchor="middle" dominant-baseline="middle">${esc(L.e.icon || "●")}</text>`;
      }
    } else {
      h += `<text x="${lx}" y="${ly}" font-size="8" fill="#777" text-anchor="middle" dominant-baseline="middle">${esc(a.id.slice(-2))}</text>`;
    }
    if (design === "B") {
      const w = step / 3;
      [GOLD, SILVER, BRONZE].forEach((c, j) => {
        const r = top[j];
        if (!r) return;
        h += wedge(a0 + w * j + 0.006, a0 + w * (j + 1) - 0.006, R0, rr(r.n / total), c, `data-slice="${i}" style="cursor:pointer"`);
        const m = medals.get(r.e.id) || [0, 0, 0];
        m[j]++;
        medals.set(r.e.id, m);
      });
    }
    if (design === "C") {
      const mine = top.find((r) => r.e.id === me);
      const k = top.findIndex((r) => r.e.id === me);
      if (k === 0) lead++; else if (k > 0 && k < 10) near++;
      if (mine) h += wedge(a0 + 0.01, a1 - 0.01, R0, rr(mine.n / total), MINE, `opacity="0.85" data-slice="${i}" style="cursor:pointer"`);
      if (top[0]) {
        const ten = top.slice(0, 10);
        h += arc(a0 + 0.01, a1 - 0.01, rr(top[0].n / total), GOLD)
          + arc(a0 + 0.01, a1 - 0.01, rr(ten.reduce((s, r) => s + r.n, 0) / ten.length / total), "#777", 'stroke-dasharray="2 2"');
      }
    }
  });
  h += `<text y="4" text-anchor="middle" font-size="10" fill="#777">${esc(by === "surah" ? t("Surahs") : t("Ayat"))}</text>`;
  const byId = new Map(rows.map((e) => [e.id, e]));
  let legend = "";
  if (design === "A") {
    legend = `<b>${esc(t("Crowns (Approaches led)"))}</b>: ${[...crowns].sort((x, y) => y[1] - x[1]).map(([id, c]) =>
      `<span style="display:inline-block;margin:0.1rem 0.5rem 0.1rem 0"><span style="color:${colour(id)}">■</span> ${who(byId.get(id))}${id === me ? ` (${esc(t("you"))})` : ""} <b>${num(c)}</b></span>`).join("") || esc(t("No one yet."))}`;
  } else if (design === "B") {
    const top = [...medals].sort((x, y) => y[1][0] - x[1][0] || y[1][1] - x[1][1] || y[1][2] - x[1][2]).slice(0, 10);
    legend = `<b>${esc(t("Medal table"))}</b>${top.length ? `<table class="st-table"><tbody>${top.map(([id, [g, s, b]], j) => `<tr class="${id === me ? "st-me" : ""}"><td>${num(j + 1)}</td><td>${who(byId.get(id))}</td><td>🥇 ${num(g)}</td><td>🥈 ${num(s)}</td><td>🥉 ${num(b)}</td></tr>`).join("")}</tbody></table>` : ` ${esc(t("No one yet."))}`}`;
  } else {
    legend = `<span style="color:${MINE}">■</span> ${esc(t("you"))} &nbsp; <span style="color:${GOLD}">━</span> ${esc(t("the leader"))} &nbsp; <span style="color:#777">┅</span> ${esc(t("top 10 average"))}<br>${esc(t("You lead {lead} Approaches and are in the top 10 of {near} more.", { lead: num(lead), near: num(near) }))}`;
  }
  const s = list[sel] || list[0];
  const slice = ranked[list.indexOf(s)] || [];
  const meIdx = slice.findIndex((r) => r.e.id === me);
  const sliceList = s ? `<b>${esc(s.id.slice(-2))} ${esc(t(s.short))}</b>: ${esc(by === "surah" ? t("Surahs finished, of 114") : t("Ayat Achieved or Mastered, of 6,236"))}
    <table class="st-table"><tbody>${slice.slice(0, 10).map((r, j) => `<tr class="${r.e.id === me ? "st-me" : ""}"><td>${["🥇", "🥈", "🥉"][j] || num(j + 1)}</td><td>${who(r.e)}</td><td style="white-space:nowrap">${esc(num(r.n))}</td><td style="white-space:nowrap">${esc(pctText((r.n / total) * 100))}%</td></tr>`).join("")}</tbody></table>
    ${meIdx >= 10 ? `<p class="st-muted">${esc(t("You are number {n} here.", { n: num(meIdx + 1) }))}</p>` : ""}` : "";
  return `<svg viewBox="-205 -205 410 410" style="width:100%;max-width:30rem;display:block;margin:0 auto" role="img" aria-label="${esc(t("The Approach wheel"))}">${h}</svg>
    <div style="font-size:0.88rem;margin:0.4rem 0">${legend}</div><div>${sliceList}</div>`;
}

const EXPLAIN = {
  A: "Each slice belongs to the learner who leads that Approach: filled in their colour as far as their %, with their picture at the edge.",
  B: "Each slice has three bars: gold for number 1, silver for 2 and bronze for 3. The longer the bar, the more of that Approach they have done.",
  C: "Your own progress in each Approach, with a gold line for the leader and a dashed line for the top 10 average.",
};

/** Draws the Knowledge boards tab into `box`. ctx carries the user, isAdmin and the tab's own choices. */
export async function renderBoards(box, ctx) {
  const b = (ctx.boards ||= { view: "words", level: "wbw", sort: "known", scope: "all", appr: "", by: "ayah", design: "A", sel: 0 });
  box.innerHTML = `<p>${esc(t("Loading…"))}</p>`;
  let rows, list;
  try {
    // One read of the boards a minute at most, however often the choices above the board change.
    const fresh = ctx.boardsRows && Date.now() - ctx.boardsRows.at < 60000;
    [rows, list] = await Promise.all([fresh ? ctx.boardsRows.rows : readBoards(), approaches()]);
    if (!fresh) ctx.boardsRows = { at: Date.now(), rows };
  } catch (err) {
    box.innerHTML = `<p class="st-warn">${esc(t("The boards could not load ({why}).", { why: err?.code || err?.message || "" }))}</p>`;
    return;
  }
  const me = ctx.user.uid;
  const prof = JSON.parse(localStorage.getItem("mm_study_profile") || "null");
  const country = prof?.country || "";
  if (!b.appr || !list.some((a) => a.id === b.appr)) b.appr = (list.find((a) => a.id === "approach_05") || list[0])?.id || "";
  const btn = (attr, val, cur, label) => `<button type="button" data-${attr}="${esc(val)}" class="${val === cur ? "st-on" : ""}">${label}</button>`;
  const head = `<div class="st-range">${btn("bview", "words", b.view, `📖 ${esc(t("Words known"))}`)}${btn("bview", "appr", b.view, `🧭 ${esc(t("Approaches"))}`)}${btn("bview", "wheel", b.view, `🎡 ${esc(t("Approach wheel"))}`)}</div>`;
  const note = prof?.ladder && prof?.userName ? "" : settingsNote(t("You are not on the boards yet. To join, open {settings}, save a user name, then switch on \"Show me in the leagues and boards\". Your counts are added when you open the Word card or My Status."));
  const sortRow = `<div class="st-range">${btn("bsort", "known", b.sort, esc(t("Most known")))}${btn("bsort", "gain", b.sort, esc(t("Most gained this week")))}
    ${btn("bscope", "all", b.scope, `🌍 ${esc(t("Everyone"))}`)}${country ? btn("bscope", "country", b.scope, `${flagOf(country)} ${esc(t("My country"))}`) : ""}</div>`;
  const opts = { sort: b.sort, scope: b.scope === "country" ? "country" : "all", me, country, isAdmin: ctx.isAdmin };
  let body = "";
  if (b.view === "words") {
    const L = WORD_BOARDS.find((x) => x.key === b.level) || WORD_BOARDS[0];
    body = `<div class="st-range">${WORD_BOARDS.map((x) => btn("blevel", x.key, L.key, esc(t(x.name)))).join("")}</div>${sortRow}
      ${boardHtml(rows, { ...opts, total: L.total, unit: L.unit, get: (e) => e.words?.[L.key] })}
      <p class="st-muted">${esc(t("{level}: out of {total} {unit}, counted as the Word card's {level} tab counts them. Badges at 10, 25, 50, 75 and 100%.", { level: t(L.name), total: num(L.total), unit: t(L.unit) }))}</p>`;
  } else if (b.view === "appr") {
    const total = b.by === "surah" ? SURAH_TOTAL : AYAH_TOTAL;
    body = `<label class="st-muted">${esc(t("Approach"))} <select data-bappr style="min-height:36px">${list.map((a) => `<option value="${a.id}" ${a.id === b.appr ? "selected" : ""}>${esc(a.id.slice(-2))} ${esc(t(a.short))}</option>`).join("")}</select></label>
      <div class="st-range">${btn("bby", "surah", b.by, esc(t("By Surah")))}${btn("bby", "ayah", b.by, esc(t("By Ayat")))}</div>${sortRow}
      ${boardHtml(rows, { ...opts, total, unit: b.by === "surah" ? "Surahs" : "Ayat", get: apprOf(b.appr, b.by) })}
      <p class="st-muted">${esc(b.by === "surah" ? t("A Surah counts once it is Achieved or Mastered for this Approach, out of 114, as My Status counts it.") : t("Ayat Achieved or Mastered for this Approach, out of 6,236, as My Status counts them."))}</p>`;
  } else {
    body = `<div class="st-range">${btn("bdesign", "A", b.design, esc(t("Champions")))}${btn("bdesign", "B", b.design, esc(t("Podium")))}${btn("bdesign", "C", b.design, esc(t("You and the best")))}</div>
      <div class="st-range">${btn("bby", "ayah", b.by, esc(t("By Ayat")))}${btn("bby", "surah", b.by, esc(t("By Surah")))}</div>
      <p class="st-muted">${esc(t(EXPLAIN[b.design]))} ${esc(t("Tap a slice to see its leaders."))}</p>
      ${wheelHtml(rows, list, { design: b.design, by: b.by, me, sel: Math.min(b.sel, list.length - 1) })}`;
  }
  box.innerHTML = head + note + body;
  box.onclick = async (e) => {
    const el = e.target.closest("button, [data-slice]");
    if (!el) return;
    const d = el.dataset;
    if (d.bview) b.view = d.bview; else if (d.blevel) b.level = d.blevel; else if (d.bsort) b.sort = d.bsort;
    else if (d.bscope) b.scope = d.bscope; else if (d.bby) b.by = d.bby; else if (d.bdesign) b.design = d.bdesign;
    else if (d.slice != null) b.sel = Number(d.slice);
    else if (d.hideBoard) {
      el.disabled = true;
      try {
        const [{ db }, fs] = await Promise.all([import("./firebase-init.js"), import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")]);
        await fs.updateDoc(fs.doc(db, STUDY_BOARDS, d.hideBoard), { hidden: true, updatedAt: fs.serverTimestamp() });
        ctx.boardsRows = null;
      } catch (err) { el.textContent = t("Could not save ({why}).", { why: err?.code || "" }); return; }
    } else return;
    renderBoards(box, ctx);
  };
  const sel = box.querySelector("[data-bappr]");
  if (sel) sel.onchange = () => { b.appr = sel.value; renderBoards(box, ctx); };
}
