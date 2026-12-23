/* Staff dashboard: 1099 contractor applications and agreements (owner only). */
window.LHContractors = (function () {
  "use strict";
  var API = "/api/staff/contractors", current = null;
  var ID = { none: "Not started", started: "Started", processing: "Being checked", retry: "Needs another try", review: "Name differs: please check", verified: "Confirmed" };
  function $(id) { return document.getElementById(id); }
  function el(p, tag, text, cls) { var e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; p.appendChild(e); return e; }
  function say(m) { $("ctMsg").textContent = m; }
  function post(path, body) { return apiFetch(API + path, { method: "POST", body: JSON.stringify(body || {}) }); }
  function button(p, label, cls, fn) {
    var b = el(p, "button", label, "btn " + cls); b.type = "button"; b.style.margin = "6px 8px 0 0";
    b.addEventListener("click", function () { say(""); b.disabled = true; fn().catch(function (e) { say(e.message); }).then(function () { b.disabled = false; }); });
  }

  function card(a) {
    var d = el($("ctList"), "div", "", "ct-card"), t = a.details || {};
    el(d, "h3", a.name + (a.business ? " (" + a.business + ")" : "")).style.margin = "0 0 8px";
    el(d, "p", a.phone + " \u00b7 " + a.email);
    el(d, "p", [a.kind, t.town, t.crew && "Crew: " + t.crew, t.years && "Years: " + t.years, t.insurance && "Insurance: " + t.insurance].filter(Boolean).join(" \u00b7 "), "note");
    if (t.services || t.message) el(d, "p", [t.services, t.message].filter(Boolean).join(". "), "note");
    var stage = !a.quizPassed ? "Did not pass the test" : a.status === "REJECTED" ? "Turned down" : a.status === "PENDING" ? "Passed. Ready for interview" :
      a.status === "SIGNED" ? (a.coSignedAt ? "Signed by both sides" : "Signed. Needs your signature") : "Approved. ID check: " + (ID[a.idStatus] || a.idStatus);
    el(d, "p", "Test " + a.quizScore + "/30 \u00b7 " + stage).style.fontWeight = "700";
    if (a.partyText) el(d, "p", "Agreement made out to: " + a.partyText);
    if (a.idName && a.idStatus === "review") el(d, "p", "Name on ID: " + a.idName);

    if (a.quizPassed && a.status !== "SIGNED") button(d, a.status === "APPROVED" ? "Send a New Link" : "Approve and Send Link", a.status === "PENDING" ? "btn-primary" : "btn-ghost", function () {
      return post("/" + a.id + "/approve").then(function (r) { link(a, r); return load(); });
    });
    if (a.status === "APPROVED" && a.idStatus !== "verified") button(d, "I Checked Their ID Myself", "btn-ghost", function () {
      if (!confirm("Confirm that you have seen " + a.name + "'s government ID and it matches them.")) return Promise.resolve();
      return post("/" + a.id + "/accept-id").then(load);
    });
    if (a.status === "PENDING" || a.status === "APPROVED") button(d, "Turn Down", "btn-ghost", function () {
      if (!confirm("Turn down " + a.name + "? Their private link stops working.")) return Promise.resolve();
      return post("/" + a.id + "/reject").then(load);
    });
    if (a.status === "SIGNED") button(d, a.coSignedAt ? "View Signed Agreement" : "Read and Sign", a.coSignedAt ? "btn-ghost" : "btn-primary", function () {
      return apiFetch(API + "/" + a.id + "/copy").then(function (s) { view(a, s); });
    });
    if (a.coSignedAt) button(d, "Send Them Their Copy", "btn-ghost", function () {
      return post("/" + a.id + "/approve").then(function (r) { link(a, r); });
    });
    if (a.coSignedAt) {
      el(d, "p", a.login ? "Login: " + (a.login.ended ? "access ended" : a.login.ready ? "ready" : "sent, waiting for them to set a password") + " (" + a.login.email + ")" : "Login: not made yet");
      if (!a.login || !a.login.ended) button(d, a.login ? (a.login.ready ? "Send a Password Reset" : "Send Login Again") : "Send Login", a.login ? "btn-ghost" : "btn-primary", function () { return sendLogin(a); });
    }
  }

  function sendLogin(a, email) {
    return post("/" + a.id + "/login", email ? { email: email } : {}).then(function (r) { loginLink(a, r); return load(); }).catch(function (e) {
      if (!/already has an account/i.test(e.message)) throw e;
      var other = prompt(e.message + " Type the other email here:");
      if (other) return sendLogin(a, other.trim());
    });
  }
  function loginLink(a, r) {
    var box = $("ctLink"), url = location.origin + "/set-password#" + r.inviteToken; box.textContent = ""; box.style.display = "";
    el(box, "h3", "Login for " + a.name).style.marginTop = "0";
    el(box, "p", (r.emailSent ? "Emailed to " + r.email + ". Here is a copy in case it never arrives." : "The email could not be sent, so give them this link yourself.") + " It works for 2 hours.");
    el(box, "p", url).style.overflowWrap = "anywhere";
    button(box, "Copy Link", "btn-primary", function () { return navigator.clipboard.writeText(url).then(function () { say("Link copied."); }); });
    var t = el(box, "a", "Text It", "btn btn-ghost"); t.style.marginTop = "6px";
    t.href = "sms:" + a.phone.replace(/[^\d+]/g, "") + "?&body=" + encodeURIComponent("Lavender House Cleaning: your contractor login is ready. Set your password here (private, works for 2 hours): " + url);
    el(box, "p", "Before you give them a visit, record their background check on the Cleaners tab.").style.fontWeight = "700";
    box.focus();
  }
  function link(a, r) {
    var box = $("ctLink"), url = location.origin + "/contractor-agreement#" + r.token; box.textContent = ""; box.style.display = "";
    el(box, "h3", "Private link for " + a.name).style.marginTop = "0";
    el(box, "p", r.emailSent ? "Emailed to " + a.email + ". Here is a copy in case it never arrives:" : "Email isn't set up yet, so send them this link yourself. It works for 24 hours, and only the newest link works.");
    el(box, "p", url).style.overflowWrap = "anywhere";
    button(box, "Copy Link", "btn-primary", function () { return navigator.clipboard.writeText(url).then(function () { say("Link copied."); }); });
    var t = el(box, "a", "Text It", "btn btn-ghost"); t.style.marginTop = "6px";
    t.href = "sms:" + a.phone.replace(/[^\d+]/g, "") + "?&body=" + encodeURIComponent((a.status === "SIGNED" ? "Lavender House Cleaning: here is your signed agreement. Please save your copy (private, works for 24 hours): " : "Lavender House Cleaning: you're approved for the next step. Verify your ID, then read and sign your agreement here (private, works for 24 hours): ") + url);
    box.focus();
  }

  function view(a, s) {
    current = a; $("ctView").style.display = "";
    LHAgreement.draw($("ctDoc"), s.text, a.name); LHAgreement.signatures($("ctDoc"), s);
    $("ctSign").style.display = s.coSignedAt ? "none" : ""; $("ctView").scrollIntoView();
  }
  function setup() {
    return apiFetch(API + "/agreement").then(function (g) {
      var box = $("ctSetup"); box.textContent = "";
      var on = g.version && g.idCheckReady;
      el(box, "h3", on ? "Online contractor signing is on" : "Two steps to turn on contractor signing").style.marginTop = "0";
      el(box, "p", (g.version ? "\u2713 Agreement saved (version " + g.version + ")" : "\u25cb Save the agreement text at the bottom of this tab"));
      el(box, "p", (g.idCheckReady ? "\u2713 Stripe ID checks connected" : "\u25cb Connect Stripe Identity in Cloudflare"));
      if (!g.emailReady) el(box, "p", "Email isn't set up yet, so you'll text or copy each private link yourself.", "note");
      if (!$("ctBody").value) $("ctBody").value = g.body;
    });
  }
  function load() {
    return apiFetch(API).then(function (list) {
      $("ctList").textContent = ""; $("ctEmpty").style.display = list.length ? "none" : ""; list.forEach(card);
    });
  }
  function start() {
    $("tabContractors").style.display = "";
    $("ctFile").addEventListener("change", function () { if (this.files[0]) this.files[0].text().then(function (t) { $("ctBody").value = t; say("File loaded. Check it, then save."); }); });
    $("ctPublish").addEventListener("click", function () {
      say(""); var b = this; b.disabled = true;
      post("/agreement", { body: $("ctBody").value }).then(function (r) { say("Saved as version " + r.version + "."); return setup().then(load); })
        .catch(function (e) { say(e.message); }).then(function () { b.disabled = false; });
    });
    [["ctPrevP", "person"], ["ctPrevC", "company"]].forEach(function (x) {
      $(x[0]).addEventListener("click", function () {
        say(""); post("/agreement/preview", { body: $("ctBody").value, type: x[1] }).then(function (r) {
          current = null; $("ctView").style.display = ""; $("ctSign").style.display = "none"; LHAgreement.draw($("ctDoc"), r.text, "Sample for " + r.name); $("ctView").scrollIntoView();
        }).catch(function (e) { say(e.message); });
      });
    });
    $("ctSign").addEventListener("submit", function (e) {
      e.preventDefault(); say("");
      post("/" + current.id + "/countersign", { name: $("ctName").value, title: $("ctTitle").value, agree: $("ctAgree").checked })
        .then(function (s) { view(current, s);
          var l = s.login || {}; if (l.inviteToken) loginLink(current, l);
          say("Signed by both sides. " + (l.inviteToken ? "Their login is ready." : l.error || "")); if (window.loadCleaners) window.loadCleaners(); return load(); }).catch(function (x) { say(x.message); });
    });
    $("ctPrint").addEventListener("click", function () { document.body.classList.add("print-doc"); window.print(); document.body.classList.remove("print-doc"); });
    setup().catch(function (e) { say(e.message); }); load().catch(function (e) { say(e.message); });
  }
  return { start: start };
})();
