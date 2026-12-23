/* ============================================================
   Subcontract With Us — OWNER SETTINGS at the top.
   ============================================================ */
var LH_PARTNERS = {
  partnerEmail: "info@lavenderhousecleaning.company",
  yourShare: 0.50,                     /* what the subcontractor keeps */
  examples: [                          /* job, what the client pays */
    ["Standard home clean (3 bed)", 285],
    ["Vacation rental turnover", 180],
    ["Deep clean (3 bed)", 420],
    ["Office cleaning, 3x a week (monthly)", 1800],
    ["Small government office contract (monthly)", 3500],
    ["Government building contract (monthly)", 18000],
    ["Military base or multi-building contract (monthly)", 60000]
  ],
  /* Launch promo shown above the plans. Set to "" to hide it. */
  foundingOffer: "",
  plans: [
    { name: "Priority Partner", price: 99, tag: "Most popular", featured: true,
      blurb: "For businesses that want a steady flow of work every week.",
      perks: ["Home, rental and office jobs", "Accept only what you want", "First pick of new jobs in your town", "Recurring weekly and biweekly routes", "Featured Partner badge"] },
    { name: "Government-Ready Partner", price: 199, tag: "Contracts",
      blurb: "For crews ready to take on commercial and government contracts.",
      perks: ["Everything in Priority", "First call on government and commercial contracts", "Help registering on SAM.gov and preparing compliance documents", "Named as a team member on our contract bids"] }
  ]
};

