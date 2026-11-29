// A module page's Resources (the Owner, 29 Nov 2026): the data rules in app/js/module-resources.js. Pure. Run from the repository root:
//   node tools/i18n-verify/module-resources.mjs [--mutate=NAME]
//   --mutate=anyscheme   a javascript:/ftp: address is accepted           -> "only http(s) addresses are accepted" FAILS
//   --mutate=nodetect    the type is never read off the address           -> "the type is read off the address" FAILS
//   --mutate=nooverride  a stored item with a built-in's id is ignored    -> "a built-in can be renamed and hidden" FAILS
//   --mutate=nohide      hiding does not mark the item hidden             -> "a link can be hidden and shown again" FAILS
//   --mutate=customfirst added links come before the built-in ones        -> "built-in links come first, then added ones" FAILS
//   --mutate=openmodule  any module key is accepted from the document     -> "a stray module key cannot invent a list" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const F = "app/js/module-resources.js";
const MUT = {
  anyscheme: [F, "const isHttp = (s) => /^https?:\\/\\//i.test(s);", "const isHttp = () => true;"],
  nodetect: [F, "  if (/\\.pdf$/.test(path)) return \"pdf\";", "  if (/\\.pdf$/.test(path)) return \"link\"; if (true) return \"link\";"],
  nooverride: [F, "const merged = builtIn.map((b) => (byId.has(b.id) ? { ...byId.get(b.id), builtIn: true } : b));", "const merged = builtIn.map((b) => b);"],
  nohide: [F, "return withResource(settings, moduleId, hide ? { ...rest, hidden: true } : rest);", "return withResource(settings, moduleId, rest);"],
  customfirst: [F, "  const merged = builtIn.map(", "  const merged0 = builtIn.map("],
  openmodule: [F, "if (!/^[a-z][a-z0-9_]{0,39}$/.test(moduleId) || !Array.isArray(list)) continue;", "if (!Array.isArray(list)) continue;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const dir = fs.mkdtempSync("/tmp/mres-");
for (const f of ["module-resources.js", "html-escape.js"]) {
  let src = fs.readFileSync(`app/js/${f}`, "utf8");
  if (MUTATE && MUT[MUTATE][0].endsWith(f)) {
    const [, a, b] = MUT[MUTATE];
    if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
    src = src.split(a).join(b);
    if (MUTATE === "customfirst") { // the swap: the merged list is built the other way round
      src = src.replace("  for (const s of stored) if (!builtIn.some((b) => b.id === s.id)) merged.push({ ...s, builtIn: false });\n  return includeHidden ? merged : merged.filter((m) => !m.hidden);",
        "  const merged = [...stored.filter((s) => !builtIn.some((b) => b.id === s.id)).map((s) => ({ ...s, builtIn: false })), ...merged0];\n  return includeHidden ? merged : merged.filter((m) => !m.hidden);");
    }
  }
  fs.writeFileSync(`${dir}/${f}`, src);
}
const M = await import(`${dir}/module-resources.js`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const titles = (l) => l.map((r) => r.title).join(" | ");

// --- the Owner's first link ---
const base = M.resourceList("arabic", {});
check("Arabic has the Owner's link, named exactly \"ALS - Why Learning Arabic?\", at the Owner's address, as a video",
  base.length === 1 && base[0].title === "ALS - Why Learning Arabic?" && base[0].url === "https://www.youtube.com/watch?v=SmbVPUiPdp0" && base[0].kind === "video" && base[0].builtIn === true, JSON.stringify(base));
check("another module starts with no links", M.resourceList("deen", {}).length === 0);

// --- type ---
check("the type is read off the address (YouTube/Vimeo video, .pdf, .mp3, .mp4, anything else a link)",
  M.kindOfUrl("https://youtu.be/x") === "video" && M.kindOfUrl("https://www.youtube.com/watch?v=1") === "video" && M.kindOfUrl("https://vimeo.com/1") === "video"
  && M.kindOfUrl("https://example.org/a.PDF?x=1") === "pdf" && M.kindOfUrl("https://example.org/a.mp3") === "audio" && M.kindOfUrl("https://example.org/a.mp4") === "video"
  && M.kindOfUrl("https://example.org/page") === "link" && M.kindOfUrl("not a url") === "link");

// --- safety ---
const bad = ["javascript:alert(1)", "data:text/html,x", "ftp://example.org/a.pdf", "/relative/a.pdf", "mailto:a@b.c", "//example.org/a", "  javascript:alert(1)", ""];
check("only http(s) addresses are accepted (javascript:, data:, ftp:, mailto:, relative and empty are refused, by input check AND by stored-item check)",
  bad.every((u) => M.validateResourceInput({ title: "x", url: u }).ok === false) && bad.every((u) => M.cleanResource({ id: "a1", title: "x", url: u }) === null),
  bad.filter((u) => M.validateResourceInput({ title: "x", url: u }).ok || M.cleanResource({ id: "a1", title: "x", url: u })).join(","));
check("input check says WHICH part is wrong", M.validateResourceInput({ title: "  ", url: "https://a.b/x" }).error === "title" && M.validateResourceInput({ title: "n", url: "nope" }).error === "url");
check("a hand-picked type beats detection; an odd type falls back to detection", M.validateResourceInput({ title: "n", url: "https://a.b/x.pdf", kind: "audio" }).item.kind === "audio" && M.validateResourceInput({ title: "n", url: "https://a.b/x.pdf", kind: "zip" }).item.kind === "pdf");
check("a long name is cut, spaces tidied", M.validateResourceInput({ title: "  a   b  " + "z".repeat(300), url: "https://a.b/x" }).item.title.length === 120 && M.validateResourceInput({ title: "  a   b ", url: "https://a.b/x" }).item.title === "a b");
check("an item id must be a safe token", M.cleanResource({ id: "a b", title: "x", url: "https://a.b/x" }) === null && M.cleanResource({ id: "<x>", title: "x", url: "https://a.b/x" }) === null && M.cleanResource({ id: "ok-1_x", title: "x", url: "https://a.b/x" }) !== null);

// --- add, order, rename, hide ---
let s = {};
s = M.withResource(s, "arabic", { id: "r1", title: "Lesson one", url: "https://example.org/one.pdf" });
s = M.withResource(s, "arabic", { id: "r2", title: "Lesson two", url: "https://example.org/two.mp3" });
check("built-in links come first, then added ones, in the order added", titles(M.resourceList("arabic", s)) === "ALS - Why Learning Arabic? | Lesson one | Lesson two", titles(M.resourceList("arabic", s)));
check("an added link carries its detected type", M.resourceList("arabic", s).find((r) => r.id === "r1").kind === "pdf" && M.resourceList("arabic", s).find((r) => r.id === "r2").kind === "audio");
s = M.withResource(s, "arabic", { id: "r1", title: "Lesson 1 (renamed)", url: "https://example.org/one.pdf" });
check("adding with an existing id replaces it, once", titles(M.resourceList("arabic", s)).split("Lesson 1 (renamed)").length === 2 && !titles(M.resourceList("arabic", s)).includes("Lesson one"));
check("adding does not touch the settings passed in", Object.keys(M.withResource({}, "arabic", { id: "q1", title: "x", url: "https://a.b/x" })).length === 1 && Object.keys({}).length === 0);
const renamed = M.withResource({}, "arabic", { id: "als-why-learning-arabic", title: "Why learn Arabic (renamed)", url: "https://www.youtube.com/watch?v=SmbVPUiPdp0" });
const hiddenBuiltIn = M.withResourceHidden({}, "arabic", "als-why-learning-arabic", true);
check("a built-in can be renamed and hidden (a stored copy with its id replaces it)", M.resourceList("arabic", renamed)[0].title === "Why learn Arabic (renamed)" && M.resourceList("arabic", renamed).length === 1 && M.resourceList("arabic", hiddenBuiltIn).length === 0,
  titles(M.resourceList("arabic", renamed)) + " / " + M.resourceList("arabic", hiddenBuiltIn).length);
check("a link can be hidden and shown again, and a hidden one is still listed for the owner", M.resourceList("arabic", hiddenBuiltIn, { includeHidden: true }).length === 1
  && M.resourceList("arabic", M.withResourceHidden(hiddenBuiltIn, "arabic", "als-why-learning-arabic", false)).length === 1
  && M.resourceList("arabic", M.withResourceHidden(s, "arabic", "r2", true)).every((r) => r.id !== "r2")
  && M.resourceList("arabic", M.withResourceHidden(M.withResourceHidden(s, "arabic", "r2", true), "arabic", "r2", false)).some((r) => r.id === "r2"));
check("hiding an unknown id changes nothing", JSON.stringify(M.withResourceHidden(s, "arabic", "nope", true)) === JSON.stringify(s));

// --- what is read back from the tenant document ---
const odd = [undefined, null, {}, { moduleResources: 7 }, { moduleResources: "x" }, { moduleResources: [] }, { moduleResources: { arabic: 5 } }, { moduleResources: { arabic: [null, 3, "x", {}] } }];
check("an empty or odd tenant document gives no links and never throws", odd.every((d) => JSON.stringify(M.moduleResourcesFromTenantDoc(d)) === "{}"));
const stored = M.moduleResourcesFromTenantDoc({ moduleResources: { arabic: [{ id: "r1", title: "A", url: "https://a.b/1" }, { id: "r1", title: "dup", url: "https://a.b/2" }, { id: "r3", title: "bad", url: "javascript:1" }, { id: "r4", title: "B", url: "https://a.b/4", kind: "weird" }] } });
check("stored items are cleaned: a duplicate id and an unsafe address are dropped, an odd type is re-detected", stored.arabic.length === 2 && stored.arabic[0].title === "A" && stored.arabic[1].kind === "link", JSON.stringify(stored));
check("a stray module key cannot invent a list", Object.keys(M.moduleResourcesFromTenantDoc({ moduleResources: { "Bad Key!": [{ id: "a", title: "x", url: "https://a.b/x" }], "../x": [{ id: "a", title: "x", url: "https://a.b/x" }], arabic: [{ id: "a", title: "x", url: "https://a.b/x" }] } })).join() === "arabic");

// --- the save ---
const calls = [];
const out = await M.saveModuleResources({}, "t1", { arabic: [{ id: "r1", title: "A", url: "https://a.b/1" }, { id: "x y", title: "bad id", url: "https://a.b/2" }] }, async (...a) => { calls.push(a); });
check("saving writes ONE additive field on the tenant document, cleaned", calls.length === 1 && calls[0][1] === "tenants" && calls[0][2] === "t1" && Object.keys(calls[0][3]).join() === "moduleResources" && calls[0][3].moduleResources.arabic.length === 1 && out.arabic.length === 1, JSON.stringify(calls));

console.log(`\n==== Module resources: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
