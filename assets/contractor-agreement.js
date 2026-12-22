/* Private contractor page: ID check -> read and sign -> copy.
   Every step is checked again on the server; this page only shows what the server allows. */
(function () {
  "use strict";
  var KEY = "lhc_agreement_v1", HELP = " Call or text 442.588.0028 and we'll help.", me, doc, token;
  function $(id) { return document.getElementById(id); }
  function show(id, on) { $(id).style.display = on ? "" : "none"; }
  function err(m) { $("err").textContent = m; $("err").classList.toggle("on", !!m); if (m) $("err").focus(); }
  function stop(title, text) {
    show("flow", false); $("msg").style.display = ""; $("msg").textContent = "";
    var h = document.createElement("h1"), p = document.createElement("p"); h.textContent = title; p.textContent = text; p.className = "lede";
    $("msg").appendChild(h); $("msg").appendChild(p);
  }
  function api(path, method, body) {
    return apiFetch("/api/contractor/me" + path, { method: method || "GET", headers: { "X-Contract-Token": token }, body: body ? JSON.stringify(body) : undefined });
  }
  function step(n, title) {
    $("msg").style.display = "none"; show("flow", true);
    [1, 2, 3].forEach(function (i) { if (i === n) $("s" + i).setAttribute("aria-current", "step"); else $("s" + i).removeAttribute("aria-current"); });
    show("p1", n === 1); show("partyForm", false); show("p2", n > 1); show("signForm", n === 2); show("editBtn", n === 2); show("readNote", n === 2);
    $("title").textContent = title;
  }

  // The private code sits after "#". Remember it for this tab only, then clear it from the address bar.
  token = location.hash.slice(1);
  try { if (token) sessionStorage.setItem(KEY, token); else token = sessionStorage.getItem(KEY) || ""; } catch (e) {}
  if (location.hash) history.replaceState(null, "", location.pathname);
  if (!token) return stop("Open Your Private Link", "This page opens only from the private link we send you after you're approved.");

  api("").then(function (m) {
    me = m; $("who").textContent = m.name;
    if (m.status !== "SIGNED" && (m.idStatus === "started" || m.idStatus === "processing" || m.idStatus === "retry"))
      return api("/verify/refresh", "POST", {}).then(function (r) { me.idStatus = r.idStatus; });
  }).then(route).catch(function (e) {
    if (/invalid or has expired/i.test(e.message)) stop("This Link Has Expired", "Private links work for 24 hours. We can send you a new one." + HELP);
    else stop("We Couldn't Open Your Page", "Please check your connection and reload." + HELP);
  });

  function route() {
    if (me.status === "SIGNED") return api("/copy").then(copy);
    if (me.idStatus === "verified") return me.party ? api("/agreement").then(read) : details();
    step(1, "First, Verify Your ID");
    if (me.idStatus === "review" || me.idStatus === "processing") {
      show("idCard", false);
      $("idText").textContent = me.idStatus === "review"
        ? "Thank you, your ID was received. The name on it is a little different from your application, so we're checking it personally. We'll contact you soon."
        : "Thank you, your ID is being checked. This usually takes a minute or two. Reload this page to see the result.";
    } else if (me.idStatus === "retry") err("Stripe couldn't confirm your ID. Try again in good light with the whole ID in view." + HELP);
  }

  $("idBtn").addEventListener("click", function () {
    err(""); if (!$("idOk").checked) return err("Please tick the box to agree to the ID check, or call us to check your ID in person.");
    var b = this; b.disabled = true; b.textContent = "Opening Stripe\u2026";
    api("/verify", "POST", { consent: true }).then(function (r) { if (r.url) location.href = r.url; else location.reload(); })
      .catch(function () { b.disabled = false; b.textContent = "Verify My ID"; err("We couldn't start the ID check. Please try again." + HELP); });
  });

  // ---- who is signing: a person or a company ----
  function pick(t) {
    show("pFields", !!t); show("pPerson", t === "person"); show("pCompany", t === "company");
    [].forEach.call($("partyForm").elements.ptype, function (r) { r.checked = r.value === t; });
  }
  function details() {
    var p = me.party || {};
    step(2, "Your Details"); show("p2", false); show("signForm", false); show("partyForm", true);
    $("pLegal").textContent = me.name;
    $("cName").value = p.type === "company" ? p.legalName : (me.business || ""); $("cType").value = p.entity || ""; $("cState").value = p.formedIn || "Colorado"; $("cTitle").value = p.title || "";
    $("pTrade").value = p.tradeName || ""; $("aStreet").value = p.street || ""; $("aCity").value = p.city || ""; $("aState").value = p.state || "Colorado"; $("aZip").value = p.zip || "";
    pick(p.type || "");
  }
  $("partyForm").addEventListener("change", function (e) { if (e.target.name === "ptype") { err(""); pick(e.target.value); if (e.target.value === "person" && !$("pTrade").value) $("pTrade").value = me.business || ""; else if (e.target.value === "company" && $("pTrade").value === me.business) $("pTrade").value = ""; } });
  $("partyForm").addEventListener("submit", function (e) {
    e.preventDefault(); err("");
    var f = this, t = f.elements.ptype.value, need = (t === "company" ? [["cName", "the company's legal name"], ["cType", "the type of company"], ["cTitle", "your title"]] : [])
      .concat([["aStreet", "your mailing address"], ["aCity", "your city"]]).filter(function (x) { return !$(x[0]).value.trim(); })[0];
    if (need) { err("Please add " + need[1] + "."); $(need[0]).focus(); return; }
    if (!/^\d{5}(-\d{4})?$/.test($("aZip").value.trim())) { err("Please add a 5-digit ZIP code."); $("aZip").focus(); return; }
    $("pBtn").disabled = true;
    api("/details", "POST", { type: t, legalName: $("cName").value, entity: $("cType").value, formedIn: $("cState").value, title: $("cTitle").value, tradeName: $("pTrade").value,
      street: $("aStreet").value, city: $("aCity").value, state: $("aState").value, zip: $("aZip").value })
      .then(function (r) { me.party = r.party; return api("/agreement"); }).then(function (d) { read(d); window.scrollTo(0, 0); $("title").focus(); })
      .catch(function (x) { err((x.message || "We couldn't save your details") + "." + HELP); }).then(function () { $("pBtn").disabled = false; });
  });
  $("editBtn").addEventListener("click", function () { err(""); details(); window.scrollTo(0, 0); $("title").focus(); });

  function read(d) {
    doc = d; step(2, "Read and Sign"); LHAgreement.draw($("doc"), d.text, me.name);
    $("notice").textContent = "";
    LHAgreement.caps(d.text).forEach(function (t) { var p = document.createElement("p"); p.textContent = t; $("notice").appendChild(p); });
    var co = me.party.type === "company";
    $("signFor").textContent = co ? "Signing for " + me.party.legalName + " as " + me.party.title + "." : "Signing as " + me.party.legalName + (me.party.tradeName ? ", doing business as " + me.party.tradeName : "") + ".";
    $("agreeText").textContent = co ? "I have read this agreement, I have the authority to sign for " + me.party.legalName + ", and the company agrees to it." : "I have read this agreement and I agree to it.";
    $("gElec").checked = $("gAgree").checked = false;
  }

  $("signForm").addEventListener("submit", function (e) {
    e.preventDefault(); err("");
    var need = !$("gInit").value.trim() ? "gInit" : !$("gName").value.trim() ? "gName" : "";
    if (need) { err("Please fill in your " + { gInit: "initials", gName: "full legal name" }[need] + "."); $(need).focus(); return; }
    if (!$("gElec").checked || !$("gAgree").checked) return err("Please tick both boxes to sign.");
    var b = $("signBtn"); b.disabled = true; b.textContent = "Signing\u2026";
    api("/sign", "POST", { hash: doc.hash, name: $("gName").value, initials: $("gInit").value, electronic: true, agree: true })
      .then(function (s) { copy(s); window.scrollTo(0, 0); $("title").focus(); })
      .catch(function (x) { b.disabled = false; b.textContent = "Sign the Agreement"; err((x.message || "We couldn't save your signature") + (/[.]$/.test(x.message) ? "" : ".") + HELP); });
  });

  function copy(s) {
    step(3, s.coSignedAt ? "Signed by Both Sides" : "Thank You, You've Signed");
    LHAgreement.draw($("doc"), s.text, me.name); LHAgreement.signatures($("doc"), s);
    $("printBtn").textContent = "Save or Print My Copy"; $("printBtn").className = "btn btn-primary";
  }
  $("printBtn").addEventListener("click", function () { window.print(); });
})();
