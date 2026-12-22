/* ============================================================
   FLOOR PLAN BUILDER (homepage)
   Draws a simple plan from bedrooms, bathrooms and levels, asks a few
   questions per room, and hands everything to the Instant Estimate.
   Prices come from features-config.js. The plan is a sketch, not a
   survey, and nothing is sent until the customer sends the estimate.
   ============================================================ */
(function () {
  "use strict";
  var C = window.LH_CONFIG, root = document.getElementById("floorPlan");
  if (!C || !root) return;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function addon(id) { return C.addons.filter(function (a) { return a.id === id; })[0] || null; }

  var BATHS = ["1", "1.5", "2", "2.5", "3", "4"];
  var st = { beds: 3, baths: 2, levels: 1, level: 1, tier: null, service: "standard", extra: { dining: false, office: false, laundry: false, closet: true }, room: "kitchen", ans: {} };

  // Kept in this browser tab only, so "Change it" brings the plan back.
  try { var old = JSON.parse(sessionStorage.getItem("lh_fp") || "null"); if (old) Object.keys(st).forEach(function (k) { if (k in old) st[k] = old[k]; }); if (old && old.pets) st.pets = old.pets; } catch (e) {}

  /* art: furniture lines in a small viewBox. floor: tint. ask: questions.
     A question with "add" uses the price of that add-on; the rest are notes for the crew. */
  var FLOOR = { t: "What kind of floor?", o: ["Carpet", "Hard floor", "Both"] };
  var BLINDS = { t: "Blinds to wet-wipe, by window", add: "blinds", count: 8 };
  var TYPES = {
    living: { w: 3, name: "Living Room", tint: "#f5eefb", img: "hero.jpg", work: "Floors mopped, surfaces dusted", box: "0 0 160 100", art: "M20 8H140V46H20Z M20 20H34V46 M126 46V20H140 M34 20H126 M80 20V46 M52 64H108V92H52Z", ask: [FLOOR, { t: "Pets at home?", o: ["Yes", "No"], pets: true }, { t: "Heavy pet hair", add: "pethair" }, { t: "Interior windows", add: "windows" }, BLINDS] },
    studio: { w: 3.6, name: "Studio", tint: "#f5eefb", img: "eclectic-loft-after.jpg", work: "Living and sleeping space, top to bottom", box: "0 0 170 100", art: "M8 8H78V92H8Z M14 14H40V32H14Z M46 14H72V32H46Z M8 42H78 M104 20H162V52H104Z M104 28H162", ask: [FLOOR, { t: "Pets at home?", o: ["Yes", "No"], pets: true }, { t: "Change the bed linens", add: "linens" }, { t: "Interior windows", add: "windows" }, BLINDS] },
    kitchen: { w: 2.3, name: "Kitchen", tint: "#faf6ec", img: "modern-kitchen-after.jpg", work: "Degreased, polished, floors mopped", box: "0 0 160 100", art: "M4 4H156V28H4Z M56 4V28 M96 4V28 M68 10A6 6 0 1 1 68 22A6 6 0 1 1 68 10Z M84 10A6 6 0 1 1 84 22A6 6 0 1 1 84 10Z M112 9H140V23H112Z M30 54H130V80H30Z", ask: [{ t: "Clean inside the oven", add: "oven" }, { t: "Clean inside the fridge", add: "fridge" }, { t: "Clean inside the cabinets", add: "cab" }, { t: "Wash the dishes", add: "dishes" }] },
    dining: { w: 1.5, name: "Dining", tint: "#ffffff", img: "classic-dining-after.jpg", work: "Table and chairs wiped, floors mopped", box: "0 0 100 100", art: "M26 30H74V70H26Z M38 14H62V26H38Z M38 74H62V86H38Z M10 40H22V60H10Z M78 40H90V60H78Z", ask: [FLOOR] },
    bed: { w: 2, name: "Bedroom", tint: "#ffffff", img: "penthouse-bedroom-after.jpg", work: "Beds made, full dusting", box: "0 0 110 100", art: "M20 6H90V94H20Z M27 13H52V31H27Z M58 13H83V31H58Z M20 42H90 M20 54H90 M4 6H16V20H4Z M94 6H106V20H94Z", ask: [FLOOR, { t: "Change the bed linens", add: "linens" }, BLINDS] },
    bath: { w: 1.25, name: "Bath", tint: "#f5eefb", img: "primary-bath-after.jpg", work: "Tubs, glass and tile detailed", box: "0 0 70 100", art: "M4 4H40V70H4Z M22 10C32 10 34 20 34 38C34 56 32 64 22 64C12 64 10 56 10 38C10 20 12 10 22 10Z M50 6H66V16H50Z M58 18C65 18 67 24 67 30C67 37 63 41 58 41C53 41 49 37 49 30C49 24 51 18 58 18Z M34 78H66V96H34Z M50 82A5 5 0 1 1 50 92A5 5 0 1 1 50 82Z", ask: [{ t: "What do we clean?", o: ["Tub", "Walk-in shower", "Both"] }, { t: "Deep scrub grout, tile and hard water", add: "grout" }] },
    half: { w: 1, name: "Half Bath", tint: "#f5eefb", img: "primary-bath-after.jpg", work: "Sink, mirror and toilet detailed", box: "0 0 60 90", art: "M20 6H40V18H20Z M30 20C39 20 42 28 42 35C42 43 37 48 30 48C23 48 18 43 18 35C18 28 21 20 30 20Z M12 62H48V84H12Z M30 67A6 6 0 1 1 30 79A6 6 0 1 1 30 67Z", ask: [{ t: "Deep scrub tile and hard water", add: "grout" }] },
    closet: { w: .95, name: "Closet", tint: "#faf6ec", img: "walk-in-closet-after.jpg", work: "Shelves dusted, floors done", box: "0 0 50 100", art: "M26 4H46V96H26Z M26 20H46 M26 36H46 M26 52H46 M26 68H46 M26 84H46 M4 4H18V20H4Z", ask: [FLOOR] },
    laundry: { w: 1.1, name: "Laundry", tint: "#ffffff", img: "", work: "Machines wiped down, floors mopped", box: "0 0 90 50", art: "M4 4H42V46H4Z M48 4H86V46H48Z M23 13A12 12 0 1 1 23 37A12 12 0 1 1 23 13Z M67 13A12 12 0 1 1 67 37A12 12 0 1 1 67 13Z", ask: [{ t: "Loads to wash, dry and fold", add: "laundry", count: 4 }] },
    office: { w: 1.6, name: "Office", tint: "#faf6ec", img: "eclectic-loft-after.jpg", work: "Desk dusted, floors done", box: "0 0 100 90", art: "M8 8H92V36H8Z M38 14H62V24H38Z M50 46A14 14 0 1 1 50 74A14 14 0 1 1 50 46Z", ask: [FLOOR] },
    stairs: { w: .7 }, hall: { w: .55 }
  };

  /* ---------- Which rooms sit on which level ---------- */
  function rooms(level) {
    var L = st.levels, b = st.beds, full = Math.floor(st.baths), half = st.baths % 1 > 0, out = { pub: [], priv: [] }, i;
    function push(list, type, n, many) { list.push({ id: type + (n || ""), type: type, name: TYPES[type].name + (many ? " " + n : "") }); }
    if (level === 1) {
      push(out.pub, b === 0 ? "studio" : "living"); push(out.pub, "kitchen"); if (st.extra.dining) push(out.pub, "dining");
      if (st.extra.office) push(out.priv, "office");
      if (st.extra.laundry) push(out.priv, "laundry");
      if (half) push(out.priv, "half");
    }
    var beds = [], baths = [];
    for (i = 1; i <= b; i++) if (L === 1 || (L === 2 && level === 2) || (L === 3 && level === (i <= Math.ceil(b / 2) ? 2 : 3))) beds.push(i);
    for (i = 1; i <= full; i++) if (L === 1 || (L === 2 && level === 2) || (L === 3 && level === (i % 2 ? 2 : 3))) baths.push(i);
    while (beds.length || baths.length) {
      if (beds.length) push(out.priv, "bed", beds.shift(), b > 1);
      if (baths.length) push(out.priv, "bath", baths.shift(), full > 1);
      if (level === (L === 1 ? 1 : 2) && st.extra.closet && b > 0 && !out.closet) { push(out.priv, "closet"); out.closet = true; }
    }
    if (L > 1) out.priv.push({ id: "stairs", type: "stairs" });
    return out;
  }

  /* ---------- Lay the rooms out in rows, with a hall between bedroom rows ---------- */
  function layout(level) {
    var r = rooms(level), n = r.priv.length, rows = [], per = n <= 4 ? n : n <= 8 ? Math.ceil(n / 2) : Math.ceil(n / 3), i, y = 0, cells = [], halls = [];
    if (r.pub.length) rows.push({ k: "pub", items: r.pub, h: 210 });
    var chunks = []; for (i = 0; i < n; i += per) chunks.push(r.priv.slice(i, i + per));
    chunks.forEach(function (c, k) {
      if (k > 0) rows.push({ k: "hall", h: 46 });
      if (k === 0 && chunks.length > 1 && r.pub.length) c = c.concat([{ id: "hall", type: "hall" }]);
      rows.push({ k: "priv", items: c, h: 180, below: k === 0 && chunks.length > 1 });
    });
    rows.forEach(function (row) {
      if (row.k === "hall") { halls.push({ y: y, h: row.h }); y += row.h; return; }
      var tot = row.items.reduce(function (s, it) { return s + TYPES[it.type].w; }, 0), x = 0;
      row.items.forEach(function (it, j) { var w = TYPES[it.type].w / tot * 600; cells.push({ it: it, x: x, y: y, w: w, h: row.h, row: row, first: j === 0, last: j === row.items.length - 1 }); x += w; });
      y += row.h;
    });
    return { cells: cells, h: y };
  }

  /* ---------- Draw ---------- */
  var plan = $("fpPlan"), walls = document.createElementNS("http://www.w3.org/2000/svg", "svg"), nodes = {};
  walls.setAttribute("class", "fp-walls"); walls.setAttribute("aria-hidden", "true"); plan.appendChild(walls);

  function drawWalls(L) {
    var ink = "", gap = "", door = "", glass = "";
    L.cells.forEach(function (c) {
      var x = c.x, y = c.y, r = x + c.w, b = y + c.h, d = Math.min(40, c.w * .5), dx = x + Math.min(16, c.w * .2);
      if (c.it.type === "hall") {
        ink += "M" + x + " " + y + "V" + b + "M" + r + " " + y + "V" + b; gap += "M" + (x + 5) + " " + y + "H" + (r - 5) + "M" + (x + 5) + " " + b + "H" + (r - 5); return;
      }
      ink += "M" + x + " " + y + "H" + r + "V" + b + "H" + x + "Z";
      if (c.row.k === "pub") {
        if (!c.first) gap += "M" + x + " " + (y + 60) + "V" + (y + 125);
        else { gap += "M0 " + (y + 118) + "V" + (y + 160); door += "M0 " + (y + 118) + "H42A42 42 0 0 1 0 " + (y + 160); }
        glass += "M" + (x + c.w * .22) + " " + y + "H" + (x + c.w * .78);
      } else if (c.it.type !== "stairs") {
        if (c.row.below) { d = Math.min(d, c.w * .34); dx = r - 8; gap += "M" + (dx - d) + " " + b + "H" + dx; door += "M" + dx + " " + b + "V" + (b - d) + "A" + d + " " + d + " 0 0 0 " + (dx - d) + " " + b; }
        else { gap += "M" + dx + " " + y + "H" + (dx + d); door += "M" + dx + " " + y + "V" + (y + d) + "A" + d + " " + d + " 0 0 0 " + (dx + d) + " " + y; }
        if (Math.abs(b - L.h) < 1) glass += "M" + (x + c.w * .25) + " " + b + "H" + (x + c.w * .75);
      }
    });
    walls.setAttribute("viewBox", "0 0 600 " + L.h);
    walls.innerHTML = ["#4a4260;4;" + ink + "M0 0H600V" + L.h + "H0Z", "#ffffff;6;" + gap, "#995ec9;1.6;" + door, "#ffffff;1.6;" + glass].map(function (s) {
      var p = s.split(";"); return '<path fill="none" stroke="' + p[0] + '" stroke-width="' + p[1] + '" vector-effect="non-scaling-stroke" d="' + p[2] + '"></path>';
    }).join("");
  }

  function makeNode(it) {
    var T = TYPES[it.type], n;
    if (it.type === "stairs") { n = el("div", "fp-room fp-stairs"); n.setAttribute("aria-hidden", "true"); return n; }
    n = el("button", "fp-room"); n.type = "button"; n.style.backgroundColor = T.tint;
    n.innerHTML = '<svg viewBox="' + T.box + '" aria-hidden="true"><path fill="#fff" stroke="#b085d8" stroke-width="1.6" vector-effect="non-scaling-stroke" d="' + T.art + '"></path></svg>';
    n.appendChild(el("span"));
    n.addEventListener("click", function () { st.room = it.id; draw(); ask(); });
    return n;
  }

  function roomTotal(id) {
    var a = st.ans[id] || {}, t = 0;
    Object.keys(a).forEach(function (k) { if (k.indexOf("add:") === 0) t += (addon(k.slice(4)) || { price: 0 }).price * a[k]; });
    return t;
  }

  function draw() {
    st.level = Math.min(st.level, st.levels);
    var L = layout(st.level), live = {}, ids = L.cells.map(function (c) { return c.it.id; });
    if (ids.indexOf(st.room) < 0) st.room = L.cells.filter(function (c) { return c.it.name; })[0].it.id;
    plan.style.aspectRatio = "600 / " + L.h;
    L.cells.forEach(function (c) {
      if (c.it.type === "hall") return;
      var n = nodes[c.it.id] || (nodes[c.it.id] = makeNode(c.it)); live[c.it.id] = 1;
      n.style.left = c.x / 6 + "%"; n.style.width = c.w / 6 + "%"; n.style.top = c.y / L.h * 100 + "%"; n.style.height = c.h / L.h * 100 + "%";
      if (n.parentNode !== plan || c.it.type !== "stairs") plan.insertBefore(n, walls);
      if (!c.it.name) return;
      var on = c.it.id === st.room, T = TYPES[c.it.type], tot = roomTotal(c.it.id), pic = n.querySelector("img");
      n.setAttribute("aria-pressed", on ? "true" : "false");
      n.lastChild.textContent = c.it.name + (tot ? " +" + money(tot) : "");
      if (on && T.img && !pic) { pic = el("img"); pic.alt = ""; pic.src = "photos/" + T.img; n.insertBefore(pic, n.lastChild); }
      if (!on && pic) pic.remove();
    });
    Object.keys(nodes).forEach(function (id) { if (!live[id] && nodes[id].parentNode) nodes[id].remove(); });
    drawWalls(L);
    var lv = $("fpLevels"); lv.hidden = st.levels < 2; lv.textContent = "";
    for (var i = 1; i <= st.levels && st.levels > 1; i++) (function (i) {
      var b = el("button", "", "Level " + i); b.type = "button"; b.setAttribute("aria-pressed", i === st.level ? "true" : "false");
      b.addEventListener("click", function () { st.level = i; draw(); ask(); lv.children[i - 1].focus(); }); lv.appendChild(b);
    })(i);
    price();
  }

  /* ---------- Questions for the chosen room ---------- */
  function current() { return layout(st.level).cells.filter(function (c) { return c.it.id === st.room; })[0].it; }
  function ask() {
    var it = current(), T = TYPES[it.type], box = $("fpAsk"), a = st.ans[it.id] || (st.ans[it.id] = {});
    box.textContent = "";
    box.appendChild(el("h2", "", it.name)); box.appendChild(el("p", "", T.work));
    T.ask.forEach(function (q) {
      var ad = q.add && addon(q.add); if (q.add && !ad) return;
      var row = el("div", "fp-q"), lab = el("span", "", q.t + " "), ctl;
      row.setAttribute("role", "group"); row.setAttribute("aria-label", q.t + (ad ? ", " + money(ad.price) + (q.count ? " each" : "") : ""));
      if (ad) lab.appendChild(el("em", "", "+" + money(ad.price) + (q.count ? " each" : "")));
      row.appendChild(lab);
      if (q.count) {
        ctl = stepper(q.t, function () { return a["add:" + q.add] || 0; }, function (d) { set("add:" + q.add, Math.max(0, Math.min(q.count, (a["add:" + q.add] || 0) + d))); }, function () { return [0, q.count]; });
      } else {
        ctl = el("div", "chips");
        (ad ? ["Yes", "No"] : q.o).forEach(function (o) {
          var b = el("button", "chip", o), key = ad ? "add:" + q.add : q.t, val = ad ? (o === "Yes" ? 1 : 0) : o; b.type = "button";
          function paint() { b.setAttribute("aria-pressed", (ad ? (key in a ? a[key] === val : false) : a[key] === val) ? "true" : "false"); }
          b.addEventListener("click", function () { set(key, val); if (q.pets) st.pets = o === "Yes" ? "yes" : "no"; [].forEach.call(ctl.children, function (x) { x.paint(); }); });
          b.paint = paint; paint(); ctl.appendChild(b);
        });
      }
      row.appendChild(ctl); box.appendChild(row);
    });
    function set(k, v) { a[k] = v; draw(); }
  }
  function stepper(name, get, bump, range) {
    var w = el("div", "fp-step"), m = el("button", "", "−"), o = el("output"), p = el("button", "", "+");
    m.type = p.type = "button"; m.setAttribute("aria-label", "Fewer: " + name); p.setAttribute("aria-label", "More: " + name); o.setAttribute("aria-live", "polite");
    w.paint = function () { var v = get(), r = range(); o.textContent = v; m.disabled = +v <= r[0]; p.disabled = +v >= r[1]; };
    m.addEventListener("click", function () { bump(-1); w.paint(); if (m.disabled) p.focus(); }); p.addEventListener("click", function () { bump(1); w.paint(); if (p.disabled) m.focus(); });
    w.appendChild(m); w.appendChild(o); w.appendChild(p); w.paint(); return w;
  }

  /* ---------- Size and price: same tiers and rules as the Instant Estimate ---------- */
  function autoTier() { var ba = st.baths; return Math.max(Math.min(st.beds, 5), ba <= 1 ? 0 : ba <= 2 ? 2 : ba <= 3 ? 3 : 4); }
  function tier() { return st.tier == null ? autoTier() : st.tier; }
  function visible() { var ids = {}; for (var l = 1; l <= st.levels; l++) layout(l).cells.forEach(function (c) { if (c.it.name) ids[c.it.id] = c.it; }); return ids; }
  function addons() {
    var ids = visible(), out = {};
    Object.keys(ids).forEach(function (id) { var a = st.ans[id] || {}; Object.keys(a).forEach(function (k) { if (k.indexOf("add:") === 0 && a[k]) out[k.slice(4)] = (out[k.slice(4)] || 0) + a[k]; }); });
    if (out.windows) out.windows = 1; if (out.pethair) out.pethair = 1;
    return out;
  }
  function price() {
    var t = tier(), ad = addons(), tot = C.rates[st.service][t], n = 0;
    Object.keys(ad).forEach(function (k) { tot += addon(k).price * ad[k]; n += ad[k]; });
    $("fpTier").value = t; $("fpTier").setAttribute("aria-valuetext", C.sizeTiers[t]); $("fpTierOut").textContent = C.sizeTiers[t];
    $("fpSizeNote").textContent = st.tier == null ? "Our guess from your rooms. Slide to your real size if you know it." : "Your square footage sets your flat rate.";
    $("fpPrice").textContent = money(tot);
    $("fpPriceNote").textContent = C.serviceNames[st.service] + (n ? ", with " + n + (n === 1 ? " extra" : " extras") : "") + ". Condition and how often we visit can change it, and we confirm your flat rate before we start.";
  }

  function notes() {
    var ids = visible(), out = [];
    Object.keys(ids).forEach(function (id) {
      var a = st.ans[id] || {}, bits = Object.keys(a).filter(function (k) { return a[k]; }).map(function (k) { return k.indexOf("add:") === 0 ? addon(k.slice(4)).name + (a[k] > 1 ? " x" + a[k] : "") : k.replace(/\?$/, "") + ": " + a[k]; });
      if (bits.length) out.push(ids[id].name + " (" + bits.join("; ") + ")");
    });
    return "Floor plan: " + (st.beds ? st.beds + " bed" : "studio") + ", " + st.baths + " bath, " + st.levels + (st.levels > 1 ? " levels" : " level") + (out.length ? ". " + out.join(", ") : "");
  }

  /* ---------- Controls ---------- */
  function row(label, get, bump, range) { var r = el("div", "fp-row"), s = stepper(label, get, bump, range); r.appendChild(el("span", "", label)); r.appendChild(s); $("fpCounts").appendChild(r); return s; }
  var steps = [
    row("Bedrooms", function () { return st.beds === 0 ? "Studio" : st.beds === 5 ? "5+" : st.beds; }, function (d) { st.beds += d; if (st.beds === 0) st.levels = 1; else if (st.beds === 1) st.levels = Math.min(st.levels, 2); changed(); }, function () { return st.beds === 0 ? [NaN, NaN] : [0, 5]; }),
    row("Bathrooms", function () { return st.baths === 4 ? "4+" : st.baths; }, function (d) { st.baths = +BATHS[Math.max(0, Math.min(5, BATHS.indexOf(String(st.baths)) + d))]; changed(); }, function () { return [1, 4]; }),
    row("Levels", function () { return st.levels; }, function (d) { st.levels += d; changed(); }, function () { return [1, st.beds === 0 ? 1 : st.beds === 1 ? 2 : 3]; })
  ];
  function fixEnds() {
    var b = steps[0].children; b[0].disabled = st.beds === 0; b[2].disabled = st.beds === 5;
    b = steps[1].children; b[0].disabled = st.baths === 1; b[2].disabled = st.baths === 4;
  }
  steps.forEach(function (s) { var p = s.paint; s.paint = function () { p(); fixEnds(); }; });
  function changed() { draw(); ask(); steps.forEach(function (s) { s.paint(); }); }

  var ex = $("fpExtra"); [["dining", "Dining room"], ["office", "Office"], ["laundry", "Laundry"], ["closet", "Walk-in closet"]].forEach(function (x) {
    var b = el("button", "chip", x[1]); b.type = "button"; b.setAttribute("aria-pressed", st.extra[x[0]] ? "true" : "false");
    b.addEventListener("click", function () { st.extra[x[0]] = !st.extra[x[0]]; b.setAttribute("aria-pressed", st.extra[x[0]] ? "true" : "false"); if (st.extra[x[0]]) { st.room = x[0]; st.level = x[0] === "closet" && st.levels > 1 ? 2 : 1; } changed(); });
    ex.appendChild(b);
  });
  Object.keys(C.serviceNames).forEach(function (k) { var o = el("option", "", C.serviceNames[k]); o.value = k; $("fpService").appendChild(o); });
  $("fpService").value = st.service;
  $("fpService").addEventListener("change", function () { st.service = this.value; price(); });
  $("fpTier").addEventListener("input", function () { st.tier = +this.value; price(); });
  $("fpGo").addEventListener("click", function (e) {
    var d = { service: st.service, beds: String(st.beds), baths: String(st.baths), sqft: st.tier == null ? "0" : String(st.tier + 1), addons: addons(), pets: st.pets || "", notes: notes() };
    if (window.LH_fillEstimate) { e.preventDefault(); return window.LH_fillEstimate(d); }
    try { sessionStorage.setItem("lh_plan", JSON.stringify(d)); sessionStorage.setItem("lh_fp", JSON.stringify(st)); } catch (x) {}
  });
  draw(); ask(); fixEnds(); root.classList.add("ready");
})();
