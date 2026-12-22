/* ============================================================
   Live diamond sparkle for the opal referral sections
   (.ref-band, .ref-hero) and the quiet .opal accents. One pause button per page stops them all. Owner, Dec 22, 2026: subtle and alluring.
   Decorative only. Runs only while on screen, stays still for people who
   ask their device for less motion, and can be paused with the button.
   ============================================================ */
(function () {
  "use strict";
  var spots = document.querySelectorAll(".ref-band, .ref-hero, .opal");
  if (!spots.length || !("IntersectionObserver" in window)) return;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)"), paused = false;
  try { paused = sessionStorage.getItem("lh_still") === "1"; } catch (e) {}
  var HUES = ["168,120,214", "118,190,204", "222,140,178", "134,146,224", "214,176,104"], TAU = Math.PI * 2, all = [];

  // One soft glint per color, drawn once and reused
  function glint(rgb) {
    var c = document.createElement("canvas"), g, x, i; c.width = c.height = 128; x = c.getContext("2d"); x.translate(64, 64);
    g = x.createRadialGradient(0, 0, 0, 0, 0, 40); g.addColorStop(0, "rgba(" + rgb + ",.62)"); g.addColorStop(.35, "rgba(" + rgb + ",.2)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 40, 0, TAU); x.fill();
    function star(r, w, fill) { x.fillStyle = fill; x.beginPath(); for (i = 0; i < 8; i++) { var a = i * TAU / 8 - Math.PI / 2, q = i % 2 ? w : r; x[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); x.fill(); }
    star(62, 5, "rgba(" + rgb + ",.55)"); star(52, 3.6, "#fff"); x.fillStyle = "#fff"; x.beginPath(); x.arc(0, 0, 6, 0, TAU); x.fill();
    return c;
  }
  var SPRITES = HUES.map(glint);

  function Spot(el) {
    var cv = document.createElement("canvas"), x = cv.getContext("2d"), btn = document.createElement("button"), P = [], W = 0, H = 0, on = false, raf = 0, last = 0, t = 0;
    cv.className = "spark"; cv.setAttribute("aria-hidden", "true"); el.insertBefore(cv, el.firstChild); el.classList.add("live");
    btn.type = "button"; btn.className = "spark-btn"; if (el === spots[0]) (el.querySelector(".wrap") || el).appendChild(btn);
    btn.addEventListener("click", function () { paused = !paused; try { sessionStorage.setItem("lh_still", paused ? "1" : "0"); } catch (e) {} all.forEach(function (s) { s.sync(); }); });
    function size() {
      var r = el.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); if (!r.width) return;
      if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
      W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
      var n = Math.max(H < 60 ? 14 : 46, Math.min(170, Math.round(W * H / 3600))); P = [];
      for (var i = 0; i < n; i++) P.push({ x: Math.random() * W, y: Math.random() * H, s: Math.pow(Math.random(), 2.2), h: Math.floor(Math.random() * HUES.length), p: Math.random() * TAU, v: .55 + Math.random() * .8, d: Math.random() * TAU });
      draw();
    }
    function draw() {
      x.clearRect(0, 0, W, H);
      // a slow slant of light crosses about every 9 seconds and wakes the flakes it passes
      var span = W + H * .6 + 500, sweep = (t * span / 9) % span - 250;
      P.forEach(function (f) {
        var w = Math.pow(Math.max(0, Math.sin(t * f.v + f.p)), 7), gap = Math.abs(f.x + f.y * .6 - sweep), near = Math.max(0, 1 - gap / 130), a = Math.min(1, w * .9 + near * near * (.35 + f.s * .6));
        var fx = f.x + Math.sin(t * .12 + f.d) * 5, fy = f.y + Math.cos(t * .1 + f.d) * 4, r = 1 + f.s * 1.6;
        x.globalAlpha = .28 + .4 * a; x.fillStyle = "rgb(" + HUES[f.h] + ")"; x.beginPath(); x.moveTo(fx, fy - r * 1.4); x.lineTo(fx + r, fy); x.lineTo(fx, fy + r * 1.4); x.lineTo(fx - r, fy); x.fill();
        if (a > .04) { var z = (15 + f.s * 38) * (.45 + .55 * a); x.globalAlpha = a; x.drawImage(SPRITES[f.h], fx - z / 2, fy - z / 2, z, z); }
      });
      x.globalAlpha = 1;
    }
    function tick(now) { raf = 0; if (!run()) return; if (now - last > 30) { t += Math.min(.08, (now - last) / 1000); last = now; draw(); } raf = requestAnimationFrame(tick); }
    function run() { return on && !paused && !still.matches && !document.hidden; }
    this.sync = function () { btn.hidden = still.matches; btn.textContent = paused ? "Play sparkle" : "Pause sparkle"; if (run() && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    t = Math.random() * 4 + 2; size();
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(el); else window.addEventListener("resize", size);
    var me = this; new IntersectionObserver(function (e) { on = e[0].isIntersecting; me.sync(); }).observe(el); this.sync();
  }
  spots.forEach(function (el) { all.push(new Spot(el)); });
  document.addEventListener("visibilitychange", function () { all.forEach(function (s) { s.sync(); }); });
  if (still.addEventListener) still.addEventListener("change", function () { all.forEach(function (s) { s.sync(); }); });
})();
