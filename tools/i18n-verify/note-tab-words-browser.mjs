// A Note's formatting tabs keep their whole words (MMSA Architect, 1 Jan 2027: "Paragraph" broke mid-word on a phone).
// At 320/390/1366, en and bn, in the ordinary layout and in the menus layout (tb-drop, PC blocks): no word of a tab is
// split over two lines, every tab is on screen and at least 40px tall, and nothing scrolls sideways.
// Proven against main before the fix: en 320 ("Headings", "Paragraph") and en 390 ("Paragraph") fail there.
// Run from the repository root with serve.js on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
let pass=0, fail=0;
const check=(n,ok,d="")=>ok?(pass++,console.log(`  PASS  ${n}`)):(fail++,console.log(`  FAIL  ${n} ${d}`));
const TS="2026-01-01T00:00:00.000Z", own={tenantId:"t1",ownerPersonId:"p1",ownerUid:"test-uid",schemaVersion:1,createdAt:TS,updatedAt:TS,createdBy:"test-uid"};
const NOTES=[{_id:"t1__n256",noteId:"n256",...own,title:"Started on 2:256",bodyHtml:"<p>No compulsion in religion.</p>",status:"active",visibility:"private",currentRevisionId:"n256-r1"}];
const SRC=[{_id:"t1__s256",sourceLinkId:"s256",...own,noteId:"n256",sourceKey:"ayah:2:256",sourceKind:"quran-unit",relationshipKind:"origin",approachId:null,provenanceKind:"study-note",status:"active"}];
const browser=await chromium.launch();
for (const lang of ["en","bn"]) for (const [w,h] of [[320,640],[390,844],[1366,850]]) for (const menus of [false,true]) {
  const tag=`[${lang} ${w}${menus?" menus":""}]`;
  const ctx=await newContext(browser,{appLang:lang,banner:false,viewport:{width:w,height:h},extraSeedJs:`window.__stubApplyBatches=true;DATA.notes=[...(DATA.notes??[]),...${JSON.stringify(NOTES)}];DATA.noteSources=[...(DATA.noteSources??[]),...${JSON.stringify(SRC)}];`});
  const {page:P}=await openPage(ctx,"/app/journey-map.html?embed=1&note=n256");
  try{
  await P.waitForFunction(()=>/No compulsion/.test(document.querySelector("#notePane:not([hidden])")?.textContent??""),null,{timeout:15000});
  if(menus) await P.evaluate(()=>document.documentElement.classList.add("nn-block"));
  await P.click("#notePane [data-pane-edit-toggle]");
  await P.waitForSelector("#notePane .pane-edit-toolbar:not([hidden]) .tb-tab",{timeout:8000}); await P.waitForTimeout(800);
  const m=await P.evaluate(()=>{const tb=document.querySelector("#notePane .pane-edit-toolbar");return {cls:tb.className,tabs:[...tb.querySelectorAll(".tb-tab")].map(b=>{const r=document.createRange();const words=[];const walk=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n;while((n=walk.nextNode())){for(const x of n.data.matchAll(/\S+/g)){r.setStart(n,x.index);r.setEnd(n,x.index+x[0].length);words.push([x[0],new Set([...r.getClientRects()].map(c=>Math.round(c.top))).size]);}}const br=b.getBoundingClientRect();return {words,w:Math.round(br.width),h:Math.round(br.height),out:br.right>innerWidth+0.5,top:Math.round(br.top)}}),sideways:document.documentElement.scrollWidth-innerWidth}});
  const bad=m.tabs.filter(t=>t.words.some(w=>w[1]>1)||t.out||t.h<39.5);
  check(`${tag} the layout asked for is the one measured`, m.cls.includes("tb-drop")===menus, m.cls);
  check(`${tag} five tabs, whole words, on screen, >= 40px tall, no sideways scroll`, m.tabs.length===5 && !bad.length && m.sideways<=0, JSON.stringify(bad.length?bad:m));
  }catch(e){check(`${tag} ran to the end`,false,e.message.split("\n")[0]);}
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
