/* Client's private page: before and after photos of each room, then Approve or ask for a fix.
   Every step is checked again on the server. */
(function () {
  "use strict";
  var KEY = "lh_signoff", HELP = " Call or text 442.588.0028 and we'll help.", token, seen = "", timer, end = 0;
  function $(i) { return document.getElementById(i); }
  function e(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function say(title, text) { $("sMsg").innerHTML = "<h1>" + e(title) + '</h1><p class="lede">' + e(text) + "</p>"; }
  function err(m) { $("sErr").textContent = m; if (m) $("sErr").focus(); }
  function api(path, body) { return apiFetch("/api/signoff" + path, { method: body ? "POST" : "GET", headers: { "X-Contract-Token": token }, body: body ? JSON.stringify(body) : undefined }); }
  token = location.hash.slice(1);
  try { if (token) sessionStorage.setItem(KEY, token); else token = sessionStorage.getItem(KEY) || ""; } catch (x) {}
  if (location.hash) history.replaceState(null, "", location.pathname);
  if (!token) return say("Your Cleaning Photos", "When your cleaning is done, we email you a private link that opens this page." + HELP);

  function load() { return api("").then(function (d) { var k = JSON.stringify([d.state, d.photos.length, d.sentAt]); end = d.sentAt && d.minutesLeft != null ? Date.now() + d.minutesLeft * 6e4 : 0; if (k !== seen) { seen = k; draw(d); } else count(d); }); }
  function count(d) { $("sTime").textContent = d.state === "sent" ? (d.minutesLeft === 1 ? "1 minute left" : d.minutesLeft + " minutes left") : ""; }
  function pics(d, room, kind) {
    return '<div class="vp-side vp-' + kind + '"><h4>' + (kind === "before" ? "Before" : "After") + "</h4>" + d.photos.filter(function (p) { return p.room === room && p.kind === kind; }).map(function (p) {
      return '<figure><img data-pic="' + e(p.id) + '" alt="' + (kind === "before" ? "Before" : "After") + " photo of " + e(room) + '"><figcaption>' + new Date(p.takenAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + (d.fixAt && p.takenAt > d.fixAt ? ", after your fix" : "") + "</figcaption></figure>";
    }).join("") + "</div>";
  }
  function draw(d) {
    var hi = d.name ? d.name + ", " : "", who = d.cleaner || "Your cleaner", list = [];
    d.photos.forEach(function (p) { if (list.indexOf(p.room) < 0) list.push(p.room); });
    $("sAct").hidden = d.state !== "sent"; $("sBuy").hidden = false; count(d); $("sFixBox").hidden = true;
    $("sWhat").textContent = [d.service, d.homeSize].filter(Boolean).join(", "); $("sExtra").textContent = d.addons ? "Extras: " + d.addons : "";
    $("sAsk").textContent = d.fixes ? "Still Not Right" : "Ask for a Fix";
    if (d.state === "sent") say(d.fixes ? "Your Fix Is Done" : "Your Cleaning Is Done", hi + who.replace(/^Your/, "your") + " is waiting at your home. Look at each room, then approve the work" + (d.fixes ? "." : " or ask for a fix."));
    else if (d.state === "approved") say("Thank You", "You approved your cleaning. We keep these photos as the record of the job.");
    else if (d.state === "fix") say("We're on It", who + " is fixing this now. We'll email you new photos when it's done. Please keep your phone close.");
    else if (d.state === "no_answer") say("This Visit Is Closed", "The time to answer has passed, so these photos are the record of the finished job." + HELP);
    else if (d.state === "open_issue") say("Thank You for Telling Us", "This visit is closed. We've read your note and will contact you.");
    else if (d.state === "released") say("This Visit Is Closed", "These photos are the record of the finished job." + HELP);
    else say("Your Photos Are Almost Ready", "We're getting them ready. This page updates by itself.");
    $("sRooms").innerHTML = list.map(function (r) {
      var shots = (d.shots && d.shots[r]) || [];
      return '<section class="vp-room"><h2>' + e(r) + "</h2>" + '<div class="vp-pair">' + pics(d, r, "before") + pics(d, r, "after") + "</div>" + (shots.length ? "<details><summary>What your " + e(d.level) + " covers here</summary><ul>" + shots.map(function (x) { return "<li>" + e(x) + "</li>"; }).join("") + "</ul></details>" : "") + "</section>";
    }).join("");
    document.querySelectorAll("img[data-pic]").forEach(function (i) { api("/photos/" + encodeURIComponent(i.dataset.pic)).then(function (r) { i.src = "data:image/jpeg;base64," + r.data; }).catch(function () { i.alt = "This photo could not load. Reload the page."; }); });
    clearInterval(timer); if (["sent", "fix", "open", "sending", "not_sent"].indexOf(d.state) >= 0) timer = setInterval(function () { if (!document.hidden) load().catch(function () {}); }, 20000);
  }
  load().catch(function (x) {
    if (/invalid or has expired/i.test(x.message)) say("This Link Has Expired", "Your photos are no longer open here." + HELP); else say("We Couldn't Open Your Photos", "Please check your connection and reload." + HELP);
  });
  function go(b, path, body) {
    err(""); b.disabled = true;
    api(path, body).then(function () { seen = ""; return load(); }).then(function () { $("sMsg").scrollIntoView({ block: "center" }); })
      .catch(function (x) { err(/fetch|load failed|network|Request failed/i.test(x.message) ? "That didn't go through. Please try again." + HELP : x.message); }).then(function () { b.disabled = false; });
  }
  $("sOk").addEventListener("click", function () { go(this, "/approve", {}); });
  $("sAsk").addEventListener("click", function () { $("sFixBox").hidden = false; $("sNote").focus(); });
  $("sSend").addEventListener("click", function () { var n = $("sNote").value.trim(); if (n.length < 3) return err("Please tell us what to fix, and in which room."); go(this, "/fix", { note: n }); });
})();
