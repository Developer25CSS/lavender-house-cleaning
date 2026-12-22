/* ============================================================
   Instant Estimate (8-step quiz + live estimate + PDF download)
   and Open Cleaning Slots (weekly calendar + slot requests).
   Settings live in assets/features-config.js
   ============================================================ */
(function () {
  "use strict";
  var C = window.LH_CONFIG;
  if (!C) return;
  var PHONE_SMS = "sms:14425880028";

  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function r5(n) { return Math.round(n / 5) * 5; }
  function smsLink(body) { return PHONE_SMS + "?&body=" + encodeURIComponent(body); }
  function post(payload) {
    if (typeof apiFetch !== "function" || typeof API_BASE === "undefined" || !API_BASE) return Promise.reject(new Error("offline"));
    return apiFetch("/api/bookings", { method: "POST", body: JSON.stringify(payload) });
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  function validPhone(v) { return (v.replace(/\D/g, "").length >= 10); }

  /* ==========================================================
     INSTANT ESTIMATE
     ========================================================== */
  var form = $("estForm");
  var S = { zip: "", service: "", beds: null, baths: null, sqft: "0", condition: "", pets: "", freq: "", addons: {}, photos: [] };
  var estId = "LH-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + String(Math.floor(1000 + Math.random() * 9000));
  var step = 1, TOTAL = 8, lastCalc = null;

  if (form) {
    // build add-on options + discount tags from config
    $("estAddons").innerHTML = C.addons.map(function (a) {
      return '<button type="button" class="opt" data-val="' + a.id + '"><span class="tag">+' + money(a.price) + '</span><b>' + esc(a.name) + '</b>' +
        (a.note ? '<small>' + esc(a.note) + '</small>' : '') + '</button>';
    }).join("");
    [].forEach.call(form.querySelectorAll("[data-disc]"), function (t) {
      var d = C.recurring[t.getAttribute("data-disc")] || 0;
      if (d > 0) t.textContent = "Save " + Math.round(d * 100) + "%"; else t.remove();
    });

    // choice groups
    [].forEach.call(form.querySelectorAll("[data-group]"), function (g) {
      var key = g.getAttribute("data-group"), multi = g.hasAttribute("data-multi");
      g.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-val]");
        if (!b) return;
        var v = b.getAttribute("data-val");
        if (multi) {
          var on = b.getAttribute("aria-pressed") !== "true";
          b.setAttribute("aria-pressed", on ? "true" : "false");
          if (on) S.addons[v] = true; else delete S.addons[v];
        } else {
          [].forEach.call(g.querySelectorAll("button[data-val]"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          S[key] = v;
        }
        $("estErr").textContent = "";
        calc();
      });
      [].forEach.call(g.querySelectorAll("button[data-val]"), function (x) { x.setAttribute("aria-pressed", "false"); });
    });

    // ZIP
    var zipIn = $("estZip"), zipMsg = $("estZipMsg");
    zipIn.addEventListener("input", function () {
      zipIn.value = zipIn.value.replace(/\D/g, "").slice(0, 5);
      S.zip = zipIn.value;
      zipMsg.className = "zip-msg"; zipMsg.textContent = "";
      if (S.zip.length === 5) {
        var z = +S.zip, inR = function (list) { return (list || []).some(function (r) { return z >= r[0] && z <= r[1]; }); };
        var ok = inR(C.zipRanges), near = !ok && inR(C.nearbyRanges);
        zipMsg.className = "zip-msg " + (ok || near ? "ok" : "soon");
        zipMsg.textContent = ok ? "Great news, we serve " + S.zip + "!" : near ? C.nearbyMessage : C.outOfAreaMessage;
      }
    });
    zipIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); next(); } });

    // photos
    var files = $("estFiles"), drop = $("estDrop"), thumbs = $("estThumbs");
    function addFiles(list) {
      [].slice.call(list).filter(function (f) { return /^image\//.test(f.type); }).forEach(function (f) {
        if (S.photos.length >= 6) return;
        var img = new Image(), url = URL.createObjectURL(f);
        var slot = { name: f.name, data: null };
        S.photos.push(slot);
        img.onload = function () {
          var max = 900, w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
          var cv = document.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          slot.data = cv.toDataURL("image/jpeg", 0.78); slot.w = cv.width; slot.h = cv.height;
          URL.revokeObjectURL(url); drawThumbs();
        };
        img.onerror = function () { S.photos.splice(S.photos.indexOf(slot), 1); URL.revokeObjectURL(url); drawThumbs(); };
        img.src = url;
      });
      if (S.photos.length >= 6) $("estErr").textContent = "Up to 6 photos — that's plenty for an accurate quote.";
      drawThumbs();
    }
    function drawThumbs() {
      thumbs.innerHTML = S.photos.map(function (p, i) {
        return '<figure>' + (p.data ? '<img src="' + p.data + '" alt="Uploaded photo ' + (i + 1) + '">' : '') +
          '<button type="button" data-rm="' + i + '" aria-label="Remove photo ' + (i + 1) + '">&#10005;</button></figure>';
      }).join("");
    }
    thumbs.addEventListener("click", function (e) {
      var b = e.target.closest("[data-rm]"); if (!b) return;
      S.photos.splice(+b.getAttribute("data-rm"), 1); drawThumbs(); $("estErr").textContent = "";
    });
    files.addEventListener("change", function () { addFiles(files.files); files.value = ""; });
    ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("drag"); }); });
    ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("drag"); }); });
    drop.addEventListener("drop", function (e) { if (e.dataTransfer) addFiles(e.dataTransfer.files); });

    // min date = today
    var d0 = new Date(); $("estDate").min = d0.getFullYear() + "-" + String(d0.getMonth() + 1).padStart(2, "0") + "-" + String(d0.getDate()).padStart(2, "0");

    $("estNext").addEventListener("click", next);
    $("estBack").addEventListener("click", back);
    form.addEventListener("submit", function (e) { e.preventDefault(); next(); });
    $("estPdf").addEventListener("click", downloadPdf);
    show(1); calc();
  }

  // Extras are true (one) or a count, when the floor plan asked room by room.
  function qty(id) { return S.addons[id] === true ? 1 : +S.addons[id] || 0; }

  // Called by the floor plan: copies its answers in, then starts at the first open question.
  window.LH_fillEstimate = function (d) {
    if (!form) return;
    S.service = d.service; S.beds = d.beds; S.baths = d.baths; S.sqft = d.sqft; S.addons = d.addons || {}; if (d.pets) S.pets = d.pets; S.plan = d.notes || "";
    [].forEach.call(form.querySelectorAll("[data-group]"), function (g) {
      var key = g.getAttribute("data-group");
      [].forEach.call(g.querySelectorAll("button[data-val]"), function (b) { var v = b.getAttribute("data-val"); b.setAttribute("aria-pressed", (key === "addons" ? !!S.addons[v] : String(S[key]) === v) ? "true" : "false"); });
    });
    var bar = $("estFrom");
    bar.hidden = false; bar.firstChild.textContent = "From your floor plan: " + C.serviceNames[S.service] + ", " + sizeLabel() + ". ";
    calc(); show(S.zip.length === 5 ? 4 : 1);
    document.getElementById("estimate").scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    $(S.zip.length === 5 ? "estNext" : "estZip").focus({ preventScroll: true });
  };

  // Answers that arrive from another page: the floor plan, a ZIP tapped on Service Areas, or the estimate itself.
  // They stay in this browser tab (sessionStorage) and go nowhere until the customer sends a request.
  function stored(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (e) { return null; } }
  var saved = null;
  if (form) {
    if (/^#\d{5}$/.test(location.hash)) { $("estZip").value = location.hash.slice(1); $("estZip").dispatchEvent(new Event("input")); }
    var plan = stored("lh_plan");
    if (plan) { try { sessionStorage.removeItem("lh_plan"); } catch (e) {} window.LH_fillEstimate(plan); }
    window.addEventListener("pagehide", function () {
      if (lastCalc && lastCalc.ready) try { sessionStorage.setItem("lh_est", JSON.stringify({ service: C.serviceNames[S.service], size: homeSizeOption(), mid: lastCalc.mid, text: summaryText() })); } catch (e) {}
    });
  } else {
    saved = stored("lh_est");
    if (saved) lastCalc = { ready: true, mid: saved.mid };
  }

  function skipsSize() { return S.service === "office"; }
  function show(n) {
    step = n;
    [].forEach.call(form.querySelectorAll(".est-step"), function (s) { s.classList.toggle("on", +s.getAttribute("data-step") === n); });
    $("estBar").style.width = (n / TOTAL * 100) + "%";
    $("estStepNum").textContent = "Step " + n + " of " + TOTAL;
    $("estBack").hidden = n === 1;
    $("estNext").innerHTML = n === TOTAL ? "Send My Estimate &rarr;" : (n === 7 && !S.photos.length ? "Skip &amp; continue &rarr;" : "Next &rarr;");
    $("estErr").textContent = "";
  }
  function check(n) {
    if (n === 1 && !/^\d{5}$/.test(S.zip)) return "Please enter your 5-digit ZIP code.";
    if (n === 2 && !S.service) return "Pick the type of cleaning you need.";
    if (n === 3 && (S.beds === null || S.baths === null)) return "Choose bedrooms and bathrooms.";
    if (n === 4 && !S.condition) return "Tell us how your space looks right now.";
    if (n === 5 && !S.freq) return "Choose how often you'd like us.";
    if (n === 8) {
      if (!$("estName").value.trim()) return "Please add your name.";
      if (!validPhone($("estPhone").value)) return "Please add a phone number we can text or call.";
      if (!validEmail($("estEmail").value.trim())) return "Please add a valid email.";
    }
    return "";
  }
  function next() {
    var err = check(step);
    if (err) { $("estErr").textContent = err; return; }
    if (step === TOTAL) return submitEstimate();
    var n = step + 1;
    if (step === 1 && S.plan) n = 4;
    if (step === 2 && skipsSize()) n = 7;
    show(n);
    if (n === 7) $("estNext").innerHTML = S.photos.length ? "Next &rarr;" : "Skip &amp; continue &rarr;";
    scrollToForm();
  }
  function back() { var n = step - 1; if (step === 7 && skipsSize()) n = 2; if (step === 4 && S.plan) n = 1; show(Math.max(1, n)); scrollToForm(); }
  function scrollToForm() {
    var r = form.getBoundingClientRect();
    if (r.top < 70 || r.top > window.innerHeight * 0.5) window.scrollTo({ top: window.scrollY + r.top - 100, behavior: "smooth" });
  }
  // keep the button label honest once photos are added on step 7
  document.addEventListener("change", function (e) { if (e.target && e.target.id === "estFiles" && step === 7) setTimeout(function () { show(7); }, 50); });

  function sizeIndex() {
    // Square footage sets the price. If unknown, estimate the tier from bedrooms and bathrooms.
    var sq = +S.sqft;
    if (sq >= 1) return Math.min(sq - 1, 6);
    var b = S.beds == null ? 0 : +S.beds, ba = S.baths == null ? 1 : +S.baths;
    var bt = Math.min(b, 5);
    var bat = ba <= 1 ? 0 : ba <= 2 ? 2 : ba <= 3 ? 3 : 4;
    return Math.max(bt, bat);
  }
  function sizeLabel() {
    if (S.beds == null) return "";
    var b = +S.beds, ba = S.baths == null ? "" : (+S.baths >= 4 ? "4+" : S.baths);
    return (b === 0 ? "Studio" : (b >= 5 ? "5+" : b) + " bed") + (ba ? ", " + ba + " bath" : "");
  }
  function homeSizeOption() {
    return C.sizeTiers[Math.min(sizeIndex(), 6)];
  }

  function calc() {
    var out = { lines: [], low: 0, high: 0, mid: 0, custom: false, ready: false };
    if (!S.service) return render(out);
    var name = C.serviceNames[S.service];
    if (S.service === "office") { out.custom = true; out.lines.push({ t: name, v: "Custom quote" }); return render(out); }
    var s = sizeIndex(), table = C.rates[S.service];
    var base = table[Math.min(s, 6)];
    var tierTxt = C.sizeTiers[Math.min(s, 6)] + (+S.sqft >= 1 ? "" : ", estimated");
    out.lines.push({ t: name + " (" + tierTxt + ")", v: (s >= 6 ? "from " : "") + money(base) });
    var cond = C.condition[S.condition] || { range: [0, 0] };
    var lo = base * (1 + cond.range[0]), hi = base * (1 + cond.range[1]);
    if (S.condition) out.lines.push({ t: cond.label, v: "+" + money((lo + hi) / 2 - base) });
    var disc = C.recurring[S.freq] || 0;
    if (disc > 0) {
      out.lines.push({ t: "Recurring savings (" + Math.round(disc * 100) + "%)", v: "−" + money((lo + hi) / 2 * disc), minus: true });
      lo *= 1 - disc; hi *= 1 - disc;
    }
    C.addons.forEach(function (a) {
      if (S.addons[a.id]) { var q = qty(a.id); out.lines.push({ t: a.name + (q > 1 ? " × " + q : ""), v: "+" + money(a.price * q) }); lo += a.price * q; hi += a.price * q; }
    });
    if (S.pets === "yes") out.lines.push({ t: "Pets in the home", v: "Noted" });
    out.low = r5(lo); out.high = r5(hi); if (out.high <= out.low) out.high = out.low + 10;
    out.mid = r5((lo + hi) / 2); out.ready = true; out.partial = S.beds == null || sizeIndex() >= 6;
    render(out);
  }
  function render(o) {
    lastCalc = o;
    var price = $("estPrice"), sub = $("estPriceS"), k = $("estPriceK"), list = $("estBreak");
    if (!o.lines.length) {
      price.innerHTML = "&mdash;"; sub.textContent = "Start answering to see your price.";
      list.innerHTML = '<li class="empty">Your line items will appear here.</li>';
    } else if (o.custom) {
      price.textContent = "Custom quote"; k.textContent = "Office & commercial";
      sub.textContent = "We'll price your space after a quick call or walkthrough.";
      list.innerHTML = o.lines.map(line).join("");
    } else {
      k.textContent = "Estimated price per visit";
      price.textContent = o.partial ? "From " + money(o.low) : money(o.low) + " – " + money(o.high);
      var disc = C.recurring[S.freq] || 0;
      sub.textContent = o.partial ? (S.beds != null ? "Estate homes are confirmed after a quick walkthrough." : "Add your home size to narrow it down.") : (disc ? "Includes your " + Math.round(disc * 100) + "% recurring savings." : "Flat rate confirmed before we start.");
      list.innerHTML = o.lines.map(line).join("") + (o.partial ? "" : '<li class="total"><span>Expected price</span><b>' + money(o.mid) + "</b></li>");
    }
    $("estMiniVal").textContent = price.textContent;
    updateMini();
    function line(l) { return '<li' + (l.minus ? ' class="minus"' : "") + '><span>' + esc(l.t) + "</span><b>" + esc(l.v) + "</b></li>"; }
  }

  /* phone-only floating price: visible only while the quiz is on screen, a price exists, and the full panel is not */
  var quizSeen = false, panelSeen = false;
  function updateMini() {
    var m = $("estMini"); if (!m) return;
    var has = lastCalc && lastCalc.lines && lastCalc.lines.length;
    m.classList.toggle("show", !!(has && quizSeen && !panelSeen && window.innerWidth <= 1000));
  }
  if (form && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { quizSeen = es[0].isIntersecting; updateMini(); }, { rootMargin: "-90px 0px -40% 0px" }).observe(form);
    new IntersectionObserver(function (es) { panelSeen = es[0].isIntersecting; updateMini(); }).observe(document.querySelector(".est-panel"));
    window.addEventListener("resize", updateMini);
  }
  $("estMini") && $("estMini").querySelector("a").addEventListener("click", function (e) {
    e.preventDefault(); document.querySelector(".est-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function zipTag() {
    var z = +S.zip, inR = function (list) { return (list || []).some(function (r) { return z >= r[0] && z <= r[1]; }); };
    return inR(C.zipRanges) ? "" : inR(C.nearbyRanges) ? " (nearby area)" : " (coming-soon area)";
  }
  function summaryText() {
    var o = lastCalc || {}, out = [];
    out.push("Estimate " + estId);
    out.push("ZIP: " + (S.zip || "—"));
    out.push("Service: " + (C.serviceNames[S.service] || "—"));
    if (S.service !== "office") {
      out.push("Size: " + (sizeLabel() || "—") + (S.sqft !== "0" ? ", " + form.querySelector('[data-group="sqft"] [aria-pressed="true"]').textContent + " sq ft" : ""));
      out.push("Condition: " + ((C.condition[S.condition] || {}).label || "—").replace("Condition: ", ""));
      out.push("Pets: " + (S.pets === "yes" ? "Yes" : S.pets === "no" ? "No" : "—"));
      out.push("Frequency: " + ({ once: "One time", weekly: "Weekly", biweekly: "Every 2 weeks", monthly: "Every 4 weeks" }[S.freq] || "—"));
    }
    if (S.plan) out.push(S.plan);
    var ad = C.addons.filter(function (a) { return S.addons[a.id]; }).map(function (a) { return a.name + (qty(a.id) > 1 ? " x" + qty(a.id) : ""); });
    out.push("Add-ons: " + (ad.join(", ") || "None"));
    out.push("Estimate: " + (o.custom ? "Custom quote" : o.ready ? money(o.low) + "–" + money(o.high) + " (expected " + money(o.mid) + ")" : "—"));
    out.push("Photos uploaded: " + S.photos.length);
    return out.join("\n");
  }

  function submitEstimate() {
    var btn = $("estNext"); if (btn.disabled) return;
    btn.disabled = true; btn.textContent = "Sending…";
    var notes = summaryText() +
      ($("estDate").value ? "\nPreferred date: " + $("estDate").value : "") +
      ($("estNotes").value.trim() ? "\nNotes: " + $("estNotes").value.trim() : "") +
      "\nSMS opt-in: " + ($("estConsent").checked ? "Yes" : "No") + "\nSource: Instant Estimate";
    var o = lastCalc || {};
    post({
      name: $("estName").value.trim(), phone: $("estPhone").value.trim(), email: $("estEmail").value.trim(),
      homeSize: homeSizeOption(), service: C.serviceNames[S.service], area: "ZIP " + S.zip + zipTag(),
      addons: C.addons.filter(function (a) { return S.addons[a.id]; }).map(function (a) { return a.name + (qty(a.id) > 1 ? " x" + qty(a.id) : ""); }).join(", "),
      notes: notes, totalPrice: o.ready ? o.mid : null
    }).then(function () { done(true); }).catch(function () { done(false, notes); });
  }
  function done(sent, notes) {
    var first = esc(($("estName").value.trim().split(/\s+/)[0]) || "there");
    var photoNote = S.photos.length
      ? '<p class="note" style="margin-top:10px;">Want us to see your ' + S.photos.length + ' photo' + (S.photos.length > 1 ? "s" : "") + '? They\'re in your PDF, or <a style="color:var(--lav-700);font-weight:700;" href="' + smsLink("Photos for my estimate " + estId) + '">text them to us</a>.</p>'
      : "";
    var box = document.createElement("div");
    box.className = "est-done"; box.setAttribute("role", "status"); box.tabIndex = -1;
    box.innerHTML = sent
      ? '<div class="big">&#10024;</div><h3 style="margin:10px 0 6px;">Estimate sent, ' + first + '!</h3>' +
        '<p>We\'ll call or text <strong>' + esc($("estPhone").value) + '</strong> shortly to confirm your flat rate. Your estimate number is <strong>' + estId + '</strong>.</p>' + photoNote +
        '<div class="btn-row" style="justify-content:center;margin-top:16px;"><a class="btn btn-primary" href="openings.html">Pick an Open Slot</a><a class="btn btn-ghost" href="payment.html">See Pay Options</a></div>'
      : '<div class="big">&#128172;</div><h3 style="margin:10px 0 6px;">Almost there, ' + first + '</h3>' +
        '<p>We couldn\'t send your estimate online just now. Tap below to text it to us &mdash; it\'s already filled in.</p>' +
        '<div class="btn-row" style="justify-content:center;margin-top:16px;"><a class="btn btn-primary" href="' + smsLink("Hi! Here's my instant estimate.\n" + notes) + '">Text My Estimate</a><a class="btn btn-ghost" href="tel:14425880028">Call 442.588.0028</a></div>';
    [].forEach.call(form.children, function (c) { if (!c.matches("h3,.sub")) c.style.display = "none"; });
    form.appendChild(box); box.focus({ preventScroll: true });
    if (window.LH_prefill) window.LH_prefill();
  }

  /* ---------- PDF ---------- */
  function loadJsPdf() {
    if (window.jspdf) return Promise.resolve(window.jspdf.jsPDF);
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      // Integrity hash: the browser refuses the file if it was ever tampered with.
      s.integrity = "sha512-qZvrmS2ekKPF2mSznTQsxqPgnpkI4DNTlrdUmTzrDgektczlKNRRhy5X5AAOnx5S09ydFYWWNSfcEqDTTHgtNA==";
      s.crossOrigin = "anonymous"; s.referrerPolicy = "no-referrer";
      s.onload = function () { window.jspdf ? res(window.jspdf.jsPDF) : rej(); };
      s.onerror = rej; document.head.appendChild(s);
    });
  }
  function loadImg(src) {
    return new Promise(function (res) {
      var i = new Image(); i.onload = function () {
        var c = document.createElement("canvas"); c.width = i.width; c.height = i.height;
        c.getContext("2d").drawImage(i, 0, 0); try { res(c.toDataURL("image/png")); } catch (e) { res(null); }
      }; i.onerror = function () { res(null); }; i.src = src;
    });
  }
  function downloadPdf() {
    var o = lastCalc || {}, msg = $("estDlMsg");
    if (!o.ready && !o.custom) { msg.style.color = "#8c1d18"; msg.textContent = "Answer a few questions first so your estimate has a price."; return; }
    var btn = $("estPdf"); btn.disabled = true; msg.style.color = ""; msg.textContent = "Preparing your PDF…";
    Promise.all([loadJsPdf(), loadImg("brand/mark-256.png")]).then(function (r) {
      var JsPDF = r[0], logo = r[1];
      var doc = new JsPDF({ unit: "pt", format: "letter" }), W = 612, M = 48, y = 48;
      var ink = [74, 66, 96], body = [111, 104, 133], lav = [132, 80, 176];
      doc.setFillColor(251, 248, 253); doc.rect(0, 0, W, 120, "F");
      if (logo) doc.addImage(logo, "PNG", M, 28, 64, 64);
      doc.setFont("times", "bold"); doc.setFontSize(22); doc.setTextColor.apply(doc, ink);
      doc.text("Lavender House Cleaning", M + 78, 56);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor.apply(doc, body);
      doc.text("442.588.0028  ·  info@lavenderhousecleaning.company  ·  lavenderhousecleaning.company", M + 78, 74);
      doc.setFontSize(9); doc.text("Estimate " + estId + "  ·  " + new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }), M + 78, 90);
      y = 150;
      var who = $("estLabel").value.trim() || ($("estName") && $("estName").value.trim());
      doc.setFont("times", "bold"); doc.setFontSize(18); doc.setTextColor.apply(doc, ink);
      doc.text("Your Cleaning Estimate" + (who ? " for " + who : ""), M, y); y += 26;
      // price block
      doc.setFillColor.apply(doc, lav); doc.roundedRect(M, y, W - 2 * M, 78, 10, 10, "F");
      doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(9);
      doc.text("ESTIMATED PRICE PER VISIT", M + 20, y + 24);
      doc.setFont("times", "bold"); doc.setFontSize(28);
      doc.text(o.custom ? "Custom quote" : (o.partial ? "From " + money(o.low) : money(o.low) + " – " + money(o.high)), M + 20, y + 58);
      y += 104;
      // details
      doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor.apply(doc, ink); doc.text("YOUR ANSWERS", M, y); y += 8;
      doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.setTextColor.apply(doc, body);
      summaryText().split("\n").slice(1, -2).forEach(function (l) {
        var p = l.split(": "); y += 17;
        doc.setTextColor.apply(doc, body); doc.text(p[0], M, y);
        doc.setTextColor.apply(doc, ink); doc.text(doc.splitTextToSize(p.slice(1).join(": "), 330)[0], M + 140, y);
      });
      y += 30;
      doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.text("PRICE BREAKDOWN", M, y); y += 6;
      doc.setFontSize(10.5);
      o.lines.forEach(function (l) {
        y += 20; doc.setDrawColor(238, 231, 246); doc.line(M, y + 6, W - M, y + 6);
        doc.setFont("helvetica", "normal"); doc.setTextColor.apply(doc, body); doc.text(l.t, M, y);
        doc.setFont("helvetica", "bold"); doc.setTextColor.apply(doc, l.minus ? [47, 122, 79] : ink);
        doc.text(l.v.replace("−", "-"), W - M, y, { align: "right" });
      });
      if (o.ready && !o.partial) {
        y += 24; doc.setFont("helvetica", "bold"); doc.setTextColor.apply(doc, ink); doc.setFontSize(12);
        doc.text("Expected price", M, y); doc.text(money(o.mid), W - M, y, { align: "right" });
      }
      // photos
      var ph = S.photos.filter(function (p) { return p.data; });
      if (ph.length) {
        y += 34; if (y > 600) { doc.addPage(); y = 60; }
        doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor.apply(doc, ink); doc.text("YOUR PHOTOS", M, y); y += 10;
        var cw = (W - 2 * M - 20) / 3, ch = cw * 0.72;
        ph.forEach(function (p, i) {
          var cx = M + (i % 3) * (cw + 10), cy = y + Math.floor(i / 3) * (ch + 10);
          if (cy + ch > 740) return;
          var k = Math.min(cw / p.w, ch / p.h), iw = p.w * k, ih = p.h * k;
          doc.addImage(p.data, "JPEG", cx + (cw - iw) / 2, cy + (ch - ih) / 2, iw, ih);
        });
        y += Math.ceil(ph.length / 3) * (ch + 10);
      }
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor.apply(doc, body);
      doc.text(doc.splitTextToSize("This is a preliminary range based on your answers. Your final flat rate is confirmed with you before we start. Bring this estimate number to your call or text: " + estId + ".", W - 2 * M), M, 752);
      doc.save("lavender-house-cleaning-estimate-" + estId + ".pdf");
      msg.textContent = "Downloaded estimate " + estId + ". Bring it to your consultation.";
    }).catch(function () {
      msg.style.color = "#8c1d18"; msg.textContent = "Couldn't build the PDF on this device. Text us and we'll send it: 442.588.0028.";
    }).then(function () { btn.disabled = false; });
  }

  /* ==========================================================
     OPEN CLEANING SLOTS
     ========================================================== */
  var grid = $("calGrid");
  if (!grid) return;
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var WKEYS = Object.keys(C.windows);
  var area = "All", week = 0, slots = [], picked = null;

  function ymd(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dayName(d) { var t = new Date(); t.setHours(0, 0, 0, 0); var diff = Math.round((d - t) / 864e5); return diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : DAYS[d.getDay()]; }

  function build() {
    slots = [];
    var now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate()), cutoff = now.getTime() + C.sameDayCutoffHours * 36e5;
    var taken = {}; C.taken.forEach(function (t) { taken[t.date + "|" + t.window] = 1; });
    var extra = {}; C.extra.forEach(function (t) { extra[t.date + "|" + t.window] = t; });
    for (var i = 0; i < C.weeksAhead * 7; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i);
      var key = ymd(d), closed = C.closed.indexOf(key) > -1;
      WKEYS.forEach(function (w) {
        var at = new Date(d); at.setHours(C.windows[w].start, 0, 0, 0);
        var s = { date: d, key: key, window: w, at: at, status: "booked" };
        var tpl = C.weeklyOpenings.filter(function (o) { return o.day === d.getDay() && o.window === w; })[0];
        var src = extra[key + "|" + w] || tpl;
        if (closed) s.status = "closed";
        else if (src && !taken[key + "|" + w]) {
          s.status = src.crewNearby ? "deal" : "open"; s.area = src.area; s.discount = src.crewNearby ? (src.discount || 0) : 0;
          s.lastMinute = !!extra[key + "|" + w];
        }
        if (at.getTime() < cutoff) s.status = s.status === "closed" ? "closed" : "past";
        slots.push(s);
      });
    }
  }
  function avail(s) { return (s.status === "open" || s.status === "deal") && (area === "All" || s.area === area); }

  function drawFilter() {
    // One shared schedule for every town: no area or deal filters needed.
    var single = !slots.some(function (s) { return s.status === "deal" || (s.area && s.area !== "All areas"); });
    $("areaFilter").hidden = single; if (single) $("areaFilter").style.display = "none";
    var counts = {}; slots.forEach(function (s) { if (s.status === "open" || s.status === "deal") counts[s.area] = (counts[s.area] || 0) + 1; });
    var total = Object.keys(counts).reduce(function (a, k) { return a + counts[k]; }, 0);
    var deals = slots.filter(function (s) { return s.status === "deal"; }).length;
    var html = chip("All", total) + '<button type="button" class="chip" data-area="__deals" aria-pressed="' + (area === "__deals") + '">Deals only<small>' + deals + '</small></button>';
    C.areas.forEach(function (a) { html += chip(a, counts[a] || 0); });
    $("areaFilter").innerHTML = html;
    function chip(a, n) { return '<button type="button" class="chip" data-area="' + esc(a) + '" aria-pressed="' + (area === a) + '">' + esc(a) + "<small>" + n + "</small></button>"; }
  }
  function drawFeatured() {
    var pool = slots.filter(function (s) { return area === "__deals" ? s.status === "deal" : avail(s); });
    var nextS = pool[0];
    var deals = pool.filter(function (s) { return s.status === "deal"; }).sort(function (a, b) { return b.discount - a.discount || a.at - b.at; });
    var best = deals.filter(function (s) { return s !== nextS; })[0] || (deals[0] !== nextS ? deals[0] : null);
    var html = "";
    if (nextS) html += card(nextS, "next", "Next available");
    if (best) html += card(best, "", "Best deal");
    $("featSlots").innerHTML = html || '<div class="feat" style="grid-column:1/-1;"><span class="k">No openings right now</span><div class="t">Join the waitlist</div><p class="m">We\'ll text you the moment something opens in your area.</p></div>';
    var n = pool.length;
    $("slotCount").textContent = n ? n + " opening" + (n > 1 ? "s" : "") + " in the next " + C.weeksAhead + " weeks" : "";
    function card(s, cls, k) {
      var w = C.windows[s.window];
      return '<div class="feat ' + cls + '">' + (s.discount ? '<span class="save">Save ' + Math.round(s.discount * 100) + '%</span>' : "") +
        '<span class="k">' + k + '</span><div class="t">' + dayName(s.date) + " · " + w.time + '</div>' +
        '<p class="m">' + MONTHS[s.date.getMonth()] + " " + s.date.getDate() + " · " + w.label + " · " + esc(s.area) + "</p>" +
        (s.status === "deal" ? '<span class="badge">Crew nearby</span>' : s.lastMinute ? '<span class="badge">Just opened up</span>' : "") +
        '<div><button type="button" class="btn ' + (cls ? "btn-white" : "btn-primary") + '" data-slot="' + slots.indexOf(s) + '">Request This Slot &rarr;</button></div></div>';
    }
  }
  function drawGrid() {
    var from = week * 7 * WKEYS.length, days = [];
    for (var i = 0; i < 7; i++) days.push(slots[from + i * WKEYS.length].date);
    var today = ymd(new Date());
    var html = '<div></div>' + days.map(function (d) { return '<div class="dh' + (ymd(d) === today ? " today" : "") + '">' + DAYS[d.getDay()] + "<b>" + d.getDate() + "</b></div>"; }).join("");
    WKEYS.forEach(function (w, wi) {
      html += '<div class="rh">' + C.windows[w].label + "<small>" + C.windows[w].time + "</small></div>";
      for (var i = 0; i < 7; i++) {
        var idx = from + i * WKEYS.length + wi, s = slots[idx];
        var dim = (s.status === "open" || s.status === "deal") && !(area === "__deals" ? s.status === "deal" : avail(s));
        if (s.status === "open" || s.status === "deal") {
          html += '<button type="button" class="slot ' + s.status + (dim ? " dim" : "") + '"' + (dim ? " disabled" : "") + ' data-slot="' + idx + '" aria-label="' + (s.discount ? "−" + Math.round(s.discount * 100) + "% " : "") + "Open " + esc(s.area) + ", request " + DAYS[s.date.getDay()] + " " + MONTHS[s.date.getMonth()] + " " + s.date.getDate() + ", " + C.windows[w].label + '">' +
            (s.discount ? '<span class="off">−' + Math.round(s.discount * 100) + "%</span> " : "") + "<b>Open</b> <small>" + esc(s.area) + "</small></button>";
        } else {
          html += '<div class="slot ' + (s.status === "past" ? "past" : "booked") + '">' + (s.status === "past" ? "" : s.status === "closed" ? "Closed" : "Unavailable") + "</div>";
        }
      }
    });
    grid.innerHTML = html;
    var a = days[0], b = days[6];
    $("calTitle").textContent = week === 0 ? "Next 7 days" : "Week of " + MONTHS[a.getMonth()] + " " + a.getDate();
    $("calRange").textContent = MONTHS[a.getMonth()] + " " + a.getDate() + " – " + MONTHS[b.getMonth()] + " " + b.getDate();
    $("calPrev").disabled = week === 0; $("calNext").disabled = week >= C.weeksAhead - 1;
  }
  function drawAll() { drawFilter(); drawFeatured(); drawGrid(); }

  build(); drawAll();
  $("areaFilter").addEventListener("click", function (e) { var b = e.target.closest("[data-area]"); if (!b) return; area = b.getAttribute("data-area"); drawAll(); });
  $("calPrev").addEventListener("click", function () { if (week > 0) { week--; drawGrid(); } });
  $("calNext").addEventListener("click", function () { if (week < C.weeksAhead - 1) { week++; drawGrid(); } });
  document.getElementById("openings").addEventListener("click", function (e) {
    var b = e.target.closest("[data-slot]"); if (b) openModal(slots[+b.getAttribute("data-slot")]);
  });
  $("joinWaitlist").addEventListener("click", function () { openModal(null); });

  /* ---------- Modal ---------- */
  var modal = $("slotModal"), sf = $("slotForm"), lastFocus = null;
  window.LH_prefill = function () {
    if (saved) { $("slService").value = saved.service; $("slSize").value = saved.size; }
    if (location.hash === "#organizing") $("slService").value = "Home Organizing";
    if (S.service) $("slService").value = C.serviceNames[S.service] === "Office / Commercial" ? "Office / Commercial" : C.serviceNames[S.service];
    if (S.service) $("slSize").value = homeSizeOption();
    [["estName", "slName"], ["estPhone", "slPhone"], ["estEmail", "slEmail"]].forEach(function (p) { var v = $(p[0]) && $(p[0]).value; if (v && !$(p[1]).value) $(p[1]).value = v; });
  };
  function openModal(s) {
    picked = s; lastFocus = document.activeElement;
    var w = s && C.windows[s.window];
    $("slotModalK").textContent = s ? "Request this slot" : "Join the waitlist";
    $("slotModalTitle").textContent = s ? dayName(s.date) + ", " + MONTHS[s.date.getMonth()] + " " + s.date.getDate() + " · " + w.label : "Get first dibs on openings";
    $("slotModalM").textContent = s ? w.time + (s.area === "All areas" ? "" : " in " + s.area) + (s.discount ? " · Save " + Math.round(s.discount * 100) + "% (crew nearby)" : "") + ". We'll contact you to confirm." :
      "Tell us what you need and we'll text you when a slot opens near you.";
    $("slSubmit").innerHTML = s ? "Request This Slot &rarr;" : "Join the Waitlist &rarr;";
    $("slAddr").required = !!s; $("slAddr").parentNode.querySelector("label").textContent = s ? "Street address" : "Street address or city";
    $("slConsent").checked = false; $("slErr").textContent = "";
    window.LH_prefill();
    var done = sf.parentNode.querySelector(".est-done"); if (done) { done.remove(); sf.style.display = ""; }
    modal.hidden = false; document.body.style.overflow = "hidden"; document.body.classList.add("lh-modal-open");
    setTimeout(function () { $("slName").focus(); }, 30);
  }
  function closeModal() { modal.hidden = true; document.body.style.overflow = ""; document.body.classList.remove("lh-modal-open"); if (lastFocus) lastFocus.focus(); }
  $("slotClose").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (modal.hidden) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "Tab") {
      var f = [].filter.call(modal.querySelectorAll("button,input,select,a[href]"), function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  sf.addEventListener("submit", function (e) {
    e.preventDefault();
    var err = !$("slName").value.trim() ? "Please add your name." : !validPhone($("slPhone").value) ? "Please add a phone number we can text." :
      !validEmail($("slEmail").value.trim()) ? "Please add a valid email." : (picked && !$("slAddr").value.trim()) ? "Please add the street address." :
      !$("slService").value ? "Choose a service." : !$("slSize").value ? "Choose your home size." : "";
    if (err) { $("slErr").textContent = err; return; }
    var s = picked, w = s && C.windows[s.window], btn = $("slSubmit");
    var organizing = $("slService").value === "Home Organizing"; // hourly, so no cleaning estimate goes with it
    var what = s ? "Requested open slot: " + DAYS[s.date.getDay()] + " " + s.key + " · " + w.label + " (" + w.time + ") · " + s.area + (s.discount ? " · Crew nearby, " + Math.round(s.discount * 100) + "% off" : "") : "WAITLIST — text when a slot opens";
    var notes = what + "\nAddress: " + ($("slAddr").value.trim() || "—") + "\nSMS opt-in: " + ($("slConsent").checked ? "Yes" : "No") +
      (lastCalc && (lastCalc.ready || lastCalc.custom) && !organizing ? "\n\n" + (saved ? saved.text : summaryText()) : "") + "\nSource: Open Slots";
    btn.disabled = true; btn.textContent = "Sending…";
    post({
      name: $("slName").value.trim(), phone: $("slPhone").value.trim(), email: $("slEmail").value.trim(),
      homeSize: $("slSize").value, service: $("slService").value, area: s ? s.area : ($("slAddr").value.trim() || "Waitlist"),
      notes: notes, totalPrice: lastCalc && lastCalc.ready && !organizing ? Math.round(lastCalc.mid * (1 - (s && s.discount || 0))) : null
    }).then(function () { finish(true); }).catch(function () { finish(false); });
    function finish(ok) {
      btn.disabled = false;
      var box = document.createElement("div"); box.className = "est-done"; box.tabIndex = -1;
      box.innerHTML = ok
        ? '<div class="big">&#10024;</div><h3 style="margin:10px 0 6px;">' + (s ? "Slot requested!" : "You're on the list!") + "</h3><p>" +
          (s ? "We're holding " + esc(dayName(s.date)) + " " + esc(w.time) + " for you and will text <strong>" + esc($("slPhone").value) + "</strong> to confirm." : "We'll text <strong>" + esc($("slPhone").value) + "</strong> the moment a slot opens near you.") +
          '</p><button type="button" class="btn btn-primary" style="margin-top:16px;" data-close>Done</button>'
        : '<div class="big">&#128172;</div><h3 style="margin:10px 0 6px;">Text us to lock it in</h3><p>We couldn\'t send this online just now. Your request is filled in &mdash; just hit send.</p>' +
          '<a class="btn btn-primary" style="margin-top:16px;" href="' + smsLink("Hi! " + notes + "\nName: " + $("slName").value + "\nService: " + $("slService").value + "\nSize: " + $("slSize").value) + '">Text My Request</a>';
      sf.style.display = "none"; sf.parentNode.appendChild(box); box.focus();
      var c = box.querySelector("[data-close]"); if (c) c.addEventListener("click", closeModal);
    }
  });
})();
