/* "Ask a Question" (faq.html) and client reviews (reviews.html). */
(function () {
  "use strict";
  var HELP = " Call or text 442.588.0028 and we'll help.";
  function $(i) { return document.getElementById(i); }
  function v(i) { return $(i).value.trim(); }
  function mail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }
  function wire(form, errId, path, read, thanks) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var err = $(errId), d = read(), b = form.querySelector('button[type="submit"]'), label = b.textContent;
      function bad(m) { err.textContent = m; err.focus(); }
      err.textContent = ""; if (typeof d === "string") return bad(d);
      b.disabled = true; b.textContent = "Sending\u2026";
      apiFetch(path, { method: "POST", body: JSON.stringify(d) }).then(function () {
        var h = document.createElement("h3"), p = document.createElement("p"); h.textContent = "Thank you!"; p.textContent = thanks;
        form.textContent = ""; form.appendChild(h); form.appendChild(p); form.tabIndex = -1; form.focus();
      }).catch(function (e) { b.disabled = false; b.textContent = label; bad(/fetch|load|network|server error|request failed/i.test(e.message) ? "We couldn't send that just now." + HELP : e.message); });
    });
  }
  if ($("askForm")) wire($("askForm"), "akErr", "/api/questions", function () {
    if (!v("akName")) return "Please enter your name.";
    if (!mail(v("akEmail"))) return "Please enter a valid email.";
    if (v("akPhone") && !LH_phoneOk(v("akPhone"))) return "Please check your phone number, or leave it blank.";
    if (v("akZip") && !/^\d{5}$/.test(v("akZip"))) return "Please enter a 5-digit ZIP code, or leave it blank.";
    if (!v("akMsg")) return "Please type your question.";
    return { name: v("akName"), email: v("akEmail"), phone: v("akPhone"), zip: v("akZip"), message: v("akMsg"), website: v("akWeb") };
  }, "We received your question. A person will reply by email soon.");
  if (!$("rvForm")) return;
  wire($("rvForm"), "rvErr", "/api/client-reviews", function () {
    var r = document.querySelector('input[name="rating"]:checked');
    if (!r) return "Please choose your stars.";
    if (v("rvBody").length < 10) return "Please tell us a little more about your cleaning.";
    if (!v("rvName")) return "Please enter the name to show.";
    if (!mail(v("rvEmail"))) return "Please enter a valid email.";
    if (!$("rvOk").checked) return "Please tick the box so we may publish your review.";
    return { rating: +r.value, body: v("rvBody"), name: v("rvName"), town: v("rvTown"), email: v("rvEmail"), agree: true, website: v("rvWeb") };
  }, "We received your review. We'll publish it after we confirm you're a client.");
  function card(r) {
    var a = document.createElement("article"), s = document.createElement("p"), q = document.createElement("p"), w = document.createElement("p");
    s.className = "rv-score"; s.textContent = r.rating + " of 5 stars"; q.className = "rv-body"; q.textContent = r.body;
    w.className = "rv-who"; w.textContent = r.name + (r.town ? ", " + r.town : "") + " \u00b7 " + new Date(r.createdAt).toLocaleDateString([], { month: "long", year: "numeric" });
    a.appendChild(s); a.appendChild(q); a.appendChild(w); return a;
  }
  function note(t) { var p = document.createElement("p"); p.textContent = t; $("rvList").textContent = ""; $("rvList").appendChild(p); }
  apiFetch("/api/client-reviews").then(function (l) {
    if (!l.length) return note("This page is new. Had a cleaning with us? Your review can be the first one here.");
    $("rvList").textContent = ""; l.forEach(function (r) { $("rvList").appendChild(card(r)); });
  }).catch(function () { note("Reviews couldn't load just now. Please reload the page."); });
})();
