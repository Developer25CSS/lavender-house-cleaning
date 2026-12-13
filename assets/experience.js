/* Lavender House Cleaning — 2027 experience layer
   Header glass state, hero console (quick estimate + ZIP check) and the
   "How every visit runs" walkthrough. Estimates are shown on screen only:
   nothing here books, charges or sends data anywhere. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CFG = window.LH_CONFIG || {};

  /* Header shadow on scroll */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* Accessible tabs (console + anything with [data-tabs]) */
  [].forEach.call(document.querySelectorAll('[data-tabs]'), function (root) {
    var tabs = [].slice.call(root.querySelectorAll('[role="tab"]'));
    function select(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', on ? 'true' : 'false');
        x.tabIndex = on ? 0 : -1;
        var p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, j = null;
        if (k === 'ArrowRight') j = (i + 1) % tabs.length;
        if (k === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        if (k === 'Home') j = 0;
        if (k === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); select(tabs[j], true); }
      });
    });
  });

  /* Quick estimate — uses the published flat rates in features-config.js */
  var qe = document.getElementById('qeForm');
  if (qe && CFG.rates) {
    var svc = document.getElementById('qeService'), size = document.getElementById('qeSize'),
        freq = document.getElementById('qeFreq'), amt = document.getElementById('qeAmt'),
        note = document.getElementById('qeNote');
    var names = { once: 'one-time clean', weekly: 'weekly service', biweekly: 'every-two-weeks service', monthly: 'monthly service' };
    var animFrom = null, raf = null;
    function show(v) {
      if (reduce || !window.requestAnimationFrame || animFrom === null) { amt.textContent = '$' + v; animFrom = v; return; }
      cancelAnimationFrame(raf);
      var start = null, from = animFrom, to = v;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / 450), e = 1 - Math.pow(1 - p, 3);
        amt.textContent = '$' + Math.round(from + (to - from) * e);
        if (p < 1) raf = requestAnimationFrame(step);
      }
      raf = requestAnimationFrame(step);
      animFrom = v;
    }
    function calc() {
      var base = (CFG.rates[svc.value] || [])[+size.value];
      if (base == null) return;
      var d = (CFG.recurring && CFG.recurring[freq.value]) || 0;
      var v = Math.round(base * (1 - d));
      show(v);
      note.textContent = (CFG.serviceNames && CFG.serviceNames[svc.value] || 'Cleaning') + ', ' + names[freq.value] +
        (d ? ' (' + Math.round(d * 100) + '% recurring savings applied)' : '') + '.';
    }
    [svc, size, freq].forEach(function (el) { el.addEventListener('change', calc); });
    qe.addEventListener('submit', function (e) { e.preventDefault(); calc(); });
    calc();
  }

  /* ZIP service-area check — messages follow the site's "always welcome" rule */
  var zf = document.getElementById('zipForm');
  if (zf) {
    var zin = document.getElementById('zipInput'), zout = document.getElementById('zipResult');
    var areas = [
      [81001, 81008, 'Pueblo'], [80920, 80920, 'Briargate'], [80906, 80906, 'the Broadmoor'],
      [80908, 80908, 'Black Forest'], [80831, 80831, 'Peyton'], [80863, 80863, 'Woodland Park'],
      [80866, 80866, 'Woodland Park'], [80828, 80828, 'Limon'], [81301, 81303, 'Durango']
    ];
    var near = CFG.nearbyRanges || [[80001, 81658]];
    zf.addEventListener('submit', function (e) {
      e.preventDefault();
      var z = (zin.value || '').replace(/\D/g, '').slice(0, 5);
      zout.className = 'zip-result';
      if (z.length !== 5) { zout.textContent = 'Enter a 5-digit ZIP code to see your service options.'; zin.focus(); return; }
      var n = +z, hit = null;
      areas.forEach(function (a) { if (n >= a[0] && n <= a[1]) hit = a[2]; });
      var isNear = near.some(function (r) { return n >= r[0] && n <= r[1]; });
      if (hit) {
        zout.classList.add('ok');
        zout.innerHTML = '<strong>Great news, we serve ' + hit + ' (' + z + ')!</strong> Your team is ready. <a href="booking.html">Book your clean</a> or <a href="#estimate">build your full estimate</a>.';
      } else if (isNear) {
        zout.classList.add('near');
        zout.innerHTML = '<strong>Good news, we\u2019re growing near you (' + z + ').</strong> <a href="booking.html">Send us your details</a> and we\u2019ll reach out to get you on the schedule.';
      } else {
        zout.classList.add('soon');
        zout.innerHTML = '<strong>Thank you for thinking of us!</strong> Lavender House Cleaning is coming soon to your area. <a href="booking.html">Leave your details</a> and you\u2019ll be the first to know when we arrive.';
      }
    });
  }

  /* Visit walkthrough: auto-advances (unless reduced motion), pauses on interaction */
  var walk = document.querySelector('[data-walk]');
  if (walk) {
    var steps = [].slice.call(walk.querySelectorAll('.walk-step'));
    var figs = [].slice.call(walk.querySelectorAll('.walk-stage figure'));
    var toggle = walk.querySelector('[data-walk-toggle]');
    var cur = 0, timer = null, playing = !reduce, DUR = 5200;
    function go(i, focus) {
      cur = (i + steps.length) % steps.length;
      steps.forEach(function (s, k) {
        var on = k === cur;
        s.setAttribute('aria-selected', on ? 'true' : 'false');
        s.tabIndex = on ? 0 : -1;
        var bar = s.querySelector('.bar');
        if (bar) {
          bar.style.transition = 'none'; bar.style.width = on && !playing ? '100%' : '0';
          if (on && playing) { void bar.offsetWidth; bar.style.transition = 'width ' + DUR + 'ms linear'; bar.style.width = '100%'; }
        }
      });
      figs.forEach(function (f, k) { f.classList.toggle('on', k === cur); f.setAttribute('aria-hidden', k === cur ? 'false' : 'true'); });
      if (focus) steps[cur].focus();
      schedule();
    }
    function schedule() { clearTimeout(timer); if (playing) timer = setTimeout(function () { go(cur + 1); }, DUR); }
    function setPlaying(p) {
      playing = p;
      if (toggle) { toggle.textContent = p ? 'Pause tour' : 'Play tour'; toggle.setAttribute('aria-pressed', p ? 'false' : 'true'); }
      go(cur);
    }
    steps.forEach(function (s, i) {
      s.addEventListener('click', function () { playing = false; setPlaying(false); go(i); });
      s.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); setPlaying(false); go(i + 1, true); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); setPlaying(false); go(i - 1, true); }
      });
    });
    if (toggle) toggle.addEventListener('click', function () { setPlaying(!playing); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (en) { if (!en.isIntersecting) clearTimeout(timer); else schedule(); }); }, { threshold: .25 }).observe(walk);
    }
    setPlaying(playing);
  }
})();
