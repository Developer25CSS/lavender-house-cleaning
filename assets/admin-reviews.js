/* ============================================================
   Review moderation screen (admin-reviews.html).
   The admin token is typed in each visit and held only in memory:
   never saved to storage, never written into code. Review text is shown as
   plain text and cannot be edited here: only Approve, Reject or Take down.
   ============================================================ */
(function () {
  var API = 'https://api.lavenderhousecleaning.company';
  var token = '';
  var status = 'pending';

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function call(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ Authorization: 'Bearer ' + token, Accept: 'application/json' }, opts.headers || {});
    return fetch(API + path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.status === 401) { lock('That token was not recognised. Please try again.'); throw new Error('auth'); }
        if (!res.ok) throw new Error(data.error || 'Something went wrong');
        return data;
      });
    });
  }

  function lock(msg) {
    token = '';
    $('adminToken').value = '';
    $('modApp').hidden = true;
    $('tokenForm').hidden = false;
    $('modList').textContent = '';
    $('modErr').textContent = '';
    $('tokenErr').textContent = msg || '';
  }

  function showErr(msg) { $('modErr').textContent = msg || ''; }

  function stars(n) {
    var s = el('span', 'mod-stars');
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', n + ' out of 5 stars');
    s.appendChild(document.createTextNode('\u2605'.repeat(n)));
    s.appendChild(el('span', 'off', '\u2605'.repeat(5 - n)));
    return s;
  }

  function when(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function act(id, action, body, btns) {
    btns.forEach(function (b) { b.disabled = true; });
    showErr('');
    var opts = { method: 'POST' };
    if (body) { opts.body = JSON.stringify(body); opts.headers = { 'Content-Type': 'application/json' }; }
    call('/admin/reviews/' + encodeURIComponent(id) + '/' + action, opts)
      .then(function () { load(); })
      .catch(function (e) { if (e.message !== 'auth') showErr(e.message); btns.forEach(function (b) { b.disabled = false; }); });
  }

  function card(r) {
    var c = el('article', 'mod-card');
    var head = el('div', 'mod-head');
    head.appendChild(el('b', null, r.name));
    head.appendChild(stars(r.rating));
    c.appendChild(head);
    var meta = [r.clientType === 'business' ? 'Business client' : 'Home client'];
    if (r.townOrCompany) meta.push(r.townOrCompany);
    meta.push('Email (private): ' + r.email);
    meta.push('Received ' + when(r.createdAt));
    c.appendChild(el('div', 'mod-meta', meta.join(' \u00b7 ')));
    c.appendChild(el('p', 'mod-text', r.body));
    if (r.status !== 'pending') {
      var info = 'Decided ' + when(r.moderatedAt);
      if (r.rejectReason) info += ' \u00b7 Note: ' + r.rejectReason;
      c.appendChild(el('div', 'mod-note', info));
    }

    var actions = el('div', 'mod-actions');
    var box = el('div', 'mod-reject-box');
    var reason = el('textarea');
    reason.rows = 2; reason.maxLength = 300;
    reason.setAttribute('aria-label', 'Private note (optional)');
    reason.placeholder = 'Private note for your records (optional)';
    var confirm = el('button', 'btn btn-primary', 'Confirm');
    confirm.type = 'button'; confirm.style.marginTop = '8px';
    box.appendChild(reason); box.appendChild(confirm);

    var approve = el('button', 'btn btn-primary', 'Approve and publish');
    approve.type = 'button';
    var reject = el('button', 'btn btn-ghost', r.status === 'approved' ? 'Take down' : 'Reject');
    reject.type = 'button';
    var all = [approve, reject, confirm];
    approve.addEventListener('click', function () { act(r.id, 'approve', null, all); });
    reject.addEventListener('click', function () { box.classList.toggle('open'); if (box.classList.contains('open')) reason.focus(); });
    confirm.addEventListener('click', function () { act(r.id, 'reject', { reason: reason.value.trim() }, all); });
    if (r.status !== 'approved') actions.appendChild(approve);
    if (r.status !== 'rejected') actions.appendChild(reject);
    actions.appendChild(box);
    c.appendChild(actions);
    return c;
  }

  function load() {
    var list = $('modList');
    list.textContent = '';
    list.appendChild(el('p', 'mod-note', 'Loading\u2026'));
    call('/admin/reviews?status=' + status).then(function (data) {
      list.textContent = '';
      var rows = data.reviews || [];
      if (!rows.length) {
        list.appendChild(el('p', 'mod-note', status === 'pending' ? 'All caught up. No reviews are waiting.' : 'Nothing here yet.'));
        return;
      }
      rows.forEach(function (r) { list.appendChild(card(r)); });
    }).catch(function (e) {
      list.textContent = '';
      if (e.message !== 'auth') showErr('We could not load the reviews. ' + e.message);
    });
  }

  $('tokenForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    token = $('adminToken').value.trim();
    if (!token) return;
    showErr('');
    $('tokenErr').textContent = '';
    $('modApp').hidden = false;
    $('tokenForm').hidden = true;
    load();
  });

  [].forEach.call(document.querySelectorAll('.mod-tab'), function (t) {
    t.addEventListener('click', function () {
      status = t.getAttribute('data-status');
      [].forEach.call(document.querySelectorAll('.mod-tab'), function (o) { o.setAttribute('aria-selected', o === t ? 'true' : 'false'); });
      showErr('');
      load();
    });
  });

  $('modLock').addEventListener('click', function () { lock(''); });
})();
