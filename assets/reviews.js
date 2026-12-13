/* ============================================================
   Reviews: loads approved reviews and sends new ones for approval.
   - GET  <endpoint>  approved reviews only (the team approves every review first)
   - POST <endpoint>  a new review, always held for approval
   The endpoint comes from data-endpoint on #reviewForm. Review text is always
   inserted as plain text. No keys or tokens live here.
   ============================================================ */
(function () {
  var form = document.getElementById('reviewForm');
  var list = document.getElementById('reviewList');
  if (!form || !list) return;

  var ENDPOINT = form.getAttribute('data-endpoint');
  var THANKS = "Thank you! Your review has been received and will appear once it's been reviewed by our team.";
  var TRY_AGAIN = "We could not send your review just now. Please try again in a little while.";

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- Approved reviews ---------- */
  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('en-CA', { year: 'numeric', month: 'long' });
  }

  function card(r) {
    var rating = Math.max(1, Math.min(5, parseInt(r.rating, 10) || 5));
    var c = el('figure', 'rv-card rv-review');
    var stars = el('div', 'rv-rating');
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', rating + ' out of 5 stars');
    stars.appendChild(el('span', 'rv-on', '\u2605'.repeat(rating)));
    stars.appendChild(el('span', 'rv-off', '\u2605'.repeat(5 - rating)));
    c.appendChild(stars);
    c.appendChild(el('blockquote', null, r.body || ''));
    var cap = el('figcaption', 'who');
    cap.appendChild(el('div', 'av', (r.name || '?').trim().charAt(0).toUpperCase()));
    var meta = el('div');
    meta.appendChild(el('b', null, r.name || ''));
    var bits = [];
    if (r.townOrCompany) bits.push(r.townOrCompany);
    bits.push(r.clientType === 'business' ? 'Business client' : 'Home client');
    var when = fmtDate(r.createdAt);
    if (when) bits.push(when);
    meta.appendChild(el('small', null, bits.join(' \u00b7 ')));
    cap.appendChild(meta);
    c.appendChild(cap);
    return c;
  }

  function showReviews(reviews) {
    if (!reviews.length) return;           // keep the launch cards
    list.textContent = '';
    reviews.forEach(function (r) { list.appendChild(card(r)); });
    list.classList.add('has-reviews');
    var cta = $('reviewCta');
    if (cta) cta.hidden = false;
  }

  if (ENDPOINT && window.fetch) {
    fetch(ENDPOINT, { headers: { Accept: 'application/json' } })
      .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then(function (data) { if (data && Array.isArray(data.reviews)) showReviews(data.reviews); })
      .catch(function () { /* not reachable yet: the launch cards stay */ });
  }

  /* ---------- Star picker ---------- */
  var starBox = $('rvStars');
  var starLabels = starBox ? [].slice.call(starBox.querySelectorAll('label')) : [];
  function paintStars(upTo) {
    starLabels.forEach(function (l, i) { l.classList.toggle('on', i < upTo); });
  }
  function checkedRating() {
    var c = form.querySelector('input[name=rating]:checked');
    return c ? parseInt(c.value, 10) : 0;
  }
  if (starBox) {
    starBox.addEventListener('change', function () { paintStars(checkedRating()); });
    starLabels.forEach(function (l, i) {
      l.addEventListener('mouseenter', function () { paintStars(i + 1); });
    });
    starBox.addEventListener('mouseleave', function () { paintStars(checkedRating()); });
  }

  /* ---------- Character count ---------- */
  var body = $('rvBody'), count = $('rvBodyCount');
  body.addEventListener('input', function () {
    count.textContent = body.value.length.toLocaleString('en-CA') + ' / 1,500';
  });

  /* ---------- Validation and send ---------- */
  var ERR = { name: 'rvNameErr', townOrCompany: 'rvTownErr', clientType: 'rvTypeErr', rating: 'rvRatingErr', body: 'rvBodyErr', email: 'rvEmailErr' };
  function setErr(key, msg) {
    var n = $(ERR[key]);
    if (n) n.textContent = msg || '';
  }
  function clearErrors() { Object.keys(ERR).forEach(function (k) { setErr(k, ''); }); }

  function readValues() {
    var type = form.querySelector('input[name=clientType]:checked');
    return {
      name: form.elements.name.value.trim(),
      townOrCompany: form.elements.townOrCompany.value.trim(),
      clientType: type ? type.value : '',
      rating: checkedRating(),
      body: form.elements.body.value.trim(),
      email: form.elements.email.value.trim(),
      website: form.elements.website.value
    };
  }

  function validate(v) {
    var e = {};
    if (v.name.length < 2) e.name = 'Please enter your name.';
    if (!v.clientType) e.clientType = 'Please choose Home client or Business client.';
    if (!v.rating) e.rating = 'Please choose a star rating.';
    if (v.body.length < 10) e.body = 'Please tell us a little about your experience (at least 10 characters).';
    if (v.body.length > 1500) e.body = 'Please keep your review to 1,500 characters or fewer.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) e.email = 'Please enter a valid email address.';
    return e;
  }

  var status = $('rvStatus'), submit = $('rvSubmit');
  function say(msg, kind) {
    status.textContent = msg;
    status.className = 'rv-status' + (kind ? ' ' + kind : '');
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    clearErrors();
    say('');
    var v = readValues();
    var errors = validate(v);
    var keys = Object.keys(errors);
    if (keys.length) {
      keys.forEach(function (k) { setErr(k, errors[k]); });
      say('Please check the highlighted details and try again.', 'bad');
      var first = { name: 'rvName', clientType: null, rating: null, body: 'rvBody', email: 'rvEmail' }[keys[0]];
      var target = first ? $(first) : form.querySelector(keys[0] === 'rating' ? 'input[name=rating]' : 'input[name=clientType]');
      if (target) target.focus();
      return;
    }
    submit.disabled = true;
    say('Sending your review\u2026');
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(v)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.ok) {
          form.reset();
          paintStars(0);
          count.textContent = '0 / 1,500';
          form.hidden = true;
          var done = el('div', 'rv-thanks', THANKS);
          done.setAttribute('tabindex', '-1');
          form.parentNode.appendChild(done);
          done.focus();
          return;
        }
        if (data && data.fields) Object.keys(data.fields).forEach(function (k) { setErr(k, data.fields[k]); });
        say(res.status === 429 ? (data.error || TRY_AGAIN) : (data && data.fields ? 'Please check the highlighted details and try again.' : TRY_AGAIN), 'bad');
        submit.disabled = false;
      });
    }).catch(function () {
      say(TRY_AGAIN, 'bad');
      submit.disabled = false;
    });
  });
})();