(function () {
  "use strict";
  var P = LH_PARTNERS;
  function $(id) { return document.getElementById(id); }
  function money(n) { return "$" + (Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }

  // split table
  $("splitRows").innerHTML = P.examples.map(function (e) {
    var you = e[1] * P.yourShare;
    return "<tr><td>" + e[0] + "</td><td>" + money(e[1]) + "</td><td class=\"you\">" + money(you) + "</td><td>" + money(e[1] - you) + "</td></tr>";
  }).join("");

  // plans
  $("planGrid").innerHTML = P.plans.map(function (p) {
    return '<div class="sc-plan' + (p.featured ? " featured" : "") + '"><span class="sc-tag">' + p.tag + '</span><h3>' + p.name + '</h3>' +
      '<div class="sc-price">' + money(p.price) + "<small>/month</small>" + '</div>' +
      '<div class="sc-cut">+ 50% of each job we send you</div><p>' + p.blurb + '</p><ul class="check-list">' +
      p.perks.map(function (k) { return "<li>" + k + "</li>"; }).join("") + '</ul>' +
      '<a class="btn ' + (p.featured ? "btn-primary" : "btn-ghost") + '" href="#apply" data-plan="' + p.name + '">Choose ' + p.name.replace(" Partner", "") + '</a></div>';
  }).join("");
  $("sPlan").innerHTML = '<option value="">Not sure yet</option>' + P.plans.map(function (p) {
    return "<option>" + p.name + " (" + money(p.price) + "/mo)</option>";
  }).join("");

  // founding offer (removed from page)

  // earnings calculator
  $("cPlan").innerHTML = P.plans.map(function (p, i) { return '<option value="' + i + '"' + (p.featured ? " selected" : "") + ">" + p.name + " (" + money(p.price) + "/mo)</option>"; }).join("");
  function calc() {
    var jobs = +$("cJobs").value, avg = +$("cAvg").value, fee = P.plans[+$("cPlan").value].price;
    var con = +$("cCon").value, cval = +$("cCval").value;
    $("cJobsV").textContent = jobs; $("cAvgV").textContent = money(avg);
    $("cConV").textContent = con; $("cCvalV").textContent = money(cval);
    $("cCvalRow").style.opacity = con ? 1 : .45;
    var month = Math.max(0, (jobs * avg * 52 / 12 + con * cval) * P.yourShare - fee);
    $("cMonth").textContent = money(Math.round(month)); $("cYear").textContent = money(Math.round(month * 12));
  }
  ["cJobs", "cAvg", "cCon", "cCval", "cPlan"].forEach(function (id) { $(id).addEventListener("input", calc); $(id).addEventListener("change", calc); });
  calc();

  // buttons that preselect type / plan
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-type],[data-plan]"); if (!a) return;
    if (a.dataset.type) $("sType").value = a.dataset.type;
    if (a.dataset.plan) {
      $("sType").value = $("sType").value || "Cleaning business owner";
      [].forEach.call($("sPlan").options, function (o) { if (o.text.indexOf(a.dataset.plan) === 0) $("sPlan").value = o.value; });
    }
  });

  // submit -> online test when it is switched on, otherwise a pre-filled email (text fallback)
  var f = $("subForm"), online = false;
  if (window.apiFetch) apiFetch("/api/contractor/status").then(function (r) {
    if (!r.enabled) return;
    online = true;
    f.querySelector("button[type=submit]").textContent = "Continue to the Test";
    $("sNext").textContent = "Next is a 30-question cleaning test, about 10 minutes. Then a short interview.";
  }).catch(function () {});
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var err = !$("sType").value ? "Choose what you're applying as." : !$("sName").value.trim() ? "Please add your name." :
      !LH_phoneOk($("sPhone").value) ? "Please add a working phone number with its area code." : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($("sEmail").value.trim()) ? "Please add a valid email." :
      !$("sTown").value || !$("sCrew").value || !$("sYears").value || !$("sIns").value ? "Please answer the town, crew size, years and insurance questions." :
      !$("sAgree").checked ? "Please check the box confirming this is 1099 contract work." : "";
    $("sErr").textContent = err; if (err || busy) return;
    busy = true;
    LH_checkContact($("sPhone").value, $("sEmail").value.trim()).then(function (bad) { busy = false; $("sErr").textContent = bad; if (!bad) send(); });
  });
  var busy = false;
  function send() {
    var svc = [].map.call(f.querySelectorAll('input[name=svc]:checked'), function (c) { return c.value; }).join(", ") || "Not specified";
    // When the online test is switched on, continue there. Until then, send by email.
    if (online) {
      var info = { kind: $("sType").value, name: $("sName").value.trim(), business: $("sBiz").value.trim(), phone: $("sPhone").value.trim(), email: $("sEmail").value.trim(),
        details: { town: $("sTown").value, crew: $("sCrew").value, years: $("sYears").value, insurance: $("sIns").value, services: svc === "Not specified" ? "" : svc, plan: $("sPlan").value, message: $("sMsg").value.trim().slice(0, 1500) } };
      try { sessionStorage.setItem("lhc_partner_v1", JSON.stringify({ info: info })); window.location.href = "contractor-test.html"; return; } catch (x) { /* no storage: use email */ }
    }
    var body = [
      "Applying as: " + $("sType").value, "Name: " + $("sName").value.trim(), "Business: " + ($("sBiz").value.trim() || "—"),
      "Phone: " + $("sPhone").value.trim(), "Email: " + $("sEmail").value.trim(), "Town: " + $("sTown").value,
      "Crew size: " + $("sCrew").value, "Years cleaning: " + $("sYears").value, "Insurance: " + $("sIns").value,
      "Work they can take: " + svc, "Plan: " + ($("sPlan").value || "Not sure yet"), "", "Notes: " + ($("sMsg").value.trim() || "—"),
      "", "Agreed: independent 1099 contract work."
    ].join("\n");
    var subject = "Partner application: " + $("sType").value + " - " + $("sName").value.trim();
    var mail = "mailto:" + P.partnerEmail + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    var box = document.createElement("div"); box.className = "form-card"; box.style.textAlign = "center"; box.tabIndex = -1;
    box.innerHTML = '<div style="font-size:2.4rem;line-height:1;">&#10024;</div><h3 style="margin:12px 0 8px;">Almost done, ' +
      $("sName").value.trim().split(/\s+/)[0].replace(/[<>&"]/g, "") + '!</h3><p>Your email app should be open with your application filled in &mdash; just hit send. If it didn\'t open, use a button below.</p>' +
      '<div class="btn-row" style="justify-content:center;margin-top:16px;"><a class="btn btn-primary" href="' + mail + '">Open Email Again</a>' +
      '<a class="btn btn-ghost" href="sms:14425880028?&body=' + encodeURIComponent("Hi! Partner application\n" + body) + '">Text It Instead</a></div>';
    f.parentNode.replaceChild(box, f); box.focus();
    window.location.href = mail;
  }
})();
