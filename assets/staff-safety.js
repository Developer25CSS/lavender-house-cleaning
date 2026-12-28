/* Staff dashboard: ID checks and approval for the owner, visits and check-in for cleaners. */
var LHSafety = (function () {
  "use strict";
  var LABEL = { none: "Not checked", started: "Started", processing: "Checking", retry: "Try again", asked: "Wants a personal check", review: "Compare the name", verified: "ID verified", in_person: "ID checked in person" };
  function e(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function time(t) { return t ? new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : ""; }
  function post(path, body) { return apiFetch(path, { method: "POST", body: JSON.stringify(body || {}) }); }
  function btn(act, id, text, main) { return '<button type="button" class="btn ' + (main ? "btn-primary" : "btn-ghost") + ' sf-b" data-sf="' + act + '" data-id="' + e(id) + '">' + text + "</button>"; }

  // Owner: the Safety column
  function cell(b) {
    var s = b.safety || { idStatus: "none" }, ok = s.idStatus === "verified" || s.idStatus === "in_person", open = b.status === "PENDING" || b.status === "CONFIRMED";
    var out = '<div class="sf-cell"><strong class="' + (ok ? "sf-ok" : "sf-wait") + '">' + e(LABEL[s.idStatus] || s.idStatus) + "</strong>";
    if (s.idName) out += "<br>Name on ID: " + e(s.idName);
    if (s.idCheckedAt) out += "<br>" + time(s.idCheckedAt);
    if (s.crewCode) out += "<br>Cleaner says " + e(s.crewCode) + ", client answers " + e(s.clientCode);
    if (s.checkInAt) out += "<br>In: " + time(s.checkInAt);
    if (s.checkOutAt) out += "<br>Out: " + time(s.checkOutAt);
    out += LHPhotos.line(b);
    if (open) {
      if (ok && b.status === "PENDING") out += btn("approve", b.id, "Approve Visit", true);
      if (s.idStatus === "review") out += btn("accept", b.id, "Same Person", true);
      if (!ok) out += btn("checked", b.id, "I Checked the ID") + btn("link", b.id, "Send ID Link");
      if (s.locked && !s.checkInAt) out += btn("unlock", b.id, "Reset Door Code Tries");
    }
    return out + "</div>";
  }
  function crewCell(c) {
    if (c.role !== "STAFF") return "";
    return c.checkedAt ? '<br><strong class="sf-ok">Cleared ' + e(new Date(c.checkedAt).toLocaleDateString()) + "</strong>" : '<br><strong class="sf-wait">Not cleared for visits</strong><br>' + (c.contractor ? btn("crew-ok", c.id, "Record Background Check").replace("data-sf", 'data-ct="1" data-sf') : btn("crew-ok", c.id, "Record ID and Background Check"));
  }
  function alerts(list) {
    var box = document.getElementById("sfAlerts"), html = list.filter(function (b) { return b.safety && (b.safety.helpAt || (b.safety.lateAlertAt && !b.safety.checkOutAt) || (b.safety.locked && !b.safety.checkInAt)); }).map(function (b) {
      var s = b.safety, who = b.assignedCleaner ? b.assignedCleaner.name : "Your cleaner";
      return '<div class="sf-alert"><strong>' + (s.helpAt ? e(who) + " asked for help at " + time(s.helpAt) : s.locked && !s.checkInAt ? "Too many wrong door codes: " + e(who) : e(who) + " has not checked out") + "</strong><br>Client: " + e(b.name) + ", " + e(b.phone) + ", " + e(b.area) + "." + (s.helpAt ? " Call your cleaner now. If you can\u2019t reach them, call 911. " + btn("help-done", b.id, "Everyone Is Safe") : "") + "</div>";
    }).join("");
    if (box.dataset.last !== html) { box.innerHTML = html; box.dataset.last = html; }
  }

  // Cleaner: one card per visit
  function jobs(list) {
    document.getElementById("bookingsTable").style.display = "none";
    var box = document.getElementById("crewJobs"), open = list.filter(function (b) { return b.status === "CONFIRMED"; });
    if (!open.length) { box.innerHTML = '<p>No approved visits yet. They show up here when the office gives you one.</p>'; return; }
    box.innerHTML = open.map(function (b) {
      var s = b.safety || {}, id = e(b.id);
      return '<article class="sf-job"><h2>' + e(b.name) + "</h2><p>" + e(b.service) + ", " + e(b.homeSize) + ", " + e(b.area) + (b.addons ? "<br>Extras: " + e(b.addons) : "") + '</p><p><strong class="sf-ok">Client ID checked</strong></p>' +
        (b.notes ? '<details><summary>Address and job notes</summary><p style="white-space:pre-line;overflow-wrap:anywhere;">' + e(b.notes) + "</p></details>" : "") +
        (s.checkOutAt ? "<p><strong>Checked out " + time(s.checkOutAt) + ".</strong></p>" : s.checkInAt ? "<p>Checked in " + time(s.checkInAt) + '.</p><div class="vp" data-vp-job="' + id + '"></div>' :
          '<ol class="sf-door"><li>At the door, say your code: <b>' + e(s.crewCode) + '</b></li><li>Ask the client for theirs and enter it here before you go in.</li></ol><div class="field"><label for="cc-' + id + '">Client\u2019s code</label><input id="cc-' + id + '" inputmode="numeric" autocomplete="off" maxlength="4"></div>' + btn("in", b.id, "Check In", true)) +
        '<p class="sf-msg" role="status" id="sm-' + id + '"></p><div class="sf-help"><a class="btn sf-911" href="tel:911">Call 911</a>' + btn("help", b.id, "Alert the Office") + '<a class="btn btn-ghost" href="tel:14425880028">Call the Office</a><p>In danger? Leave first and call 911. An alert is not a 911 call.</p></div></article>';
    }).join("");
    box.querySelectorAll("[data-vp-job]").forEach(function (v) { LHPhotos.mount(v, v.dataset.vpJob); });
  }

  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-sf]"); if (!b) return;
    var act = b.dataset.sf, id = b.dataset.id, own = "/api/staff/safety/" + encodeURIComponent(id) + "/", crew = "/api/crew/" + encodeURIComponent(id) + "/", msg = document.getElementById("sm-" + id), p;
    function tell(t) { if (msg) msg.textContent = t; else alert(t); }
    if (act === "approve") p = apiFetch("/api/bookings/" + encodeURIComponent(id), { method: "PATCH", body: JSON.stringify({ status: "CONFIRMED" }) });
    else if (act === "checked") {
      if (!confirm("Did you look at this client\u2019s government photo ID, in person or on a video call, and does the photo match them?")) return;
      var n = prompt("Type the first and last name exactly as on the ID. Never write down the ID number."); if (!n) return;
      p = post(own + "checked", { idName: n, seen: true });
    } else if (act === "accept") { if (!confirm("Are you sure this is the same person who booked?")) return; p = post(own + "accept"); }
    else if (act === "crew-ok") {
      if (b.dataset.ct !== "1" && !confirm("Did you see this cleaner\u2019s government photo ID, and does it match them?")) return;
      if (!confirm("Did you receive and review their background check?")) return;
      p = post("/api/staff/safety/crew/" + encodeURIComponent(id), { idSeen: true, background: true }).then(loadCleaners);
    } else if (act === "link") p = post(own + "link").then(function (r) { if (r.emailed) alert("The private ID link was emailed to the client."); else prompt("The email could not be sent. Copy this private link and text it to the client:", r.link); });
    else if (act === "unlock" || act === "help-done") p = post(own + act);
    else if (act === "in") p = post(crew + "check-in", { code: document.getElementById("cc-" + id).value });
    else if (act === "out") p = post(crew + "check-out");
    else if (act === "help") p = post(crew + "help").then(function () { tell("The office was alerted. If you are in danger, leave and call 911 now."); return "stay"; });
    b.disabled = true;
    p.then(function (r) { if (r !== "stay") return loadBookings(); }).catch(function (er) { tell(er.message === "Request failed" || /fetch|load/i.test(er.message) ? "No connection. Call the office, or 911 if you are in danger." : er.message); }).then(function () { b.disabled = false; });
  });
  // Online ID check: connection and the owner's own test
  var WHY = { key: "Stripe did not accept the key. Copy it again, or make a new one, and save it in Cloudflare.", permission: "The key is missing a permission. In Stripe, set Identity Verification Results to Write.", identity_off: "The key works, but Stripe Identity is not turned on yet. Finish the application in Stripe.", test_key: "This is a test key. Make a live key, which starts with rk_live_.", off: "No key is saved yet. Clients can ask for an in-person or video check.", network: "Stripe could not be reached. Try again in a few minutes.", refused: "Stripe refused the request. Check for a message in your Stripe dashboard." };
  function idCheck() {
    var state = document.getElementById("idState"), b = document.getElementById("idTest"), msg = document.getElementById("idMsg"), sid;
    apiFetch("/api/staff/safety").then(function (r) {
      state.textContent = r.state === "on" ? "Connected. Stripe accepts your key." + (r.fullAccess ? " This key has full access to your Stripe account. Please replace it with one that can only do ID checks." : "") : WHY[r.reason || r.state] || WHY.refused;
      document.getElementById("phState").textContent = { on: "Internet and app numbers, like Google Voice and TextNow, are blocked too.", off: "Internet and app numbers, like Google Voice and TextNow, are not blocked yet. Save your two Twilio keys in Cloudflare to turn this on.", problem: "Twilio did not accept your keys, so internet and app numbers are not blocked right now. Check both keys in Cloudflare." }[r.phoneLookup] || "";
      b.disabled = r.state === "off";
    }).catch(function () { state.textContent = "The connection could not be checked. Reload the page."; });
    b.onclick = function () {
      b.disabled = true; msg.textContent = "Opening Stripe\u2026";
      apiFetch("/api/staff/safety/test", { method: "POST" }).then(function (r) { try { sessionStorage.setItem("lh_idtest", r.id); } catch (e) {} location.href = r.url; })
        .catch(function (e) { b.disabled = false; msg.textContent = WHY[e.message] || WHY.refused; });
    };
    try { sid = sessionStorage.getItem("lh_idtest"); } catch (e) {}
    if (!sid) return;
    document.getElementById("tabEmails").click(); msg.textContent = "Getting your test result\u2026";
    var tries = 0;
    (function look() {
      apiFetch("/api/staff/safety/test/" + sid).then(function (r) {
        if (r.state === "processing" && tries++ < 10) return setTimeout(look, 4000);
        msg.textContent = { verified: "It works. Stripe confirmed: " + r.name + ".", retry: "The check works, but Stripe could not confirm the ID this time. Try again in good light.", unfinished: "The check was not finished. You can start it again.", processing: "Stripe is still checking. Reload this page in a few minutes." }[r.state];
        if (r.state !== "processing") try { sessionStorage.removeItem("lh_idtest"); } catch (e) {}
      }).catch(function () { msg.textContent = "The test result could not load. Start a new test."; try { sessionStorage.removeItem("lh_idtest"); } catch (e) {} });
    })();
  }
  return { idCheck: idCheck, cell: cell, crewCell: crewCell, alerts: alerts, jobs: jobs };
})();
