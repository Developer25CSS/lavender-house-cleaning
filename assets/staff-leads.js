/* Staff dashboard: leads with replies to approve, client reviews, and applicants' match details (owner only). */
var LHLeads = (function () {
  "use strict";
  var ID = { verified: "ID verified", in_person: "ID checked in person", review: "ID name to compare", asked: "Wants a personal ID check", retry: "ID needs another try", processing: "ID being checked", started: "ID check started" };
  function $(i) { return document.getElementById(i); }
  function e(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function when(t) { return new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function post(p, b) { return apiFetch(p, { method: "POST", body: JSON.stringify(b || {}) }); }

  function lead(l) {
    var k = e(l.kind + "-" + l.id), q = l.kind === "question";
    return '<article class="sf-job"><h3>' + e(l.name) + '</h3><p>' + when(l.createdAt) + " \u00b7 " + (q ? "Question" : "Booking request") + (l.repliedAt ? ' \u00b7 <strong class="sf-ok">Replied ' + when(l.repliedAt) + "</strong>" : "") + "</p>" +
      '<p><a href="mailto:' + e(l.email) + '">' + e(l.email) + "</a>" + (l.phone ? '<br><a href="tel:' + e(l.phone.replace(/[^\d+]/g, "")) + '">' + e(l.phone) + "</a>" : "") + "</p>" +
      (q ? '<p style="white-space:pre-line;overflow-wrap:anywhere;">' + e(l.message) + (l.zip ? "\nZIP " + e(l.zip) : "") + "</p>" : "<p>" + e([l.service, l.homeSize, l.area].join(", ")) + "<br><strong>" + (ID[l.idStatus] || "ID not checked yet") + "</strong></p>") +
      "<details" + (l.repliedAt ? "" : " open") + "><summary>" + (l.repliedAt ? "Send another reply" : "Reply ready to send") + '</summary><div class="field"><label for="s-' + k + '">Subject</label><input id="s-' + k + '" maxlength="150" value="' + e(l.draft.subject) + '"></div><div class="field"><label for="b-' + k + '">Message</label><textarea id="b-' + k + '" rows="12" maxlength="5000">' + e(l.draft.body) + "</textarea></div>" +
      '<button type="button" class="btn btn-primary" data-ld="send" data-kind="' + l.kind + '" data-id="' + e(l.id) + '">Approve and Send</button> ' + (q ? '<button type="button" class="btn btn-ghost" data-ld="close" data-kind="question" data-id="' + e(l.id) + '">Close Without Replying</button>' : "") + '</details><p class="sf-msg" role="status" id="m-' + k + '"></p></article>';
  }
  function loadLeads() {
    return apiFetch("/api/staff/leads").then(function (list) {
      var n = list.filter(function (l) { return !l.repliedAt; }).length;
      $("tabLeads").textContent = "Leads" + (n ? " (" + n + ")" : "");
      $("ldList").innerHTML = list.length ? list.map(lead).join("") : "<p>No new requests or questions yet.</p>";
    }).catch(function () { $("ldList").innerHTML = "<p>Leads could not load. Check your connection and reload the page.</p>"; });
  }

  function review(r, reasons) {
    var id = e(r.id), st = r.status === "published" ? '<strong class="sf-ok">Published</strong>' : r.status === "left_out" ? "<strong>Left out: " + e(reasons[r.reason]) + "</strong>" : '<strong class="sf-wait">Waiting for you</strong>';
    return '<article class="sf-job"><h3>' + e(r.name) + (r.town ? ", " + e(r.town) : "") + "</h3><p>" + r.rating + " of 5 stars \u00b7 " + when(r.createdAt) + "<br>" + st + '</p><p style="white-space:pre-line;overflow-wrap:anywhere;">' + e(r.body) + "</p><p>" + e(r.email) + "<br>" + (r.visits ? "Matches a finished cleaning." : "No finished cleaning under this email. Check that they are a client.") + "</p>" +
      (r.status !== "published" ? '<button type="button" class="btn btn-primary" data-ld="publish" data-id="' + id + '">Publish</button>' : "") +
      (r.status !== "left_out" ? '<details><summary>Leave it out</summary><div class="field"><label for="w-' + id + '">Reason</label><select id="w-' + id + '"><option value="">Choose a reason</option>' + Object.keys(reasons).map(function (k) { return '<option value="' + k + '">' + e(reasons[k]) + "</option>"; }).join("") + '</select></div><button type="button" class="btn btn-ghost" data-ld="leave-out" data-id="' + id + '">Leave Out</button></details>' : "") + '<p class="sf-msg" role="status" id="m-' + id + '"></p></article>';
  }
  function loadReviews() {
    return apiFetch("/api/staff/client-reviews").then(function (d) {
      var n = d.reviews.filter(function (r) { return r.status === "pending"; }).length;
      $("tabReviews").textContent = "Reviews" + (n ? " (" + n + ")" : "");
      $("rvList").innerHTML = d.reviews.length ? d.reviews.map(function (r) { return review(r, d.reasons); }).join("") : "<p>No reviews yet.</p>";
    }).catch(function () { $("rvList").innerHTML = "<p>Reviews could not load. Check your connection and reload the page.</p>"; });
  }

  // Applicants tab: what they told us. The score is a guide only.
  function match(p) {
    if (!p) return "";
    var w = [["Areas", p.areas.join(", ")], ["Days", p.days.join(", ")], ["Times", p.times.join(", ")], ["Hours", p.schedule], ["Start", p.start], ["Gets to jobs", p.transport], ["Pets", p.pets], ["Experience", p.experience || "Not given"], ["Text messages", p.textOk ? "OK to text" : "Call or email only"], ["Score", "quiz " + p.parts.quiz + "/70, days " + p.parts.days + "/10, start " + p.parts.start + "/10, transport " + p.parts.transport + "/10"]];
    return "<br><strong>Match " + p.score + '/100</strong><br><span class="note">A guide only. You decide.</span><details style="min-width:230px;"><summary style="cursor:pointer;padding:8px 0;">See answers</summary>' + w.map(function (x) { return "<strong>" + x[0] + ":</strong> " + e(x[1]); }).join("<br>") + "</details>";
  }

  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-ld]"); if (!b) return;
    var a = b.dataset.ld, id = b.dataset.id, kind = b.dataset.kind, k = kind ? kind + "-" + id : id, p, again = kind ? loadLeads : loadReviews;
    if (a === "send") p = post("/api/staff/leads/" + kind + "/" + encodeURIComponent(id) + "/send", { subject: $("s-" + k).value, body: $("b-" + k).value });
    else if (a === "close") { if (!confirm("Close this question without a reply?")) return; p = post("/api/staff/leads/question/" + encodeURIComponent(id) + "/close"); }
    else p = post("/api/staff/client-reviews/" + encodeURIComponent(id) + "/" + a, a === "leave-out" ? { reason: $("w-" + id).value } : {});
    b.disabled = true;
    p.then(again).catch(function (er) { $("m-" + k).textContent = er.message; b.disabled = false; });
  });
  function start() { $("tabLeads").style.display = $("tabReviews").style.display = ""; loadLeads(); loadReviews(); }
  return { start: start, match: match };
})();
