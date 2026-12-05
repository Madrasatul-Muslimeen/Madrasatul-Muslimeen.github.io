// Stumble to Unlock: how every suite serves the public gate (app/js/stumble-gate.js). Added 5 Dec 2026 at the Architect's request, BEFORE the real gate is flipped.
// A suite must never rely on the real file's value: "gate off" is the real file with STUMBLE_PUBLIC explicitly false, "gate on" the same file with it explicitly true,
// so both states stay proved whatever the real file says. gateSource() throws when the line is missing or not unique (a mutation-style anchor guard).
import fs from "node:fs";
export const GATE_FILE = "app/js/stumble-gate.js";
const LINE = /export const STUMBLE_PUBLIC = (true|false);/g;
export function gateSource(real, on) {
  if ((real.match(LINE) ?? []).length !== 1) throw new Error("stumble-gate.js: the STUMBLE_PUBLIC line is missing or not unique");
  return real.replace(LINE, `export const STUMBLE_PUBLIC = ${on ? "true" : "false"};`);
}
/** Serve the gate file to a browser context with the state forced either way. `edit` may first change the real source (a mutation). */
export async function routeGate(ctx, on, edit = (s) => s) {
  await ctx.route("**/js/stumble-gate.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: gateSource(edit(fs.readFileSync(GATE_FILE, "utf8")), on) }));
}
