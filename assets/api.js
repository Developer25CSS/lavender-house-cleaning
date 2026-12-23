/* ============================================================
   Shared API helper. Points at the Cloudflare Worker backend
   (see lavender-house-cleaning-api README).
   ============================================================ */
var API_BASE = "https://api.lavenderhousecleaning.company";

function apiFetch(path, options) {
  options = options || {};
  options.credentials = "include";
  options.headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
  return fetch(API_BASE + path, options).then(function (res) {
    return res.json().catch(function () { return {}; }).then(function (data) {
      // "field" says which box to fix (a fake phone or email), so forms can show it instead of a "try again".
      if (!res.ok) throw Object.assign(new Error(data.error || "Request failed"), { field: data.field || "" });
      // After a booking, remember its private ID check link in this browser tab only (verify.html).
      if (data.verifyToken) { try { sessionStorage.setItem("lh_verify", data.verifyToken); } catch (e) {} }
      return data;
    });
  });
}

/* Real phone numbers only. Same rule as src/contact-check.js in the API. */
function LH_phoneOk(v) {
  var s = String(v || "").trim().replace(/\s*(?:x|ext\.?|extension)\s*\d+$/i, ""), d = s.replace(/\D/g, "");
  if (/^(\d)\1+$/.test(d)) return false;
  if (/^\+(?!1)/.test(s)) return d.length >= 8 && d.length <= 15;
  if (d.length === 11 && d[0] === "1") d = d.slice(1);
  return /^[2-9][0-8]\d[2-9]\d{6}$/.test(d) && !/^.11/.test(d) && !/^555/.test(d) && !/^...(?:.11|555(?:01|1212))/.test(d) && !/^...(\d)\1{6}$/.test(d);
}
/* Answers "" when the phone and email look real, or the message to show. A failed connection never blocks anyone. */
function LH_checkContact(phone, email) {
  return apiFetch("/api/check-contact", { method: "POST", body: JSON.stringify({ phone: phone, email: email }) }).then(function () { return ""; }, function (e) { return e.field ? e.message : ""; });
}

(function () {
  var link = document.getElementById("navAccountLink");
  if (!link || !API_BASE) return;
  apiFetch("/api/auth/me").then(function (user) {
    link.textContent = "My Account";
    link.href = user.role === "STAFF" || user.role === "ADMIN" ? "staff/dashboard.html" : "account.html";
  }).catch(function () {
    /* not logged in — leave the default Login link as-is */
  });
})();
