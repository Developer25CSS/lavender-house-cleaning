/* ============================================================
   Lavender House Cleaning — Commercial & Government
   OWNER SETTINGS: edit the numbers below, save, and push.
   Prices here must match the table on commercial/index.html.
   ============================================================ */
var COMM = {
  email: "commercial@lavenderhousecleaning.company",
  phone: "14425880028",
  phoneDisplay: "442.588.0028",

  /* Per-visit rate per square foot, and the per-visit minimum.
     Larger buildings get a volume rate (see volume below). */
  services: {
    nightly:   { name: "Recurring janitorial, 5x per week",       rate: 0.05, min: 85,  visitsPerMonth: 21.7 },
    multi:     { name: "Recurring janitorial, 2–3x per week",     rate: 0.09, min: 135, visitsPerMonth: 10.8 },
    weekly:    { name: "Recurring janitorial, weekly",            rate: 0.14, min: 225, visitsPerMonth: 4.33 },
    biweekly:  { name: "Recurring janitorial, every 2 weeks",     rate: 0.15, min: 250, visitsPerMonth: 2.17 },
    onetime:   { name: "One-time standard clean",                 rate: 0.20, min: 325, visitsPerMonth: 0 },
    deep:      { name: "One-time deep clean",                     rate: 0.25, min: 450, visitsPerMonth: 0 },
    turnover:  { name: "Vacant suite / unit turnover",            rate: 0.22, min: 395, visitsPerMonth: 0 },
    construct: { name: "Post-construction final clean",           rate: 0.35, min: 650, visitsPerMonth: 0 },
    common:    { name: "Common areas (lobbies, halls, stairwells)", rate: 0.12, min: 175, visitsPerMonth: 4.33 }
  },
  /* Volume pricing: rate multiplier above these sizes */
  volume: [ { over: 10000, mult: 0.90 }, { over: 25000, mult: null } ], // null = custom bid
  /* Restrooms beyond the first two, per visit */
  extraRestroom: { recurring: 15, onetime: 35 }
};

(function () {
  function $(id) { return document.getElementById(id); }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }

  /* menu */
  var mb = document.querySelector(".menu-btn"), ul = document.querySelector(".nav ul");
  if (mb && ul) mb.addEventListener("click", function () {
    var open = ul.classList.toggle("open"); mb.setAttribute("aria-expanded", open ? "true" : "false");
  });

  /* year */
  [].forEach.call(document.querySelectorAll("[data-year]"), function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- estimator ---------- */
  var est = $("estForm");
  function calc() {
    var sq = Math.max(0, +($("eSqft").value || 0)), key = $("eSvc").value, rr = Math.max(0, +($("eRest").value || 0));
    var svc = COMM.services[key], out = $("estOut"), list = $("estList"), sub = $("estSub"), k = $("estK");
    list.innerHTML = "";
    if (!sq || !svc) { out.textContent = "—"; sub.textContent = "Enter your square footage to see a starting price."; return; }
    var mult = 1, custom = false;
    COMM.volume.forEach(function (v) { if (sq > v.over) { if (v.mult === null) custom = true; else mult = v.mult; } });
    if (custom) { k.textContent = "Large facility"; out.textContent = "Custom bid"; sub.textContent = "Over 25,000 sq ft: we bid after an on-site walkthrough."; return; }
    var recurring = svc.visitsPerMonth > 0;
    var perVisit = Math.max(svc.min, sq * svc.rate * mult);
    var extra = Math.max(0, rr - 2) * (recurring ? COMM.extraRestroom.recurring : COMM.extraRestroom.onetime);
    perVisit += extra;
    var lines = [[svc.name, ""], ["Rate", "$" + (svc.rate * mult).toFixed(3).replace(/0$/, "") + " / sq ft" + (mult < 1 ? " (volume)" : "")]];
    if (sq * svc.rate * mult < svc.min) lines.push(["Minimum per visit applies", money(svc.min)]);
    if (extra) lines.push(["Extra restrooms (" + (rr - 2) + ")", "+" + money(extra) + "/visit"]);
    if (recurring) {
      k.textContent = "Estimated monthly contract";
      out.textContent = money(perVisit * svc.visitsPerMonth);
      lines.push(["Per visit", money(perVisit)], ["Visits per month (avg)", String(svc.visitsPerMonth)]);
      sub.textContent = "Starting price. Final bid follows an on-site walkthrough.";
    } else {
      k.textContent = "Estimated one-time price";
      out.textContent = money(perVisit);
      sub.textContent = "Starting price. Final bid follows an on-site walkthrough.";
    }
    list.innerHTML = lines.map(function (l) { return "<li><span>" + l[0] + "</span><b>" + l[1] + "</b></li>"; }).join("");
  }
  if (est) { est.addEventListener("input", calc); est.addEventListener("change", calc); calc(); }

  /* ---------- quote / inquiry forms -> pre-filled email or text ---------- */
  var bg = document.createElement("div"); bg.className = "sheet-bg"; bg.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"></div>';
  document.body.appendChild(bg);
  bg.addEventListener("click", function (e) { if (e.target === bg) bg.classList.remove("on"); });
  [].forEach.call(document.querySelectorAll("form[data-inquiry]"), function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      var subject = f.getAttribute("data-inquiry");
      var lines = [];
      [].forEach.call(f.querySelectorAll("input, select, textarea"), function (el) {
        if (!el.name || !el.value) return;
        var lab = f.querySelector('label[for="' + el.id + '"]');
        lines.push((lab ? lab.textContent : el.name) + ": " + el.value);
      });
      var body = lines.join("\n");
      var mail = "mailto:" + COMM.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      var sms = "sms:" + COMM.phone + "?&body=" + encodeURIComponent(subject + "\n" + body);
      bg.querySelector(".sheet").innerHTML = "<h3>Almost done</h3><p>Send your request by email or text. We reply within one business day.</p>" +
        '<a class="btn btn-primary" href="' + mail + '">Email My Request</a>' +
        '<a class="btn btn-outline" href="' + sms + '">Text It Instead</a>' +
        '<button class="btn btn-outline" type="button" data-close>Back</button>';
      bg.querySelector("[data-close]").addEventListener("click", function () { bg.classList.remove("on"); });
      bg.classList.add("on");
    });
  });
})();
