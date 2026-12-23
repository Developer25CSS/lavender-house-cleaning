/* Private client page: ID check, then door codes once the visit is approved.
   Every step is checked again on the server. */
(function () {
  "use strict";
  var KEY = "lh_verify", HELP = " Call or text 442.588.0028 and we'll help.", token, me;
  function $(i) { return document.getElementById(i); }
  function show(i, on) { $(i).hidden = !on; }
  function err(m) { $("vErr").textContent = m; if (m) $("vErr").focus(); }
  function say(title, text) {
    var h = document.createElement("h1"), p = document.createElement("p"); h.textContent = title; p.textContent = text; p.className = "lede";
    $("vMsg").textContent = ""; $("vMsg").appendChild(h); $("vMsg").appendChild(p);
  }
  function api(path, body) { return apiFetch("/api/verify" + path, { method: body ? "POST" : "GET", headers: { "X-Contract-Token": token }, body: body ? JSON.stringify(body) : undefined }); }
  token = location.hash.slice(1);
  try { if (token) sessionStorage.setItem(KEY, token); else token = sessionStorage.getItem(KEY) || ""; } catch (e) {}
  if (location.hash) history.replaceState(null, "", location.pathname);
  if (!token) return say("Verify Your ID", "After you send a booking request, your private link opens this page. You'll also find it in your confirmation email." + HELP);

  function load() {
    return api("").then(function (m) {
      me = m;
      if (["started", "processing", "retry"].indexOf(m.idStatus) >= 0) return api("/refresh", {}).then(function (r) { me.idStatus = r.idStatus; });
    }).then(draw);
  }
  load().catch(function (e) {
    if (/invalid or has expired/i.test(e.message)) say("This Link Has Expired", "We can send you a new one." + HELP);
    else say("We Couldn't Open Your Page", "Please check your connection and reload." + HELP);
  });

  function draw() {
    var s = me.idStatus, hi = me.name ? me.name + ", " : "", ok = s === "verified" || s === "in_person", open = !ok && s !== "review" && s !== "processing" && me.booking !== "CANCELLED";
    show("vStart", open && me.online); show("vOther", open && s !== "asked"); show("vCodes", false);
    $("vOtherH").textContent = me.online ? "Prefer not to use a face scan?" : "Set up your ID check";
    if (me.booking === "CANCELLED") return say("This Visit Was Cancelled", "There is nothing more to do here." + HELP);
    if (ok && me.clientCode) {
      $("vCrew").textContent = me.crewCode; $("vMine").textContent = me.clientCode; show("vCodes", true);
      return say("Your Visit Is Approved", me.cleaner ? "Your cleaner is " + me.cleaner + ". Match these codes at the door." : "Match these codes at the door. We'll tell you your cleaner's name before the visit.");
    }
    if (me.booking === "COMPLETED") return say("Thank You", "Your visit is finished.");
    if (ok) return say("You're Verified", hi + "your ID check is done. We'll review your request and send your door codes when the visit is approved.");
    if (s === "review") return say("We're Taking a Look", "Your ID was received. The name on it is a little different from your booking, so we're checking it personally. We'll contact you soon.");
    if (s === "processing") return say("Almost Done", "Your ID is being checked. This usually takes a minute or two. Reload this page to see the result.");
    if (s === "asked") return say("We'll Be in Touch", "We'll call or text you to set up your ID check. Have a government photo ID ready." + (me.online ? " You can also verify online now." : ""));
    say("Verify Your ID", me.online ? "Have your driver's license, state ID or passport ready. It takes a few minutes. We confirm every client and every cleaner before a visit is approved." : "We confirm every client and every cleaner before a visit is approved.");
    if (s === "retry") err("Stripe couldn't confirm your ID. Try again in good light with the whole ID in view." + HELP);
  }
  $("vGo").addEventListener("click", function () {
    err(""); if (!$("vOk").checked) return err("Please tick the box to agree to the ID check, or ask for a personal check below.");
    var b = this; b.disabled = true; b.textContent = "Opening Stripe\u2026";
    api("/start", { consent: true }).then(function (r) { if (r.url) location.href = r.url; else location.reload(); })
      .catch(function () { b.disabled = false; b.textContent = "Verify My ID"; err("We couldn't start the ID check. Please try again." + HELP); });
  });
  $("vAsk").addEventListener("click", function () {
    var b = this; err(""); b.disabled = true;
    api("/in-person", {}).then(function (r) { me.idStatus = r.idStatus; draw(); $("vMsg").scrollIntoView({ block: "center" }); })
      .catch(function () { err("We couldn't send that just now." + HELP); }).then(function () { b.disabled = false; });
  });
})();
