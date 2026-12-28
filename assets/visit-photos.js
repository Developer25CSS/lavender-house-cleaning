/* Room photos: the cleaner's before and after sections, and the owner's viewer.
   Photos are redrawn smaller in the browser first, which also removes any location data. */
var LHPhotos = (function () {
  "use strict";
  var ROOMS = ["Kitchen", "Living room", "Bathroom 1", "Bathroom 2", "Bedroom 1", "Bedroom 2", "Bedroom 3", "Dining room", "Laundry room", "Hallway"];
  var DONE = { approved: "The client approved the photos.", no_answer: "The time is up. The photos are saved as the record.", open_issue: "The visit is closed. The office will call the client.", released: "The office closed this visit." };
  var extra = {}, cache = {}, timers = {};
  function e(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function clock(t) { return new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
  function post(path, body) { return apiFetch(path, { method: "POST", body: JSON.stringify(body || {}) }); }

  // Any phone photo becomes a JPEG of at most 1280 pixels.
  function shrink(file) {
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error("That photo could not be read. Please take it again.")); };
      img.onload = function () {
        var k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas"), q = 0.75, d;
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        do { d = c.toDataURL("image/jpeg", q); q -= 0.12; } while (d.length > 380000 && q > 0.25);
        ok(d.split(",")[1]);
      };
      img.src = url;
    });
  }
  function fill(box, base) {
    box.querySelectorAll("img[data-pic]").forEach(function (i) {
      var id = i.dataset.pic; if (cache[id]) { i.src = cache[id]; return; }
      apiFetch(base + "/" + encodeURIComponent(id)).then(function (r) { cache[id] = "data:image/jpeg;base64," + r.data; i.src = cache[id]; }).catch(function () { i.alt = "This photo could not load. Reload the page."; });
    });
  }
  function rooms(d) { var out = []; d.photos.forEach(function (p) { if (out.indexOf(p.room) < 0) out.push(p.room); }); return out; }

  // One room: a Before section and an After section, side by side.
  function section(room, kind, d, edit) {
    var list = d.photos.filter(function (p) { return p.room === room && p.kind === kind; }), before = kind === "before";
    var hasBefore = d.photos.some(function (p) { return p.room === room && p.kind === "before"; }), hasAfter = d.photos.some(function (p) { return p.room === room && p.kind === "after"; });
    var can = edit && (before ? d.state === "open" && !hasAfter : hasBefore), label = (before ? "Before" : "After") + " photo of " + room;
    return '<div class="vp-side vp-' + kind + '"><h4>' + (before ? "1. Before" : "2. After") + "</h4>" + list.map(function (p) {
      var retake = can && (d.state !== "fix" || p.takenAt > d.fixAt);
      return '<figure><img data-pic="' + e(p.id) + '" alt="' + e(label) + '"><figcaption>' + clock(p.takenAt) + (retake ? ' <button type="button" class="vp-x" data-vp="remove" data-pid="' + e(p.id) + '" aria-label="Remove this ' + e(label.toLowerCase()) + '">Remove</button>' : "") + "</figcaption>" +
        (p.checkNote ? '<p class="vp-hint"><strong>Take another look:</strong> ' + e(p.checkNote) + "</p>" : p.checkOk ? '<p class="vp-good">Looks clean</p>' : "") + "</figure>";
    }).join("") + (can && list.length < 12 ? '<label class="btn ' + (list.length ? "btn-ghost" : "btn-primary") + ' vp-add">' + (list.length ? "Add Another" : before ? "Take Before Photo" : "Take After Photo") + '<input type="file" accept="image/*" capture="environment" data-room="' + e(room) + '" data-kind="' + kind + '" aria-label="' + e(label) + '"></label>' : "") +
      (!list.length && !can ? '<p class="vp-wait">' + (before ? "No photo" : "Take the before photo first") + "</p>" : "") + "</div>";
  }
  function roomCard(room, d, edit) {
    var shots = (d.shots && d.shots[room]) || [];
    return '<section class="vp-room"><h3>' + e(room) + "</h3>" + (edit && shots.length ? '<details><summary>What to show for a ' + e(d.level) + "</summary><ul>" + shots.map(function (x) { return "<li>" + e(x) + "</li>"; }).join("") + "</ul></details>" : "") +
      '<div class="vp-pair">' + section(room, "before", d, edit) + section(room, "after", d, edit) + "</div></section>";
  }

  // ---------- Cleaner ----------
  function mount(box, id) {
    var base = "/api/crew/" + encodeURIComponent(id) + "/photos", seen = "";
    clearInterval(timers[id]); extra[id] = extra[id] || [];
    function msg(t) { var m = box.querySelector(".vp-msg"); if (m) m.textContent = t || ""; }
    function draw(d) {
      var edit = d.state === "open" || d.state === "fix", list = rooms(d), all, ready;
      extra[id] = extra[id].filter(function (r) { return list.indexOf(r) < 0; });
      all = list.concat(edit ? extra[id] : []);
      ready = list.length && list.every(function (r) { return d.photos.some(function (p) { return p.room === r && p.kind === "after"; }); }) && (d.state !== "fix" || d.photos.some(function (p) { return p.kind === "after" && p.takenAt > d.fixAt; }));
      var html = "<h3>Room photos</h3>";
      if (d.state === "open") html += "<p>Add every room you clean. Take the before photo when you walk in and the after photo when the room is done. Show the whole room. Keep people, papers and screens out of the picture.</p>";
      if (d.state === "fix") html += '<div class="sf-alert" role="alert"><strong>The client asked for a fix</strong><br>' + e(d.note) + "</div><p>Fix it now, take a new after photo, then send the photos again.</p>";
      if (d.state === "sent") html += '<div class="vp-now" role="status"><strong>Waiting for the client: ' + d.minutesLeft + (d.minutesLeft === 1 ? " minute" : " minutes") + " left</strong><br>Stay at the home. This page updates by itself. You are still on the clock.</div>";
      if (d.state === "not_sent" || d.state === "sending") html += '<div class="sf-alert" role="alert"><strong>The client\u2019s email did not go out</strong><br>Try again, or call the office.</div><button type="button" class="btn btn-primary" data-vp="send">Try Again</button>';
      if (DONE[d.state]) html += '<div class="vp-now" role="status"><strong>' + DONE[d.state] + "</strong><br>You can check out now.</div>" + '<button type="button" class="btn btn-primary sf-b" data-sf="out" data-id="' + e(id) + '">Check Out</button>';
      html += all.map(function (r) { return roomCard(r, d, edit); }).join("");
      if (d.state === "open") html += '<fieldset class="vp-new"><legend>Add a room</legend><div>' + ROOMS.filter(function (r) { return all.indexOf(r) < 0; }).map(function (r) { return '<button type="button" class="btn btn-ghost" data-vp="room" data-room="' + e(r) + '">' + e(r) + "</button>"; }).join("") + '</div><div class="field"><label for="vpo-' + e(id) + '">Another room</label><input id="vpo-' + e(id) + '" maxlength="40" autocomplete="off"></div><button type="button" class="btn btn-ghost" data-vp="other">Add This Room</button></fieldset>';
      if (edit) html += '<button type="button" class="btn btn-primary btn-lg" data-vp="send"' + (ready ? "" : " disabled") + ">Send Photos to the Client</button>" + (ready ? "" : '<p class="vp-wait">' + (d.state === "fix" ? "Take a new after photo of what you fixed first." : "Every room needs a before photo and an after photo first.") + "</p>");
      html += '<p class="vp-msg" role="status"></p>';
      box.innerHTML = html; fill(box, base);
      if (d.state !== "sent") clearInterval(timers[id]);
      else { clearInterval(timers[id]); timers[id] = setInterval(function () { if (!document.body.contains(box)) return clearInterval(timers[id]); load().catch(function () {}); }, 15000); }
    }
    function load() { return apiFetch(base).then(function (d) { var k = JSON.stringify(d); if (k !== seen) { seen = k; draw(d); } }); }
    function redraw() { seen = ""; return load(); }
    box.onchange = function (ev) {
      var f = ev.target; if (!f.files || !f.files[0]) return;
      var lab = f.closest("label"); lab.classList.add("vp-busy"); msg("Saving your photo\u2026");
      shrink(f.files[0]).then(function (data) { return post(base, { room: f.dataset.room, kind: f.dataset.kind, data: data }); }).then(redraw)
        .catch(function (er) { lab.classList.remove("vp-busy"); f.value = ""; msg(/fetch|load failed|network/i.test(er.message) ? "No connection. Your photo was not saved. Please try again." : er.message); });
    };
    box.onclick = function (ev) {
      var b = ev.target.closest("[data-vp]"); if (!b) return;
      var act = b.dataset.vp, p;
      if (act === "room" || act === "other") {
        var name = act === "room" ? b.dataset.room : box.querySelector("#vpo-" + CSS.escape(id)).value.replace(/\s+/g, " ").trim();
        if (!name) return msg("Type the name of the room.");
        if (extra[id].indexOf(name) < 0) extra[id].push(name);
        p = redraw().then(function () { var c = box.querySelector('input[data-room="' + CSS.escape(name) + '"]'); if (c) c.closest(".vp-room").scrollIntoView({ block: "center" }); });
      } else if (act === "remove") p = post(base + "/" + encodeURIComponent(b.dataset.pid) + "/remove").then(redraw);
      else if (act === "send") { b.disabled = true; msg("Sending\u2026"); p = post("/api/crew/" + encodeURIComponent(id) + "/send-photos").then(redraw); }
      if (p) p.catch(function (er) { b.disabled = false; msg(er.message); });
    };
    box.innerHTML = "<p>Loading room photos\u2026</p>";
    load().catch(function () { box.innerHTML = '<p role="alert">Room photos could not load. Check your connection and reload the page.</p>'; });
  }

  // ---------- Owner: line in the Safety column and the viewer ----------
  var STATE = { open: "Cleaner is taking photos", sending: "Sending photos", sent: "Waiting for the client", not_sent: "Photo email failed", fix: "Client asked for a fix", approved: "Client approved", no_answer: "No answer, closed", open_issue: "Closed with an open issue", released: "Closed by you" };
  function line(b) {
    var r = b.safety && b.safety.review; if (!r) return "";
    var closed = !!DONE[r.state], bad = r.state === "not_sent" || r.state === "open_issue";
    return '<br><strong class="' + (r.state === "approved" ? "sf-ok" : bad ? "sf-wait" : "") + '">Photos: ' + STATE[r.state] + "</strong>" + (r.note ? "<br>They said: " + e(r.note) : "") +
      '<br><button type="button" class="btn btn-ghost sf-b" data-vo="view" data-id="' + e(b.id) + '">See Room Photos</button>' +
      (r.state === "not_sent" || r.state === "sent" ? '<button type="button" class="btn btn-ghost sf-b" data-vo="link" data-id="' + e(b.id) + '">Copy Client Link</button>' : "") +
      (!closed ? '<button type="button" class="btn btn-ghost sf-b" data-vo="release" data-id="' + e(b.id) + '">Let the Cleaner Go</button>' : "");
  }
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-vo]"); if (!b) return;
    var id = b.dataset.id, own = "/api/staff/safety/" + encodeURIComponent(id) + "/";
    if (b.dataset.vo === "view") apiFetch(own + "photos").then(function (d) {
      var v = document.getElementById("vpView");
      v.innerHTML = "<h2>Room photos</h2>" + (rooms(d).map(function (r) { return roomCard(r, d, false); }).join("") || "<p>No photos yet.</p>") + '<button type="button" class="btn btn-ghost" data-vo="close">Close Photos</button>';
      v.hidden = false; fill(v, own + "photos"); v.focus(); v.scrollIntoView();
    }).catch(function (er) { alert(er.message); });
    else if (b.dataset.vo === "close") { var v = document.getElementById("vpView"); v.hidden = true; v.innerHTML = ""; }
    else if (b.dataset.vo === "link") post(own + "photo-link").then(function (r) { prompt("Copy this private link and text it to the client. Their time has started.", r.link); loadBookings(); }).catch(function (er) { alert(er.message); });
    else if (b.dataset.vo === "release" && confirm("Close this visit without the client\u2019s answer, so your cleaner can go?")) post(own + "release").then(loadBookings).catch(function (er) { alert(er.message); });
  });
  // Owner's own test of the photo checker, on the Emails & ID tab.
  function test() {
    var f = document.getElementById("pcFile"), m = document.getElementById("pcMsg"); if (!f) return;
    f.addEventListener("change", function () {
      if (!f.files[0]) return; m.textContent = "Looking at your photo\u2026";
      shrink(f.files[0]).then(function (d) { return post("/api/staff/safety/photo-test", { data: d, room: document.getElementById("pcRoom").value, service: document.getElementById("pcLevel").value }); })
        .then(function (r) { m.textContent = !r.on ? "The photo checker is not connected yet." : r.ok ? "It says: looks clean." : r.note ? "It says: " + r.note : "It could not answer this time. Try again."; })
        .catch(function (er) { m.textContent = er.message; }).then(function () { f.value = ""; });
    });
  }
  return { mount: mount, line: line, test: test };
})();
