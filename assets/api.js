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
      if (!res.ok) throw new Error(data.error || "Request failed");
      // After a booking, remember its private ID check link in this browser tab only (verify.html).
      if (data.verifyToken) { try { sessionStorage.setItem("lh_verify", data.verifyToken); } catch (e) {} }
      return data;
    });
  });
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
