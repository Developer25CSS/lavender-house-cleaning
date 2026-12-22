/* Partner (1099) test. The form on subcontract.html hands over the application details. */
(function () {
  "use strict";
  var STORE = "lhc_partner_v1", CONTACT = " Call or text 442.588.0028 and we'll help.";
  function $(id) { return document.getElementById(id); }
  function load() { try { return JSON.parse(sessionStorage.getItem(STORE) || "null"); } catch (e) { return null; } }
  function save() { try { sessionStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) {} }
  function err(msg) { var b = $("quizError"); b.textContent = msg; b.classList.toggle("on", !!msg); if (msg) b.focus(); }
  var saved = load(), questions = [], busy = false;
  if (!saved || !saved.info) { $("noInfo").style.display = ""; return; }

  function progress() {
    $("qzProgress").textContent = saved.answers.filter(function (a) { return a !== null; }).length + " of " + questions.length + " answered";
  }
  $("quizStep").style.display = "";
  $("qzProgress").textContent = "Loading the test\u2026";
  $("submitQuizBtn").disabled = true;
  apiFetch("/api/quiz").then(function (qs) {
    if (!Array.isArray(qs) || !qs.length) throw new Error();
    questions = qs;
    if (!saved.answers || saved.answers.length !== qs.length) saved.answers = qs.map(function () { return null; });
    qs.forEach(function (q, i) {
      var fs = document.createElement("fieldset"), lg = document.createElement("legend");
      fs.className = "qz-q"; fs.id = "qq" + i; lg.textContent = (i + 1) + ". " + q.text; fs.appendChild(lg);
      q.choices.forEach(function (c, ci) {
        var l = document.createElement("label"), r = document.createElement("input"), s = document.createElement("span");
        l.className = "qz-choice"; r.type = "radio"; r.name = "q" + i; r.value = ci; r.checked = saved.answers[i] === ci; s.textContent = c;
        l.appendChild(r); l.appendChild(s); fs.appendChild(l);
      });
      $("quizForm").appendChild(fs);
    });
    $("submitQuizBtn").disabled = false; progress();
  }).catch(function () { $("qzProgress").textContent = ""; err("We couldn't load the test. Check your connection and reload the page." + CONTACT); });

  $("quizForm").addEventListener("change", function (e) {
    var i = +e.target.name.slice(1); saved.answers[i] = +e.target.value; $("qq" + i).classList.remove("qz-missing"); progress(); save();
  });

  $("submitQuizBtn").addEventListener("click", function () {
    if (busy) return; err("");
    var missing = [];
    saved.answers.forEach(function (a, i) { if (a === null) { missing.push(i + 1); $("qq" + i).classList.add("qz-missing"); } });
    if (missing.length) {
      err("Please answer " + (missing.length === 1 ? "question " : "questions ") + missing.join(", ") + ".");
      $("qq" + (missing[0] - 1)).scrollIntoView({ block: "center" }); return;
    }
    var btn = this; busy = true; btn.disabled = true; btn.textContent = "Sending\u2026";
    var body = Object.assign({}, saved.info, { answers: saved.answers });
    apiFetch("/api/contractor/apply", { method: "POST", body: JSON.stringify(body) }).then(function (r) {
      try { sessionStorage.removeItem(STORE); } catch (e) {}
      $("quizStep").style.display = "none"; $("resultStep").style.display = "";
      $("resultHeading").textContent = r.passed ? "You Passed!" : "Thank You for Applying";
      $("resultText").textContent = r.passed
        ? "Next is a short interview. We'll contact you within 2 business days. Once you're approved, we send you a private link to verify your ID, then read and sign your agreement."
        : "Your score was below 80% this time. If you'd like a person to look at your result, call or text 442.588.0028.";
      window.scrollTo(0, 0); $("resultHeading").focus();
    }).catch(function (e) {
      busy = false; btn.disabled = false; btn.textContent = "Send My Application";
      var m = e.message || "";
      err(/already exists/i.test(m) ? "We already have an application from this email address." + CONTACT :
        /too many/i.test(m) ? "Too many attempts. Please wait 15 minutes and try again. Your answers are saved." :
        "We couldn't send your application. Your answers are saved, so please try again." + CONTACT);
    });
  });
})();
