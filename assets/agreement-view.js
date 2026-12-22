/* Draws an agreement and its signatures. Used by the signing page and the staff dashboard.
   The agreement text itself comes from the server and is never in this repo. */
window.LHAgreement = (function () {
  "use strict";
  function add(p, tag, text, cls) { var e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; p.appendChild(e); return e; }
  function isCaps(t) { return t.length > 40 && t === t.toUpperCase(); }
  function when(iso) { return new Date(iso).toLocaleString("en-US", { timeZone: "America/Denver", dateStyle: "long", timeStyle: "short" }) + " (Colorado time)"; }
  function draw(box, text, who) {
    box.textContent = "";
    var stamp = "Confidential \u00b7 " + who + " \u00b7 " + new Date().toLocaleDateString("en-US", { dateStyle: "long" });
    var safe = stamp.replace(/[<>&"']/g, " ");
    box.style.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="330" height="230"><text x="165" y="115" text-anchor="middle" transform="rotate(-24 165 115)" font-family="Arial" font-size="12" fill="#5b3a7d" fill-opacity=".2">' + safe + "</text></svg>").replace(/'/g, "%27") + '")';
    add(box, "p", stamp, "ca-stamp");
    var ul = null, first = true;
    text.split(/\r?\n/).forEach(function (raw) {
      var t = raw.trim(); if (!t) { ul = null; return; }
      var li = t.match(/^[-\u2022*]\s+(.*)/);
      if (li) { if (!ul) ul = add(box, "ul", ""); add(ul, "li", li[1]); return; }
      ul = null;
      if (first) { add(box, "h2", t); first = false; }
      else if (/^\d{1,2}\.\s+[A-Z].{0,70}$/.test(t) && !/[.;:]$/.test(t)) add(box, "h3", t);
      else add(box, "p", t, isCaps(t) ? "caps" : "");
    });
  }
  function signatures(box, s) {
    var d = add(box, "div", "", "ca-sig");
    add(d, "h3", "Signatures");
    if (s.partyType === "company") { add(d, "p", "Contractor: " + s.business); add(d, "p", "By: " + s.signerName + ", " + s.signerTitle); }
    else add(d, "p", "Contractor: " + s.signerName + (s.business && s.business !== s.signerName ? ", doing business as " + s.business : ""));
    add(d, "p", "Initials on the Colorado notice: " + s.initials);
    add(d, "p", "Signed electronically on " + when(s.signedAt));
    if (s.coSignedAt) { add(d, "p", "Lavender House Cleaning Inc: " + s.coName + ", " + s.coTitle); add(d, "p", "Signed electronically on " + when(s.coSignedAt)); }
    else add(d, "p", "Lavender House Cleaning Inc: signature to follow");
    add(d, "p", "Version " + s.version + " \u00b7 Document fingerprint: " + s.hash, "note");
  }
  return { draw: draw, signatures: signatures, caps: function (text) { return text.split(/\r?\n/).map(function (t) { return t.trim(); }).filter(isCaps); } };
})();
