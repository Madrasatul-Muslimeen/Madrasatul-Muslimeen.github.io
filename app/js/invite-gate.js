// INVITE ONLY (the Owner, 2 Jan 2027: nobody signs in or looks inside without an invite).
// A classic script in each page's <head>: a device not yet confirmed as a member shows nothing but the invite
// screen. A confirmed device paints as before (no wait, no extra read); invite-gate-check.js then only watches
// for sign-out. It works on the two live sites; localStorage "mm_gate_force"=1 turns it on elsewhere for tests.
// accept-invite.html and privacy.html do not load it. The real protection of data is firestore.rules.
(function () {
  try {
    var live = ["madrasatul-muslimeen.github.io", "quranrevival.github.io"].indexOf(location.hostname) >= 0;
    if (!live && localStorage.getItem("mm_gate_force") !== "1") return;
    if (!localStorage.getItem("mm_member_uid")) {
      var s = document.createElement("style");
      s.textContent = "html.mm-locked body > *:not(#mmGate) { display: none !important; }";
      document.head.appendChild(s);
      document.documentElement.classList.add("mm-locked");
    }
  } catch (e) { return; }
  import("./invite-gate-check.js").catch(function () {
    if (!document.documentElement.classList.contains("mm-locked")) return; // a confirmed device stays open
    document.addEventListener("DOMContentLoaded", function () {
      var p = document.createElement("p"); p.id = "mmGate";
      p.textContent = "This app is by invitation only. Please connect to the internet and open it again.";
      document.body.appendChild(p);
    });
  });
})();
