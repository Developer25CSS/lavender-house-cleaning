/* ============================================================
   YOUR CLEANING PACKET (packet.html, the Estimate download, account page)
   One set of pages, written once below in pages(), then drawn two ways:
   on screen (html) and as a PDF (pdf). Prices come from features-config.js.
   Everything is built on the customer's own device. Nothing is sent.
   Keep ROOMS the same as "What's Included" on services.html, and the
   agreement page the same as terms.html and refund-policy.html.
   ============================================================ */
(function () {
  "use strict";
  var C = window.LH_CONFIG, PHONE = "442.588.0028", MAIL = "info@lavenderhousecleaning.company", SITE = "lavenderhousecleaning.company";
  if (!C) return;
  function money(n) { return "$" + (Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0 }); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function niceDate(d) {
    if (!d) return "";
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d), x = m ? new Date(+m[1], m[2] - 1, +m[3]) : new Date(d);
    return isNaN(x) ? String(d) : x.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  }
  function serviceKey(s) { s = String(s || "").toLowerCase(); return /package/.test(s) ? "package" : /organiz/.test(s) ? "organizing" : /office|commercial/.test(s) ? "office" : /deep/.test(s) ? "deep" : /move/.test(s) ? "move" : /airbnb|turnover/.test(s) ? "airbnb" : /standard|detailed|recurring/.test(s) ? "standard" : s ? "basic" : ""; }
  function serviceName(k, fallback) { return k === "organizing" ? "Home Organizing" : C.serviceNames[k] || fallback || ""; }
  function tierOf(label) { var i = C.sizeTiers.indexOf(label); return i >= 0 ? i : null; }

  var ROOMS = [
    { h: "Kitchen", items: ["Counters and backsplash, items moved and put back", "Cabinet fronts washed or dusted", "Sinks scrubbed and disinfected", "Outside of the oven, microwave, fridge, dishwasher and stovetop", "Small appliances wiped down", "Table and chairs washed or dusted", "Floors vacuumed and washed, trash emptied"] },
    { h: "Bathrooms", items: ["Sinks cleaned, disinfected and rinsed", "Tub, shower and tiles scrubbed and disinfected", "Chrome fixtures cleaned and shined", "Toilets disinfected inside, out, base and behind", "Vanity tops cleared, cleaned and reset", "Mirrors, windowsills and baseboards", "Floors vacuumed and washed, trash emptied"] },
    { h: "Bedrooms", items: ["Carpets vacuumed, including under beds", "Beds made, linens changed if left out", "Full dusting: tops, fronts and underneath", "Picture frames, mirrors and lampshades", "Windowsills and baseboards", "Fingerprints off woodwork and switch plates", "Trash emptied, light straightening"] },
    { h: "Living and other areas", items: ["Surfaces dusted top, front and underneath", "Upholstered furniture vacuumed", "Cushions and pillows straightened", "Hardwood and tile damp-mopped", "Carpets vacuumed", "Baseboards dusted, cobwebs removed", "Glass tables, picture frames and lampshades"] }
  ];
  var ORG = [
    { h: "Closets", items: ["Clothes, shoes and linens sorted by type and season", "Shelves you can see at a glance"] },
    { h: "Kitchen", items: ["Pantry, drawers and cabinets arranged around how you cook", "Daily items up front"] },
    { h: "Playrooms", items: ["Toys grouped into bins kids can reach"] },
    { h: "Home office", items: ["Desk, supplies and paper trays set up so you can get to work"] }
  ];
  var ABOUT_SERVICE = {
    basic: "Regular upkeep that keeps your whole home fresh.",
    standard: "The full room-by-room checklist, in detail.",
    deep: "The full checklist plus top-to-bottom detail: baseboards, buildup, grout, behind and under.",
    move: "A top-to-bottom clean of an empty home, ready for the next set of keys.",
    airbnb: "A guest-ready reset: linens changed, bathrooms reset, kitchen restocked and staged.",
    organizing: "Your space sorted, arranged and set up so everything has a place. Separate from cleaning.",
    package: "Every cleaning follows the room checklist in this packet. You can swap any cleaning for another type.",
    office: "We price your space after a quick call or walkthrough."
  };

  /* ---------- What could come next: based on what they booked and what has been done ---------- */
  function ideas(d) {
    var out = [], k = d.key, t = d.tier, used = ((d.addons || "") + " " + (d.history || []).map(function (h) { return h.service + " " + (h.addons || ""); }).join(" ")).toLowerCase();
    function rate(s) { return t == null ? "from " + money(C.rates[s][0]) : (t === 6 ? "from " : "") + money(C.rates[s][t]); }
    if (k === "basic") out.push(["Detailed Standard Cleaning", "The full room-by-room checklist, in detail", rate("standard")]);
    if ((k === "basic" || k === "standard" || k === "organizing" || !k) && !/deep cleaning/.test(used)) out.push(["Deep Cleaning", "Baseboards, buildup, grout, behind and under", rate("deep")]);
    if (k !== "package") out.push(["A cleaning package", "Buy 3 or more cleanings together and choose free upgrades", "up to $" + C.packageUpgrades[C.packageUpgrades.length - 1].value + " in upgrades"]);
    if (k !== "airbnb" && k !== "package" && !d.recurring) out.push(["Regular visits", "Keep it this way: every week, 2 weeks or 4 weeks", "save " + [C.recurring.weekly, C.recurring.biweekly, C.recurring.monthly].map(function (x) { return Math.round(x * 100) + "%"; }).join(", ")]);
    var why = { oven: "Baked-on spills and grease inside the oven", fridge: "Shelves and drawers wiped out", grout: "Grout, tile and hard water, per bathroom", windows: "The inside glass throughout your home", cab: "Inside the kitchen cabinets", blinds: "Each slat wet-wiped, per window" };
    C.addons.forEach(function (a) { if (why[a.id] && used.indexOf(a.name.toLowerCase()) < 0 && out.length < 7) out.push([a.name, why[a.id], "+" + money(a.price)]); });
    if (k !== "organizing" && !/organiz/.test(used)) out.push(["Home Organizing", "Closets, kitchens, playrooms and offices", "$65 an hour"]);
    return out;
  }

  /* ---------- The packet, page by page ---------- */
  function pages(d) {
    var org = d.key === "organizing", pack = d.key === "package", R = C.referral, first = (d.name || "").trim().split(/\s+/)[0], out = [];
    var facts = [["Service", serviceName(d.key, d.service) || "We'll choose it together"]];
    if (d.size) facts.push(["Home size", d.size + (d.rooms ? " (" + d.rooms + ")" : "")]);
    if (d.date) facts.push(["Date", niceDate(d.date) + (d.time ? ", " + d.time : "")]);
    if (d.freq) facts.push(["How often", d.freq]);
    if (d.area) facts.push(["Area", d.area]);
    if (d.pets) facts.push(["Pets", d.pets]);
    if (pack && d.credit) facts.push(["Free upgrades", money(d.credit) + (d.addons ? ": " + d.addons : ", yours to choose")]);
    else if (d.addons) facts.push([pack ? "Upgrades" : "Extras", d.addons]);
    if (d.status) facts.push(["Status", d.status]);

    var plan = [];
    if (org) plan.push({ price: "$65 an hour", k: "Your rate", s: "2-hour minimum. We estimate the hours with you before you book." });
    else if (d.total || d.priceText) plan.push({ price: d.priceText || money(d.total), k: d.settled ? "Price on your booking" : "Your estimate", s: d.settled ? "If we agreed on a different flat rate with you, that one applies." : "An estimate for a home in average condition. We confirm your flat rate before we start." });
    plan.push({ rows: facts });
    if (d.lines && d.lines.length) plan.push({ h: "What makes up your price" }, { rows: d.lines.map(function (l) { return [l.t, l.v]; }), right: true });
    if (pack) plan.push({ h: "How payment works" }, { p: "Your package is paid upfront, and that is what earns the free upgrades. If you cancel, we refund what you paid less the regular price of the cleanings and package upgrades already used." });
    if (d.total && !org && !pack) plan.push({ h: "How payment works" }, { rows: [["To book: 50% deposit", (d.settled ? "" : "about ") + money(d.total / 2)], ["When the cleaning is finished", (d.settled ? "" : "about ") + money(d.total / 2)]], right: true });
    plan.push({ p: (ABOUT_SERVICE[d.key] ? ABOUT_SERVICE[d.key] + " " : "") + "We bring all supplies and equipment." });
    if (d.notes) plan.push({ h: "Your notes to us" }, { p: d.notes });
    out.push({ t: first ? first + "'s " + (org ? "Organizing Plan" : pack ? "Cleaning Package" : "Cleaning Plan") : org ? "Your Organizing Plan" : "Your Cleaning Plan", b: plan });
    if (d.photos && d.photos.length) out[0].photos = d.photos;

    if (pack && d.visits && d.visits.length) out.push({ t: "Your Visits", b: [
      { p: "Fill in each date as we set it, then keep this page as your record. Want a different cleaning next time? Tell us before the visit and we'll swap it. If the new one costs more, you pay the difference. If it costs less, the difference goes toward upgrades." },
      { rows: d.visits.map(function (v, i) { return [(i + 1) + ".  " + v, i === 0 && d.date ? niceDate(d.date) : "Date: ____________________"]; }), right: true, tight: d.visits.length > 14 }
    ] });
    out.push({ t: "About Us", pic: ILLUS.about, b: [
      { p: "We're a local team that treats your home with care. We show up when we say we will, bring everything we need and don't cut corners. We have been cleaning homes since 2017." },
      { h: "What you can count on" },
      { list: ["Bonded and insured", "Every crew member is background-checked before their first job", "Flat prices by home size, agreed before we start", "Supplies, vacuums and products included. Plant-based products add " + money(C.kit.price) + " a cleaning", "Open 7 days a week, with same-day visits often available", "Before and after photos of each room, and your sign-off before we leave"] },
      { h: "Reach us any day" },
      { rows: [["Call or text", PHONE], ["Email", MAIL], ["Website", SITE]] }
    ] });

    out.push({ t: org ? "Before We Organize" : "Before We Arrive", pic: ILLUS.prep, b: [
      { p: "None of this is required. A few minutes of prep simply gives us more time on the work that matters to you." },
      { rows: (org ? [
        ["Pick your trouble spot", "Decide which room bothers you most. We start there."],
        ["Think about keep and let go", "You make every decision. Nothing leaves your home without your OK."]
      ] : [
        ["Clear the surfaces", "Pick up clothes, toys and papers so we can reach floors and counters."],
        ["Leave out fresh linens", "Set clean sheets on the bed if you'd like it changed."]
      ]).concat([
        ["Tell us how to get in", "Share parking, gate and alarm details by phone. Please don't email codes."],
        ["Put valuables away", "Secure cash, jewelry and anything you can't replace."],
        ["Point out the delicate things", "Let us know about fragile pieces, natural stone or special finishes."],
        ["Make a plan for pets", "Tell us who we'll meet and which rooms to keep closed."],
        ["Keep your phone close", "Your photos arrive by email when we finish, and you have 15 minutes to answer."],
        ["Name your top three", "Tell us what matters most today and we'll start there."]
      ]), stack: true }
    ] });

    out.push({ t: org ? "What We Organize" : "Your Room-by-Room Checklist", b: [
      { p: org ? "Organizing is by the hour, so we begin with the rooms you choose." : "This is the checklist for every visit. Use it to walk through with us before we go." + (d.key === "deep" ? " Your deep cleaning adds detail work on baseboards, buildup and grout, and behind and under." : d.key === "move" ? " Your home will be empty, so we follow it room by room, with extra detail." : "") },
      { cols: org ? ORG : ROOMS }
    ].concat(d.addons && !org ? [{ h: "Your extras" }, { list: d.addons.split(/,\s*/) }] : []) });

    var hist = d.history || [], done = hist.filter(function (h) { return h.done; }), next = hist.filter(function (h) { return !h.done; });
    var line = function (h) { return [h.service + (h.addons ? ", with " + h.addons : ""), h.when + (h.done ? "" : " (" + h.status + ")")]; };
    var rec = [{ h: "What's been done" }];
    rec.push(done.length ? { rows: done.map(line), right: true } : { p: "Your finished visits will be listed here." });
    rec.push({ h: "What's booked" });
    rec.push(next.length ? { rows: next.map(line), right: true } : d.key ? { rows: [[serviceName(d.key, d.service) + (d.addons ? ", with " + d.addons : ""), d.date ? niceDate(d.date) : "Date to be confirmed"]], right: true } : { p: "Pick an open time at " + SITE + "/openings" });
    rec.push({ h: "What could come next" }, { rows: ideas(d).map(function (i) { return [i[0], i[1], i[2]]; }), three: true });
    rec.push({ h: "Notes for next time" }, { blank: 4 });
    out.push({ t: "Your Home Record", b: rec });

    out.push({ t: "How We Work Together", b: [
      { p: "A plain summary of our Terms of Service and Refund Policy. The full versions are at " + SITE + "/terms and /refund-policy, and they apply if anything here differs." },
      { rows: [
        ["Payment", pack ? "Packages are paid upfront by card through our secure Stripe checkout, or cash in person." : "50% deposit to book and 50% when we finish. Pay by card through our secure Stripe checkout, or cash in person."],
        ["ID check and door codes", "We check every client's ID before a visit is approved. Once approved, you get two door codes: your cleaner says one, you answer with the other."],
        ["Changing your date", pack ? "Move a visit at least 24 hours ahead and nothing is charged. Inside 24 hours, or if we can't get in, we may keep 50% of that visit's price. Unused cleanings do not expire." : "Cancel or move your visit at least 24 hours ahead and your deposit is refunded or moved to the new date. Inside 24 hours, or if we can't get in, we may keep the deposit to cover the crew's reserved time."],
        ["Price changes", "If your home needs more time than planned, we agree on the new price with you before we start."],
        ["Your sign-off", "When we finish, we email you before and after photos of each room. You have 15 minutes to approve the work or ask for a fix. If we don't hear from you, the visit closes and the photos are the record."],
        ["If we missed something", "We correct it one time at no charge, during the same visit, while your cleaner is there. We don't return after the visit. Completed cleanings are not refunded."],
        ["Your photos", "Room photos are the record of the job. We erase them after 180 days. We use them in advertising only with your separate written permission."],
        ["Damage", "Tell us within 24 hours of the visit so we can inspect it. We carry liability insurance."],
        ["What needs a specialist", "Biohazards, mold, infestations, ladder work above two stories, and moving items over about 35 pounds."]
      ], stack: true },
      { p: "Nothing here takes away rights you have under Colorado or federal law." }
    ] });

    out.push({ t: "Refer a Friend", b: [
      { p: "Tell a friend about Lavender House Cleaning. When they book and pay for a cleaning or a package, your next cleaning gets free upgrades." },
      { levels: R.levels },
      { h: "Have a package? You get more" },
      { p: "Clients with a cleaning package get an extra " + money(R.packageBonus) + " in free upgrades when a referral books and pays." },
      { h: "Pick your upgrades" },
      { rows: C.addons.map(function (a) { return [a.name + (a.note ? " (" + a.note + ")" : ""), money(a.price) + " value"]; }), right: true, tight: true },
      { h: "How it works" },
      { list: ["Your friend gives us your name when they book", "They book and pay, as a new client", "We confirm your upgrades, and you choose them before your next cleaning"] },
      { p: "Want something bigger? Pay only the difference. Upgrades are extra cleaning, not cash or money off. Each level is earned once. Full details are at " + SITE + "/refer." }
    ] });

    var t = d.tier;
    out.push({ t: "Services and Extras", b: [
      { h: t == null ? "Cleaning, starting at" : "Cleaning for your home (" + C.sizeTiers[t] + ")" },
      { rows: Object.keys(C.serviceNames).map(function (k) { return [C.serviceNames[k], (t === 6 ? "from " : "") + money(C.rates[k][t == null ? 0 : t])]; }), right: true, tight: true },
      { h: "Products" }, { rows: [["Regular products", "Included"], ["Plant-based products, each cleaning", "+" + money(C.kit.price)]], right: true, tight: true },
      { h: "Extras you can add" },
      { rows: C.addons.map(function (a) { return [a.name + (a.note ? " (" + a.note + ")" : ""), "+" + money(a.price)]; }), right: true, tight: true },
      { h: "Packages" }, { rows: C.packageUpgrades.map(function (l) { return [l.cleanings + " or more cleanings, paid upfront", money(l.value) + " in free upgrades"]; }), right: true, tight: true },
      { h: "Organizing" }, { rows: [["Closets, kitchens, playrooms and offices", "$65 an hour, 2-hour minimum"]], right: true },
      { p: "Prices are current as of " + new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) + ". Book your next visit at " + SITE + " or call or text " + PHONE + "." }
    ] });
    return out;
  }
  var ILLUS = { about: ["photos/cream-kitchen-after.jpg", "Illustration of a bright, clean kitchen"], prep: ["photos/mountain-kitchen-after.jpg", "Illustration of a clean kitchen with a mountain view"] };
  function coverPic(d) { return d.key === "organizing" ? ["photos/walk-in-closet-after.jpg", "Illustration of a neatly organized closet"] : ["photos/penthouse-bedroom-after.jpg", "Illustration of a spotless bedroom with a mountain view"]; }
  function cover(d) {
    var o = [];
    if (d.key) o.push(serviceName(d.key, d.service));
    if (d.date) o.push(niceDate(d.date));
    if (d.id) o.push("Estimate " + d.id);
    return o;
  }

  /* ---------- On screen ---------- */
  function html(d) {
    var c = '<section class="pk pk-cover"><img class="pk-photo" src="' + coverPic(d)[0] + '" alt="' + coverPic(d)[1] + '" width="1200" height="800"><div class="pk-in"><img class="pk-logo" src="brand/logo-760.webp" alt="Lavender House Cleaning" width="150" height="150"><h2>Your ' + (d.key === "organizing" ? "Organizing" : "Cleaning") + ' Packet</h2>' +
      (d.name ? '<p class="pk-for">Prepared for ' + esc(d.name) + "</p>" : "") + cover(d).map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") + '<p class="note">Rooms shown are illustrations.</p></div></section>';
    return c + pages(d).map(function (g) {
      return '<section class="pk"><h2>' + esc(g.t) + "</h2>" + g.b.map(block).join("") + (g.pic ? '<img class="pk-band" src="' + g.pic[0] + '" alt="' + g.pic[1] + '" width="1200" height="600" loading="lazy">' : "") + (g.photos ? '<h3>Your photos</h3><div class="pk-photos">' + g.photos.map(function (p, i) { return '<img src="' + p.data + '" alt="Your photo ' + (i + 1) + '">'; }).join("") + "</div>" : "") + "</section>";
    }).join("");
    function block(b) {
      if (b.price) return '<div class="pk-price"><span>' + esc(b.k) + "</span><b>" + esc(b.price) + "</b><p>" + esc(b.s) + "</p></div>";
      if (b.h) return "<h3>" + esc(b.h) + "</h3>";
      if (b.p) return "<p>" + esc(b.p) + "</p>";
      if (b.levels) return '<ul class="ref-lv">' + b.levels.map(function (l) { return "<li><b>" + money(l.value) + "</b><span>" + l.friends + (l.friends > 1 ? " friends" : " friend") + "</span></li>"; }).join("") + "</ul>";
      if (b.list) return '<ul class="check-list">' + b.list.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      if (b.cols) return '<div class="pk-cols">' + b.cols.map(function (x) { return "<div><h3>" + esc(x.h) + "</h3><ul>" + x.items.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul></div>"; }).join("") + "</div>";
      if (b.blank) return '<div class="pk-blank" aria-hidden="true">' + new Array(b.blank + 1).join("<i></i>") + "</div>";
      if (b.rows) return '<dl class="pk-rows' + (b.right ? " right" : "") + (b.three ? " three" : "") + (b.stack ? " stack" : "") + '">' + b.rows.map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt>" + r.slice(1).map(function (x) { return "<dd>" + esc(x) + "</dd>"; }).join("") + "</div>"; }).join("") + "</dl>";
      return "";
    }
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
  function loadImg(src, w, h, type) {
    return new Promise(function (res) {
      var i = new Image(); i.onload = function () {
        var c = document.createElement("canvas"), k = Math.max(w / i.width, h / i.height); c.width = w; c.height = h;
        c.getContext("2d").drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k);
        try { res(c.toDataURL(type, .85)); } catch (e) { res(null); }
      }; i.onerror = function () { res(null); }; i.src = src;
    });
  }
  function loadFont(n) {
    return fetch("assets/fonts/jost-" + n + ".ttf").then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) {
      var u = new Uint8Array(b), s = ""; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s);
    });
  }
  function pdf(d) {
    return Promise.all([loadJsPdf(), loadImg(coverPic(d)[0], 1104, 700, "image/jpeg"), loadImg("brand/logo-760.webp", 460, 460, "image/png"), loadFont("light"), loadFont("regular"), loadFont("medium"), loadImg(ILLUS.about[0], 1008, 520, "image/jpeg"), loadImg(ILLUS.prep[0], 1008, 520, "image/jpeg"), loadImg("assets/opal-panel.jpg", 1008, 192, "image/jpeg")]).then(function (r) {
      var doc = new r[0]({ unit: "pt", format: "letter", compress: true }), W = 612, H = 792, M = 54, y = 0, title = "";
      var INK = [74, 66, 96], BODY = [94, 87, 116], LAV = [132, 80, 176], SOFT = [245, 238, 251], LINE = [205, 191, 224];
      ["light", "regular", "medium"].forEach(function (n, i) { doc.addFileToVFS(n + ".ttf", r[3 + i]); doc.addFont(n + ".ttf", "J" + n, "normal"); });
      doc.setProperties({ title: "Your Cleaning Packet - Lavender House Cleaning", author: "Lavender House Cleaning" });
      function f(n, s, c) { doc.setFont("J" + n, "normal"); doc.setFontSize(s); doc.setTextColor.apply(doc, c || INK); }
      // Letters the font does not have (rare in names) would print as boxes, so they are simplified first.
      function clean(t) { return String(t).normalize("NFC").replace(/[\u2010-\u2012]/g, "-").replace(/\u2192/g, "to").replace(/[^\x20-\x7e\xa0-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2212\u2026]/g, function (c) { var b = c.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return /^[\x20-\x7e]+$/.test(b) ? b : ""; }); }
      function wrap(t, w) { return doc.splitTextToSize(clean(t), w); }
      function put(t, x, yy, o) { doc.text(typeof t === "string" ? clean(t) : t, x, yy, o || {}); }
      function rule(yy, c, w, x1, x2) { doc.setDrawColor.apply(doc, c || INK); doc.setLineWidth(w || 1.2); doc.line(x1 || M, yy, x2 || W - M, yy); }
      function diamond(x, yy, s) { doc.setFillColor.apply(doc, LAV); doc.lines([[s, s], [-s, s], [-s, -s]], x, yy - s, [1, 1], "F", true); }
      // cover
      if (r[1]) doc.addImage(r[1], "JPEG", 30, 30, W - 60, 350);
      doc.setDrawColor.apply(doc, INK); doc.setLineWidth(4); doc.rect(30, 30, W - 60, H - 60); doc.line(30, 380, W - 30, 380);
      if (r[2]) { doc.setFillColor(255, 255, 255); doc.circle(M + 84, 384, 80, "F"); doc.addImage(r[2], "PNG", M + 8, 308, 152, 152); }
      f("light", 46); put("Your " + (d.key === "organizing" ? "Organizing" : "Cleaning"), M, 534); put("Packet", M, 580);
      y = 616; if (d.name) { f("regular", 19, LAV); wrap("Prepared for " + d.name, W - 2 * M).slice(0, 2).forEach(function (l) { put(l, M, y); y += 23; }); }
      f("regular", 13, BODY); cover(d).forEach(function (l) { put(l, M, y); y += 18; });
      f("regular", 10.5, BODY); put(PHONE + "   " + SITE, M, H - 52); put("Rooms shown are illustrations", W - M, H - 52, { align: "right" });

      function newPage(t) {
        doc.addPage(); f("medium", 10.5, LAV); put("LAVENDER HOUSE CLEANING", M, 46);
        if (d.name) { f("regular", 10.5, BODY); put(wrap(d.name, 220)[0], W - M, 46, { align: "right" }); }
        rule(56, INK, 1.2); y = 104;
        if (t) { title = t; var s = 34; f("light", s); while (doc.getTextWidth(clean(t)) > W - 2 * M && s > 18) { s -= 2; doc.setFontSize(s); } put(t, M, y); y += 32; } else { f("light", 20); put(title + ", continued", M, 88); y = 116; }
      }
      function room(h) { if (y + h > H - 62) newPage(); }
      pages(d).forEach(function (g) {
        newPage(g.t);
        g.b.forEach(function (b, bi) {
          if (b.price) { doc.setFillColor.apply(doc, INK); doc.rect(M, y - 8, W - 2 * M, 92, "F"); f("regular", 11.5, [255, 255, 255]); put(b.k, M + 20, y + 14); f("light", 32, [255, 255, 255]); put(b.price, M + 20, y + 47); f("regular", 11, [255, 255, 255]); put(b.s, M + 20, y + 69); y += 112; }
          else if (b.levels) { var bw = (W - 2 * M) / b.levels.length; doc.setFillColor(243, 236, 249); doc.rect(M, y - 4, W - 2 * M, 96, "F"); if (r[8]) doc.addImage(r[8], "JPEG", M, y - 4, W - 2 * M, 96); b.levels.forEach(function (l, i) { f("light", 38, [122, 69, 166]); put(money(l.value), M + 22 + i * bw, y + 42); f("medium", 13); put(l.friends + (l.friends > 1 ? " friends" : " friend"), M + 22 + i * bw, y + 66); }); y += 116; }
          else if (b.h) { room(64); y += bi ? 12 : 0; f("medium", 14); put(b.h, M, y); y += 9; if (!(g.b[bi + 1] || {}).rows) y += 11; }
          else if (b.p) { f("regular", 11.5, BODY); var PL = wrap(b.p, W - 2 * M); room(PL.length * 16); f("regular", 11.5, BODY); PL.forEach(function (l) { put(l, M, y); y += 16; }); y += 8; }
          else if (b.list) { b.list.forEach(function (t) { f("regular", 11.5); var L = wrap(t, W - 2 * M - 20); room(L.length * 16 + 4); f("regular", 11.5); diamond(M + 5, y - 4, 4); L.forEach(function (l) { put(l, M + 20, y); y += 16; }); y += 4; }); y += 4; }
          else if (b.cols) {
            var cw = (W - 2 * M - 28) / 2;
            for (var i = 0; i < b.cols.length; i += 2) {
              var hs = b.cols.slice(i, i + 2).map(function (c) { f("regular", 11); return 30 + c.items.reduce(function (s, t) { return s + wrap(t, cw - 18).length * 14 + 5; }, 0); });
              room(Math.max.apply(null, hs)); var y0 = y;
              b.cols.slice(i, i + 2).forEach(function (c, j) {
                var x = M + j * (cw + 28), yy = y0; rule(yy - 10, INK, 1.2, x, x + cw); f("medium", 13.5); put(c.h, x, yy + 9); yy += 30;
                c.items.forEach(function (t) { f("regular", 11, BODY); doc.setDrawColor.apply(doc, INK); doc.setLineWidth(.9); doc.rect(x, yy - 8, 8.5, 8.5); wrap(t, cw - 18).forEach(function (l) { put(l, x + 18, yy); yy += 14; }); yy += 5; });
              });
              y = y0 + Math.max.apply(null, hs) + 16;
            }
          }
          else if (b.blank) { for (var n = 0; n < b.blank; n++) { room(26); y += 24; rule(y, LINE, 1); } y += 14; }
          else if (b.rows) {
            var top = true;
            b.rows.forEach(function (q) {
              var A, B, D, lw = b.right ? 300 : b.three ? 150 : b.stack ? 142 : 130, gap = 14, h;
              f("medium", 11.5); A = wrap(q[0], lw); f("regular", 11.5);
              if (b.three) { D = wrap(q[2], 110); B = wrap(q[1], W - 2 * M - lw - 110 - 2 * gap); } else B = wrap(q[1], W - 2 * M - lw - gap);
              h = Math.max(A.length, B.length, D ? D.length : 0) * 15 + (b.tight ? 3 : 9); room(h + 4);
              if (top) { rule(y, INK, 1.2); top = false; }
              var yy = y + (b.tight ? 13 : 16);
              f(b.right ? "regular" : "medium", 11.5); A.forEach(function (l, i) { put(l, M, yy + i * 15); });
              f(b.right ? "medium" : "regular", 11.5, b.right ? INK : BODY); B.forEach(function (l, i) { b.right ? put(l, W - M, yy + i * 15, { align: "right" }) : put(l, M + lw + gap, yy + i * 15); });
              if (D) { f("medium", 11.5); D.forEach(function (l, i) { put(l, W - M, yy + i * 15, { align: "right" }); }); }
              y += h; rule(y, LINE, .8);
            });
            y += 18;
          }
        });
        var pic = g.pic && r[g.pic === ILLUS.about ? 6 : 7];
        if (pic && y + 268 < H - 56) { doc.addImage(pic, "JPEG", M, H - 62 - 260, W - 2 * M, 260); doc.setDrawColor.apply(doc, INK); doc.setLineWidth(1.2); doc.rect(M, H - 62 - 260, W - 2 * M, 260); }
        if (g.photos) {
          newPage("Your Photos"); var pw = (W - 2 * M - 14) / 2, ph = 190;
          g.photos.slice(0, 6).forEach(function (p, i) { var k = Math.min(pw / p.w, ph / p.h), iw = p.w * k, ih = p.h * k, cx = M + (i % 2) * (pw + 14), cy = y - 8 + Math.floor(i / 2) * (ph + 14); doc.addImage(p.data, "JPEG", cx + (pw - iw) / 2, cy + (ph - ih) / 2, iw, ih); });
        }
      });
      var n = doc.getNumberOfPages();
      for (var i = 2; i <= n; i++) { doc.setPage(i); rule(H - 46, LINE, .8); f("regular", 10, BODY); put("Questions? Call or text " + PHONE, M, H - 31); put(i + " of " + n, W - M, H - 31, { align: "right" }); }
      doc.save("Lavender-House-Cleaning-Packet" + (d.name ? "-" + d.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") : "") + ".pdf");
      return doc;
    });
  }

  /* ---------- Turn a saved booking into packet details ---------- */
  function fromBooking(b, all) {
    var n = b.notes || "", m = /Requested open slot: \w+ (\d{4}-\d{2}-\d{2}) · \w+ \(([^)]+)\)/.exec(n), p = /Preferred date: (\d{4}-\d{2}-\d{2})/.exec(n), own = /\nNotes: ([\s\S]*?)(?=\nSMS opt-in|\nReferred by|\nSource|$)/.exec(n), fr = /Frequency: ([^\n]+)/.exec(n), pe = /Pets: (Yes|No)/.exec(n), sz = /Size: ((?:Studio|\d\+? bed)(?:, \d\+? bath)?)/.exec(n), LABEL = { PENDING: "Requested, not yet confirmed", CONFIRMED: "Confirmed", COMPLETED: "Finished" };
    var ds = function (x) { var a = /Requested open slot: \w+ (\d{4}-\d{2}-\d{2})/.exec(x.notes || "") || /Preferred date: (\d{4}-\d{2}-\d{2})/.exec(x.notes || ""); var q = new Date(a ? a[1] + "T12:00:00" : x.createdAt); return (a ? "" : "Booked ") + q.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };
    var inc = /\nIncludes: ([^\n]+)/.exec(n), earned = /Free upgrades earned: \$(\d+)/.exec(n), visits = [];
    if (inc) inc[1].split(", ").forEach(function (x) { var q = /^(\d+) \u00d7 (.+)$/.exec(x); for (var i = 0; q && i < Math.min(+q[1], 30); i++) visits.push(q[2]); });
    return {
      visits: visits, credit: earned ? +earned[1] : 0,
      name: b.name, key: serviceKey(b.service), service: (b.service || "").replace(/^Package: /, ""), size: b.homeSize, tier: tierOf(b.homeSize), rooms: sz ? sz[1] : "",
      total: b.totalPrice || null, settled: b.status === "CONFIRMED" || b.status === "COMPLETED", date: m ? m[1] : p ? p[1] : "", time: m ? m[2] : "", area: (b.area || "").replace(/ \((nearby|coming-soon) area\)/, ""),
      addons: b.addons && b.addons !== "None" ? b.addons : "", freq: fr && fr[1] !== "—" ? fr[1] : "", recurring: !!(fr && /week/i.test(fr[1])), pets: pe ? pe[1] : "", notes: own ? own[1].trim() : "", status: LABEL[b.status] || "",
      history: (all || [b]).filter(function (x) { return x.status !== "CANCELLED"; }).map(function (x) { return { service: serviceName(serviceKey(x.service), (x.service || "").replace(/^Package: /, "")), addons: x.addons && x.addons !== "None" ? x.addons : "", when: ds(x), done: x.status === "COMPLETED", status: x.status === "CONFIRMED" ? "confirmed" : "requested" }; })
    };
  }
  window.LH_PACKET = {
    html: html, pdf: pdf, fromBooking: fromBooking, serviceKey: serviceKey, tierOf: tierOf, money: money,
    // Kept in this browser tab only (sessionStorage), like the estimate answers. Photos and addresses are never kept.
    save: function (d) { try { var k = {}; Object.keys(d).forEach(function (x) { if (x !== "photos") k[x] = d[x]; }); sessionStorage.setItem("lh_pack", JSON.stringify(k)); } catch (e) {} },
    load: function () { try { return JSON.parse(sessionStorage.getItem("lh_pack") || "null"); } catch (e) { return null; } }
  };
})();
