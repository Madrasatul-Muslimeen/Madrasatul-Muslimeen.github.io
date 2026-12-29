// PCF MSA J196 (4) -- the report's table (the Owner's approved demo: Day or Week | Approaches | Words, then Total). Pure HTML:
// the page hands in attempts.js attemptReport()'s result, and handles the buttons.
import { t, num } from "./i18n.js";
import { getAppLang } from "./prefs.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const locale = () => (getAppLang() === "bn" ? "bn-BD" : "en-GB");

function rowLabel(row, period) {
  if (period === "week") return row.from.toLocaleDateString(locale(), { weekday: "short", day: "numeric" });
  const month = row.from.toLocaleDateString(locale(), { month: "short" });
  return `${num(row.from.getDate())}–${num(row.to.getDate())} ${month}`;
}

/** `state`: { period: "week"|"month", report: null (loading) | { error } | { restricted } | attemptReport()'s result }. */
export function attemptReportHtml({ period = "week", report = null } = {}) {
  const tab = (id, label) => `<button type="button" class="rc-home-btn rc-report-tab" data-report-period="${id}" aria-pressed="${period === id}">${esc(label)}</button>`;
  const head = `<div class="rc-report-bar"><button type="button" class="rc-home-btn" data-report-back>← ${esc(t("Last read"))}</button>${tab("week", t("This week"))}${tab("month", t("This month"))}</div>`;
  const say = (text) => `${head}<p class="rc-recent-empty">${esc(text)}</p>`;
  if (report == null) return say(t("Loading…"));
  if (report.restricted) return say(t("You can't see this person's study records."));
  if (report.error) return say(t("Couldn't load the report just now."));
  const tr = (cells, tag = "td", cls = "") => `<tr${cls ? ` class="${cls}"` : ""}>${cells.map((c, i) => `<${i ? tag : "th"} ${i ? "" : 'scope="row" '}>${esc(c)}</${i ? tag : "th"}>`).join("")}</tr>`;
  const table = `<table class="rc-report"><thead><tr><th scope="col">${esc(period === "week" ? t("Day") : t("Week"))}</th><th scope="col">${esc(t("Approaches"))}</th><th scope="col">${esc(t("Words"))}</th></tr></thead><tbody>${
    report.rows.map((r) => tr([rowLabel(r, period), num(r.approaches), num(r.words)])).join("")
  }${tr([t("Total"), num(report.approaches), num(report.words)], "td", "rc-report-total")}</tbody></table>`;
  const none = report.approaches || report.words ? "" : `<p class="rc-recent-empty">${esc(t("Nothing counted yet in this time."))}</p>`;
  return `${head}${table}${none}`;
}
