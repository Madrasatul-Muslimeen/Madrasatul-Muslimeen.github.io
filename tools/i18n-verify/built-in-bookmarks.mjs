// Built-in bookmark folders and bookmarks (the Owner, 30 Nov 2026): the data rules in app/js/built-in-bookmarks.js. Pure. Run from the repository root:
//   node tools/i18n-verify/built-in-bookmarks.mjs [--mutate=NAME]
//   --mutate=anyid       an id without the bi- prefix is accepted from the document -> "only bi- ids are accepted" FAILS
//   --mutate=keepremoved a removed bookmark inside the folder is captured too       -> "a folder is captured with its live contents only" FAILS
//   --mutate=delretire   stopping a built-in DELETES it                             -> "stopping a built-in keeps it, marked retired" FAILS
//   --mutate=showretired a retired built-in is still shown                          -> "a retired built-in is shown to no one" FAILS
//   --mutate=nohidefold  removing a built-in folder leaves what is in it            -> "removing a built-in folder removes what is in it" FAILS
//   --mutate=mutates     the overlay writes into the person's own document          -> "the overlay does not change the person's own document" FAILS
//   --mutate=flatparent  re-enabling a nested folder puts it at the top level        -> "a nested folder keeps its built-in parent when made built-in again" FAILS
//   --mutate=noroot      built-ins are drawn at the top level again                 -> "every built-in sits under one folder named Bookmark Set for You" FAILS
//   --mutate=dupeown     the owner sees a second copy of what they made built-in    -> "the owner sees their own folder, not a second copy" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const F = "app/js/built-in-bookmarks.js";
const MUT = {
  anyid: [F, "if (!raw || typeof raw !== \"object\" || !ID.test(raw.id ?? \"\") || !isBuiltInId(raw.id)) return null;\n  const name = text(raw.name, MAX_NAME);\n  if (!name) return null;", "if (!raw || typeof raw !== \"object\" || !ID.test(raw.id ?? \"\")) return null;\n  const name = text(raw.name, MAX_NAME);\n  if (!name) return null;"],
  keepremoved: [F, "if (b.removed || !ids.includes(b.folderId)) continue;", "if (!ids.includes(b.folderId)) continue;"],
  delretire: [F, "    folders: s.folders.map((f) => (gone.has(f.id) ? { ...f, retired: true } : f)),\n    items: s.items.map((i) => (i.id === bid || gone.has(i.folderId) ? { ...i, retired: true } : i)),", "    folders: s.folders.filter((f) => !gone.has(f.id)),\n    items: s.items.filter((i) => !(i.id === bid || gone.has(i.folderId))),"],
  showretired: [F, "const liveF = s.folders.filter((f) => !f.retired);\n  const hiddenF", "const liveF = s.folders;\n  const hiddenF"],
  nohidefold: [F, "for (let grew = true; grew; ) { grew = false; for (const f of liveF) if (f.parentId && hiddenF.has(f.parentId) && !hiddenF.has(f.id)) { hiddenF.add(f.id); grew = true; } }\n  const folders = liveF.filter((f) => !hiddenF.has(f.id));\n  const items = s.items.filter((i) => !i.retired && !hidden.has(i.id) && !hiddenF.has(i.folderId));", "const folders = liveF.filter((f) => !hiddenF.has(f.id));\n  const items = s.items.filter((i) => !i.retired && !hidden.has(i.id));"],
  mutates: [F, "  return { ...(bookmarksDoc ?? {}), folders: [...(bookmarksDoc?.folders ?? []), ...folders], saved: [...(bookmarksDoc?.saved ?? []), ...saved] };", "  if (bookmarksDoc) { bookmarksDoc.folders = [...(bookmarksDoc.folders ?? []), ...folders]; bookmarksDoc.saved = [...(bookmarksDoc.saved ?? []), ...saved]; return bookmarksDoc; }\n  return { folders, saved };"],
  flatparent: [F, "      : id === folderId && f.parentId && s.folders.some((x) => x.id === builtInIdFor(f.parentId) && !x.retired) ? builtInIdFor(f.parentId) : null;", "      : null;"],
  noroot: [F, "const withRoot = v.folders.length > 0 || v.items.length > 0;", "const withRoot = false;"],
  dupeown: [F, "const v = { folders: v0.folders.filter((f) => !skippedF.has(f.id)), items: v0.items.filter((i) => !own.has(i.id) && !skippedF.has(i.folderId)) };", "const v = { folders: v0.folders, items: v0.items };"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const dir = fs.mkdtempSync("/tmp/bib-");
let src = fs.readFileSync(F, "utf8");
if (MUTATE) {
  const [, a, b] = MUT[MUTATE];
  if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
  src = src.split(a).join(b);
}
fs.writeFileSync(`${dir}/built-in-bookmarks.js`, src);
const M = await import(`${dir}/built-in-bookmarks.js`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const J = (x) => JSON.stringify(x);
const tdoc = (s) => ({ [M.BUILT_IN_FIELD]: s });

// A person's own bookmarks document: folder f1 (with sub-folder f2), bookmarks b1 (in f1), b2 (in f2), b3 (in f1, removed), b4 (unfiled), folder f3 removed.
const own = () => ({
  folders: [{ id: "f1", name: "Quran Study - ONE AYAH a Day", parentId: null }, { id: "f2", name: "Week 1", parentId: "f1" }, { id: "f3", name: "Old", parentId: null, removed: true }],
  saved: [
    { id: "b1", name: "Ayah 1", moduleId: "quranrevival", subjectId: "quran", position: "ayah:1:1", programId: "none", settings: { unit: "ayah", n: 1 }, folderId: "f1" },
    { id: "b2", name: "Ayah 2", moduleId: "quranrevival", subjectId: "quran", position: "ayah:1:2", programId: "none", folderId: "f2" },
    { id: "b3", name: "Gone", moduleId: "deen", subjectId: "t42", position: "t42", programId: "none", folderId: "f1", removed: true },
    { id: "b4", name: "Loose", moduleId: "arabic", subjectId: "x", position: "x", programId: "none", folderId: null },
  ],
});

// --- reading what is stored ---
const odd = [undefined, null, {}, tdoc(7), tdoc("x"), tdoc([]), tdoc({ folders: 5, items: "no" }), tdoc({ folders: [null, 3, {}], items: [null, "x"] })];
check("an empty or odd tenant document gives no built-ins and never throws", odd.every((d) => J(M.builtInFromTenantDoc(d)) === J({ folders: [], items: [] })));
const dirty = M.builtInFromTenantDoc(tdoc({
  folders: [{ id: "bi-f1", name: "  Good   folder ", parentId: null }, { id: "f9", name: "no prefix" }, { id: "bi-f2", name: "" }, { id: "bi-f1", name: "dup" }, { id: "bi-f4 x", name: "bad id" }],
  items: [{ id: "bi-b1", name: "Ok", moduleId: "arabic", subjectId: "s", folderId: "bi-f1" }, { id: "bi-b2", name: "Bad module", moduleId: "Bad Module!", subjectId: "s" }, { id: "b3", name: "no prefix", moduleId: "arabic", subjectId: "s" }, { id: "bi-b4", name: "No subject", moduleId: "arabic", subjectId: "" }],
}));
check("only bi- ids are accepted (a stray id cannot pose as built-in), names tidied, duplicates and unusable entries dropped", dirty.folders.length === 1 && dirty.folders[0].name === "Good folder" && dirty.items.length === 1 && dirty.items[0].id === "bi-b1", J(dirty));
const big = M.builtInFromTenantDoc(tdoc({ items: [{ id: "bi-b1", name: "n", moduleId: "arabic", subjectId: "s", settings: { blob: "x".repeat(9000) } }, { id: "bi-b2", name: "n", moduleId: "arabic", subjectId: "s", settings: [1, 2] }] }));
check("a huge or odd `settings` is dropped, the bookmark itself is kept", big.items.length === 2 && big.items.every((i) => i.settings === null));

// --- making a folder / a bookmark built-in ---
const doc1 = own(), snap1 = J(doc1);
let s = M.withFolderBuiltIn(undefined, doc1, "f1");
check("making a folder built-in captures it, its sub-folder and its live bookmarks, under bi- ids", s.folders.map((f) => f.id).sort().join() === "bi-f1,bi-f2" && s.items.map((i) => i.id).sort().join() === "bi-b1,bi-b2", J(s));
check("the sub-folder keeps its place (parent bi-f1) and each bookmark its folder", s.folders.find((f) => f.id === "bi-f2").parentId === "bi-f1" && s.folders.find((f) => f.id === "bi-f1").parentId === null && s.items.find((i) => i.id === "bi-b2").folderId === "bi-f2" && s.items.find((i) => i.id === "bi-b1").folderId === "bi-f1");
check("a folder is captured with its live contents only (a removed bookmark is left out)", !s.items.some((i) => i.id === "bi-b3"));
check("a bookmark's own details are kept (module, subject, position, settings)", J(s.items.find((i) => i.id === "bi-b1")) === J({ id: "bi-b1", name: "Ayah 1", moduleId: "quranrevival", subjectId: "quran", position: "ayah:1:1", settings: { unit: "ayah", n: 1 }, programId: "none", folderId: "bi-f1" }), J(s.items.find((i) => i.id === "bi-b1")));
check("making it built-in does not change the person's own document", J(doc1) === snap1);
check("a removed or unknown folder is not captured", J(M.withFolderBuiltIn(undefined, own(), "f3")) === J({ folders: [], items: [] }) && J(M.withFolderBuiltIn(undefined, own(), "nope")) === J({ folders: [], items: [] }));
const again = M.withFolderBuiltIn(s, { ...own(), folders: own().folders.map((f) => (f.id === "f1" ? { ...f, name: "Renamed" } : f)) }, "f1");
check("making it built-in again refreshes it, once (no copy)", again.folders.filter((f) => f.id === "bi-f1").length === 1 && again.folders.find((f) => f.id === "bi-f1").name === "Renamed" && again.items.length === 2);
const one = M.withBookmarkBuiltIn(undefined, own(), "b4");
check("one bookmark can be made built-in, unfiled", one.items.length === 1 && one.items[0].id === "bi-b4" && one.items[0].folderId === null && one.folders.length === 0, J(one));
check("a bookmark whose folder is built-in joins that folder; otherwise it is unfiled", M.withBookmarkBuiltIn(M.withFolderBuiltIn(undefined, own(), "f1"), { ...own(), saved: [...own().saved, { id: "b5", name: "New", moduleId: "arabic", subjectId: "y", position: "y", programId: "none", folderId: "f1" }] }, "b5").items.find((i) => i.id === "bi-b5").folderId === "bi-f1" && M.withBookmarkBuiltIn(undefined, own(), "b1").items[0].folderId === null);
check("a removed or unknown bookmark is not captured", M.withBookmarkBuiltIn(undefined, own(), "b3").items.length === 0 && M.withBookmarkBuiltIn(undefined, own(), "zzz").items.length === 0);

const par = M.withFolderBuiltIn(undefined, own(), "f1");
const kid = M.withFolderBuiltIn(M.withBuiltInRetired(par, "f2"), own(), "f2");
check("a nested folder keeps its built-in parent when made built-in again", kid.folders.find((f) => f.id === "bi-f2").parentId === "bi-f1" && !kid.folders.find((f) => f.id === "bi-f2").retired, J(kid.folders));
check("a nested folder made built-in while its parent is not goes to the top", M.withFolderBuiltIn(undefined, own(), "f2").folders.find((f) => f.id === "bi-f2").parentId === null);

// --- stopping a built-in ---
const full = M.withBookmarkBuiltIn(M.withFolderBuiltIn(undefined, own(), "f1"), own(), "b4");
const stopped = M.withBuiltInRetired(full, "f1");
check("stopping a built-in keeps it, marked retired (nothing is deleted)", stopped.folders.length === full.folders.length && stopped.items.length === full.items.length && stopped.folders.every((f) => f.retired) && stopped.items.filter((i) => i.id !== "bi-b4").every((i) => i.retired), J(stopped));
check("stopping a folder stops what is in it, and nothing else", !stopped.items.find((i) => i.id === "bi-b4").retired);
check("stopping one bookmark stops only that bookmark", M.withBuiltInRetired(full, "b4").items.find((i) => i.id === "bi-b4").retired === true && M.withBuiltInRetired(full, "b4").folders.every((f) => !f.retired));
check("isMadeBuiltIn follows make and stop (by the person's id or the bi- id)", M.isMadeBuiltIn(full, "f1") && M.isMadeBuiltIn(full, "bi-f1") && M.isMadeBuiltIn(full, "b4") && !M.isMadeBuiltIn(stopped, "f1") && !M.isMadeBuiltIn(full, "nope"));
check("making a stopped one built-in again brings it back", M.isMadeBuiltIn(M.withFolderBuiltIn(stopped, own(), "f1"), "f1"));

// --- what a person sees ---
const other = { folders: [], saved: [] }; // someone else, with no bookmarks of their own
const seen = M.overlayBuiltIn(other, full, []);
const real = (o) => o.folders.filter((f) => !f.setForYou); // the drawing-only "Bookmark Set for You" folder is not one of the stored built-ins (2 Dec 2026)
check("a member sees the built-ins, flagged, in their own document's shape", real(seen).length === 2 && seen.saved.length === 3 && real(seen).every((f) => f.builtIn === true && f.removed === false) && seen.saved.every((i) => i.builtIn === true));
check("a retired built-in is shown to no one", real(M.overlayBuiltIn(other, stopped, [])).length === 0 && M.overlayBuiltIn(other, stopped, []).saved.length === 1);
const mine = own(), mineSnap = J(mine);
const ov = M.overlayBuiltIn(mine, full, []);
check("the person's own entries come first and are untouched", ov.folders.slice(0, 3).map((f) => f.id).join() === "f1,f2,f3" && ov.saved.slice(0, 4).map((b) => b.id).join() === "b1,b2,b3,b4");
const mem = { folders: [], saved: [{ id: "z1", name: "Mine", moduleId: "arabic", subjectId: "q", position: "q", programId: "none", folderId: null }] }, memSnap = J(mem);
M.overlayBuiltIn(mem, full, []);
check("the overlay does not change the person's own document", J(mine) === mineSnap && J(mem) === memSnap && mem.saved.length === 1);
check("the owner sees their own folder, not a second copy", ov.folders.filter((f) => f.builtIn).length === 0 && ov.saved.filter((b) => b.builtIn).length === 0, J(ov.folders.filter((f) => f.builtIn)) + J(ov.saved.filter((b) => b.builtIn)));
check("a member who removed one built-in bookmark no longer sees it, and sees the rest", M.overlayBuiltIn(other, full, ["bi-b4"]).saved.map((i) => i.id).sort().join() === "bi-b1,bi-b2");
check("removing a built-in folder removes what is in it", real(M.overlayBuiltIn(other, full, ["bi-f1"])).length === 0 && M.overlayBuiltIn(other, full, ["bi-f1"]).saved.map((i) => i.id).join() === "bi-b4");
check("removing only the sub-folder keeps the rest of the folder", real(M.overlayBuiltIn(other, full, ["bi-f2"])).map((f) => f.id).join() === "bi-f1" && M.overlayBuiltIn(other, full, ["bi-f2"]).saved.map((i) => i.id).sort().join() === "bi-b1,bi-b4");
check("the person's own removed list is read from their document when none is passed", real(M.overlayBuiltIn({ folders: [], saved: [], hiddenBuiltIn: ["bi-f1"] }, full)).length === 0);
// The Owner, 2 Dec 2026: every built-in sits under ONE folder, "Bookmark Set for You".
const top = M.overlayBuiltIn(other, full, []);
const root = top.folders.find((f) => f.setForYou);
check("every built-in sits under one folder named Bookmark Set for You", !!root && root.name === "Bookmark Set for You" && root.parentId === null && real(top).filter((f) => !f.parentId || f.parentId === root.id).every((f) => f.parentId === root.id) && top.saved.filter((i) => !i.folderId || i.folderId === root.id || real(top).some((f) => f.id === i.folderId)).every((i) => i.folderId), J(top.folders.map((f) => [f.id, f.parentId])) + J(top.saved.map((i) => [i.id, i.folderId])));
check("a nested built-in folder keeps its own parent, and the top ones go under the set", real(top).find((f) => f.id === "bi-f2")?.parentId === "bi-f1" && real(top).find((f) => f.id === "bi-f1")?.parentId === root.id);
check("with nothing built-in (or everything removed) there is no Bookmark Set for You folder", !M.overlayBuiltIn(other, { folders: [], items: [] }, []).folders.some((f) => f.setForYou) && !M.overlayBuiltIn(other, full, ["bi-f1", "bi-b4"]).folders.some((f) => f.setForYou));
check("removing a built-in never touches someone else's view", M.overlayBuiltIn(other, full, ["bi-f1", "bi-b4"]).saved.length === 0 && M.overlayBuiltIn(other, full, []).saved.length === 3);

// --- the removed list, and the person's own hidden ids ---
check("what a person removed is offered back: the top item only (a removed folder is listed, not its contents)", J(M.removedBuiltIn(full, ["bi-f1", "bi-b1", "bi-b4"]).map((r) => r.id + ":" + r.kind)) === J(["bi-f1:folder", "bi-b4:bookmark"]), J(M.removedBuiltIn(full, ["bi-f1", "bi-b1", "bi-b4"])));
check("restoring puts it back", M.overlayBuiltIn(other, full, M.withBuiltInHidden(M.withBuiltInHidden([], "bi-b4", true), "bi-b4", false)).saved.length === 3);
check("the hidden list holds bi- ids only, once each", J(M.hiddenBuiltInOf({ hiddenBuiltIn: ["bi-a", "bi-a", "x", 5, "bi-b c", "bi-d"] })) === J(["bi-a", "bi-d"]) && J(M.withBuiltInHidden(["bi-a"], "plain", true)) === J(["bi-a"]) && J(M.withBuiltInHidden(["bi-a"], "bi-a", true)) === J(["bi-a"]));
check("a retired built-in is not offered back", M.removedBuiltIn(stopped, ["bi-f1"]).length === 0);

// --- the save ---
const calls = [];
const out = await M.saveBuiltInSettings({}, "t1", { folders: [{ id: "bi-f1", name: "A", parentId: null }, { id: "plain", name: "bad" }], items: [] }, async (...a) => { calls.push(a); });
check("saving writes ONE additive field on the tenant document, cleaned", calls.length === 1 && calls[0][1] === "tenants" && calls[0][2] === "t1" && Object.keys(calls[0][3]).join() === "builtInBookmarks" && calls[0][3].builtInBookmarks.folders.length === 1 && out.folders.length === 1, J(calls));

console.log(`\n==== Built-in bookmarks: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
