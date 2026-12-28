/* ============================================================
   CLEANING PACKAGES (packages.html)
   Starter packages, upgrade levels and referral levels are owner settings
   in assets/features-config.js (packages, packageUpgrades, referral).
   Prices are the flat rates by home size. No discounts: buying more
   earns free upgrades instead.
   ============================================================ */
(function () {
  "use strict";
  var C = window.LH_CONFIG, P = window.LH_PACKET, $ = function (i) { return document.getElementById(i); };
  if (!C || !$("pgBuild")) return;
  var PAY = "https://buy.stripe.com/7sY9AM36s1qW5754YIaZi00"; // same Stripe Payment Link as payment.html: the customer enters the amount
  var money = P.money, MAX = 26;
  var S = { size: 1, id: C.packages[1].id, items: {}, up: {} };
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pkg(id) { return C.packages.filter(function (p) { return p.id === id; })[0]; }
  function copy(o) { var n = {}; Object.keys(o || {}).forEach(function (k) { n[k] = o[k]; }); return n; }
  function count(items) { return Object.keys(items).reduce(function (t, k) { return t + items[k]; }, 0); }
  function price(items) { return Object.keys(items).reduce(function (t, k) { return t + items[k] * C.rates[k][S.size]; }, 0); }
  function credit(n) { return C.packageUpgrades.reduce(function (v, l) { return n >= l.cleanings ? l.value : v; }, 0); }
  function same(a, b) { return Object.keys(C.rates).every(function (k) { return (a[k] || 0) === (b[k] || 0); }); }
  function listOf(items) { return Object.keys(C.serviceNames).filter(function (k) { return items[k]; }).map(function (k) { return items[k] + " \u00d7 " + C.serviceNames[k]; }); }
  try {
    var old = JSON.parse(sessionStorage.getItem("lh_pkg") || "null");
    if (old && old.items && count(old.items) <= MAX) S = old; else { S.items = copy(pkg(S.id).items); var d0 = P.load(); if (d0 && d0.tier != null) S.size = d0.tier; }
  } catch (e) { S.items = copy(pkg(S.id).items); }

  function state() {
    var n = count(S.items), base = price(S.items), cr = credit(n), up = C.addons.reduce(function (t, a) { return t + (S.up[a.id] || 0) * a.price; }, 0), over = Math.max(0, up - cr), kit = S.kit === "plant" ? C.kit.price * n : 0;
    var match = C.packages.filter(function (p) { return same(p.items, S.items); })[0];
    return { n: n, base: base, credit: cr, up: up, over: over, kit: kit, total: base + over + kit, name: match ? match.name : "My Custom Package", est: S.size === 6,
      ups: C.addons.filter(function (a) { return S.up[a.id]; }).map(function (a) { return a.name + (S.up[a.id] > 1 ? " x" + S.up[a.id] : ""); }) };
  }
  function stepper(id, label, val, sub, right) {
    return '<div class="pg-row"><span class="pg-lab"><b>' + esc(label) + "</b><small>" + esc(sub) + '</small></span><span class="pg-amt">' + right + '</span><span class="pg-step"><button type="button" data-' + id + ' data-d="-1" aria-label="Remove one ' + esc(label) + '"' + (val ? "" : " disabled") + '>&minus;</button><output aria-label="' + esc(label) + ' in your package">' + val + '</output><button type="button" data-' + id + ' data-d="1" aria-label="Add one ' + esc(label) + '">+</button></span></div>';
  }
  function draw() {
    var s = state(), from = s.est ? "from " : "", act = document.activeElement, back = act && act.closest && act.closest("#pgItems,#pgUps") ? [act.closest("#pgItems") ? "#pgItems" : "#pgUps", act.dataset.item || act.dataset.up, act.dataset.d] : null;
    $("pgSize").value = S.size;
    $("pgCards").innerHTML = C.packages.map(function (p) {
      var n = count(p.items), on = same(p.items, S.items);
      return '<button type="button" class="pg-card" data-pkg="' + p.id + '" aria-pressed="' + on + '"><b>' + esc(p.name) + "</b><span>" + esc(p.note) + "</span><ul>" + listOf(p.items).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul><strong>' + from + money(price(p.items)) + "</strong><em>" + (credit(n) ? "+ " + money(credit(n)) + " in free upgrades" : "") + "</em></button>";
    }).join("");
    $("pgItems").innerHTML = Object.keys(C.serviceNames).map(function (k) { return stepper('item="' + k + '"', C.serviceNames[k], S.items[k] || 0, from + money(C.rates[k][S.size]) + " each", S.items[k] ? from + money(C.rates[k][S.size] * S.items[k]) : ""); }).join("");
    $("pgUps").innerHTML = C.addons.map(function (a) { return stepper('up="' + a.id + '"', a.name, S.up[a.id] || 0, money(a.price) + (a.note ? ", " + a.note : ""), S.up[a.id] ? money(a.price * S.up[a.id]) : ""); }).join("");
    var next = C.packageUpgrades.filter(function (l) { return l.cleanings > s.n; })[0];
    $("pgLevel").innerHTML = (s.credit ? "<b>" + money(s.credit) + " in free upgrades.</b> " : "") + (next ? "Add " + (next.cleanings - s.n) + " more cleaning" + (next.cleanings - s.n > 1 ? "s" : "") + " for " + money(next.value) + " in free upgrades." : "That's our highest level.");
    $("pgLevels").innerHTML = C.packageUpgrades.map(function (l) { return '<li class="' + (s.n >= l.cleanings ? "on" : "") + '"><b>' + money(l.value) + "</b><span>" + l.cleanings + "+ cleanings</span></li>"; }).join("");
    $("pgUpMsg").textContent = !s.credit ? "Free upgrades start at " + C.packageUpgrades[0].cleanings + " cleanings." : s.over ? "You've used all " + money(s.credit) + ". The extra " + money(s.over) + " is added to your total." : s.up ? "You've picked " + money(s.up) + " of your " + money(s.credit) + ". " + (s.credit - s.up ? money(s.credit - s.up) + " left to choose." : "All set.") : "Choose up to " + money(s.credit) + ". Or decide later, before any cleaning.";
    $("pgName").textContent = s.name; $("pgTotal").textContent = s.n ? from + money(s.total) : "\u2014";
    $("pgSum").innerHTML = Object.keys(C.serviceNames).filter(function (k) { return S.items[k]; }).map(function (k) { return "<li><span>" + S.items[k] + " \u00d7 " + esc(C.serviceNames[k]) + "</span><b>" + from + money(S.items[k] * C.rates[k][S.size]) + "</b></li>"; }).join("") +
      (s.credit ? "<li><span>Free upgrades" + (s.ups.length ? ": " + esc(s.ups.join(", ")) : " to choose") + "</span><b>" + money(s.credit) + " value</b></li>" : "") + (s.kit ? "<li><span>" + C.kit.plant + ", " + s.n + " \u00d7 " + money(C.kit.price) + "</span><b>+" + money(s.kit) + "</b></li>" : "") + (s.over ? "<li><span>Upgrades above " + money(s.credit) + "</span><b>+" + money(s.over) + "</b></li>" : "");
    $("pgMiniVal").textContent = s.n ? s.n + " cleaning" + (s.n > 1 ? "s" : "") + ", " + from + money(s.total) : "Add a cleaning";
    try { sessionStorage.setItem("lh_pkg", JSON.stringify(S)); } catch (e) {}
    if (back) { var q = back[0] + ' [data-' + (back[0] === "#pgItems" ? "item" : "up") + '="' + back[1] + '"]', b = document.querySelector(q + '[data-d="' + back[2] + '"]:not([disabled])') || document.querySelector(q + '[data-d="1"]'); if (b) b.focus({ preventScroll: true }); }
  }
  C.sizeTiers.forEach(function (t, i) { var o = document.createElement("option"); o.value = i; o.textContent = t; $("pgSize").appendChild(o); });
  $("pgSize").addEventListener("change", function () { S.size = +this.value; draw(); });
  $("pgKit").addEventListener("change", function (e) { S.kit = e.target.value; draw(); });
  if (S.kit === "plant") document.querySelector("input[name=pgkit][value=plant]").checked = true;
  $("pgCards").addEventListener("click", function (e) { var b = e.target.closest("[data-pkg]"); if (!b) return; S.id = b.dataset.pkg; S.items = copy(pkg(S.id).items); draw(); var n = document.querySelector('[data-pkg="' + S.id + '"]'); n.focus({ preventScroll: true }); });
  $("pgItems").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; var k = b.dataset.item, v = (S.items[k] || 0) + +b.dataset.d; if (v < 0 || (+b.dataset.d > 0 && count(S.items) >= MAX)) return; if (v) S.items[k] = v; else delete S.items[k]; draw(); });
  $("pgUps").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; var k = b.dataset.up, v = (S.up[k] || 0) + +b.dataset.d; if (v < 0 || v > 20) return; if (v) S.up[k] = v; else delete S.up[k]; draw(); });

  function packet(s) {
    var d = P.load() || {};
    return { name: $("pgWho").value.trim() || d.name || "", key: "package", service: s.name, visits: Object.keys(C.serviceNames).reduce(function (a, k) { for (var i = 0; i < (S.items[k] || 0); i++) a.push(C.serviceNames[k]); return a; }, []),
      size: C.sizeTiers[S.size], tier: S.size, total: s.est ? null : s.total, priceText: (s.est ? "From " : "") + money(s.total), addons: (s.kit ? [C.kit.plant] : []).concat(s.ups).join(", "), credit: s.credit, date: $("pgDate").value, area: $("pgArea").value,
      lines: listOf(S.items).map(function (t, i) { var k = Object.keys(C.serviceNames).filter(function (x) { return S.items[x]; })[i]; return { t: t, v: (s.est ? "from " : "") + money(S.items[k] * C.rates[k][S.size]) }; }).concat(s.kit ? [{ t: C.kit.plant, v: "+" + money(s.kit) }] : [], s.over ? [{ t: "Upgrades above " + money(s.credit), v: "+" + money(s.over) }] : [], [{ t: "Total", v: (s.est ? "from " : "") + money(s.total) }]) };
  }
  $("pgPacket").addEventListener("click", function (e) { var s = state(); if (!s.n) { e.preventDefault(); return; } P.save(packet(s)); });

  $("pgForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = this, s = state(), err = $("pgErr"), btn = $("pgSend"), v = function (i) { return $(i).value.trim(); };
    var bad = s.n < 2 ? "Add at least two cleanings to your package." : !v("pgWho") ? "Please add your name." : !LH_phoneOk(v("pgPhone")) ? "Please add a working phone number with its area code." : !/^\S+@\S+\.\S+$/.test(v("pgEmail")) ? "Please add a valid email." : !$("pgArea").value ? "Please choose your town." : "";
    err.textContent = bad; if (bad) return;
    var notes = "PACKAGE: " + s.name + "\nIncludes: " + listOf(S.items).join(", ") + "\nHome size: " + C.sizeTiers[S.size] + "\nProducts: " + (s.kit ? C.kit.plant + " (+" + money(s.kit) + ")" : C.kit.regular) + "\nFree upgrades earned: " + money(s.credit) + "\nUpgrades chosen: " + (s.ups.join(", ") || "To choose later") + (s.over ? "\nUpgrades above the free amount: " + money(s.over) : "") +
      "\nPackage total: " + (s.est ? "from " : "") + money(s.total) + (v("pgRef") ? "\nReferred by: " + v("pgRef") : "") + ($("pgDate").value ? "\nPreferred date: " + $("pgDate").value : "") + (v("pgNotes") ? "\nNotes: " + v("pgNotes") : "") + "\nSource: Packages";
    var label = btn.textContent;
    btn.disabled = true; btn.textContent = "Sending\u2026"; P.save(packet(s));
    apiFetch("/api/bookings", { method: "POST", body: JSON.stringify({ name: v("pgWho"), phone: v("pgPhone"), email: v("pgEmail"), homeSize: C.sizeTiers[S.size], service: "Package: " + s.name, area: $("pgArea").value, addons: (s.kit ? [C.kit.plant] : []).concat(s.ups).join(", "), notes: notes, totalPrice: s.est ? null : s.total }) })
      .then(function () { done(true); }, function (x) {
        if (!x || !x.field) return done(false);
        btn.disabled = false; btn.textContent = label; err.textContent = x.message; $(x.field === "phone" ? "pgPhone" : "pgEmail").focus();
      });
    function done(ok) {
      var b = document.createElement("div"); b.className = "est-done"; b.tabIndex = -1; b.setAttribute("role", "status");
      var pay = !s.est && s.total <= 10000, call = '<a class="btn btn-ghost" href="tel:14425880028">Call 442.588.0028</a>';
      b.innerHTML = ok ? "<h3>We have your package, " + esc(v("pgWho").split(/\s+/)[0]) + "!</h3><p>We'll call or text <strong>" + esc(v("pgPhone")) + "</strong> to set your dates. First, please verify your ID. We confirm every client and every cleaner before a visit is approved." + (pay ? " To pay now, enter <strong>" + money(s.total) + "</strong> as the amount on the secure Stripe page. Your upgrades are yours once the package is paid." : " We'll confirm your price with you first.") + '</p><div class="btn-row" style="justify-content:center;margin-top:18px;">' + (pay ? '<a class="btn btn-primary" href="verify.html">Verify My ID</a><a class="btn btn-ghost" href="' + PAY + '">Pay ' + money(s.total) + "</a>" : call) + '<a class="btn btn-ghost" href="packet.html">Get My Packet</a></div>'
        : "<h3>Text us your package</h3><p>We couldn't send this online just now. Your package is filled in and ready to text.</p><div class=\"btn-row\" style=\"justify-content:center;margin-top:18px;\"><a class=\"btn btn-primary\" href=\"sms:14425880028?&body=" + encodeURIComponent("Hi! I'd like this cleaning package.\nName: " + v("pgWho") + "\n" + notes) + '">Text My Package</a>' + call + "</div>";
      f.style.display = "none"; f.parentNode.appendChild(b); b.focus();
    }
  });
  // Phone: small running total while the builder is on screen and the summary is not
  if ("IntersectionObserver" in window) {
    var inB = false, inS = false, mini = function () { $("pgMini").classList.toggle("show", inB && !inS && window.innerWidth <= 960); };
    new IntersectionObserver(function (e) { inB = e[0].isIntersecting; mini(); }, { rootMargin: "-120px 0px -40% 0px" }).observe($("pgBuild"));
    new IntersectionObserver(function (e) { inS = e[0].isIntersecting; mini(); }).observe($("pgSide"));
  }
  draw();
})();
