// Private-site switch. OFF unless the owner saves a secret named SITE_ACCESS_CODE
// in Cloudflare (Workers & Pages > this site > Settings > Variables and Secrets).
// When it is on, visitors need the code to open the site. Nothing about them is recorded.
// To share access: https://lavenderhousecleaning.company/?access=THE-CODE
const COOKIE = "lh_access", DAYS = 30;
// Always open: legal pages, sign-in, and private links that already carry their own key.
const OPEN = /^\/(privacy|terms|refund-policy|login|forgot-password|set-password|verify|signoff|contractor-agreement|contractor-test|staff|robots\.txt)(\.html|\/|$)/;

async function sign(code) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("lavender-house-cleaning-access-v1"));
  return Array.from(new Uint8Array(s)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function page(wrong) {
  return new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Private Site | Lavender House Cleaning</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/look.css"></head><body><main style="max-width:520px;margin:0 auto;padding:64px 20px;"><img src="/brand/logo-760.webp" alt="Lavender House Cleaning" width="180" height="180"><h1 style="font-size:2.6rem;margin:24px 0 10px;">Welcome</h1><p>This site is open by invitation. Enter your access code, or call or text <a href="tel:14425880028" style="color:var(--lav-700);font-weight:700;">442.588.0028</a> and we'll help you.</p><form method="post" action="/_access"><div class="field"><label for="code">Access code</label><input id="code" name="code" type="password" autocomplete="off" required maxlength="100"${wrong ? ' aria-describedby="bad" autofocus' : ""}></div>${wrong ? '<p id="bad" role="alert" style="color:#8c1d18;font-weight:700;">That code did not match. Please try again.</p>' : ""}<button class="btn btn-primary" type="submit">Enter</button></form><p class="note" style="text-align:left;margin-top:22px;">A cookie remembers your access for ${DAYS} days. See our <a href="/privacy" style="color:var(--lav-700);font-weight:700;">Privacy Policy</a>.</p></main></body></html>`,
    { status: wrong ? 403 : 401, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } });
}
export async function onRequest({ request, env, next }) {
  const code = String(env.SITE_ACCESS_CODE || "").trim(), url = new URL(request.url);
  if (!code) return url.pathname === "/_access" ? Response.redirect(url.origin + "/", 303) : next();
  const pass = await sign(code);
  const letIn = (to) => new Response(null, { status: 303, headers: { Location: to, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "Set-Cookie": `${COOKIE}=${pass}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` } });
  // Compare fingerprints, not the codes themselves.
  const right = async (v) => (await sign(String(v || "").trim() || "-")) === pass;
  if (url.pathname === "/_access") {
    if (request.method !== "POST") return Response.redirect(url.origin + "/", 303);
    const f = await request.formData().catch(() => null);
    if (f && await right(f.get("code"))) return letIn("/");
    await new Promise((r) => setTimeout(r, 1500)); // slows down guessing
    return page(true);
  }
  if (url.searchParams.has("access")) {
    const ok = await right(url.searchParams.get("access")); url.searchParams.delete("access");
    if (ok) return letIn(url.pathname + url.search);
  }
  if (OPEN.test(url.pathname) || (request.headers.get("Cookie") || "").split(/;\s*/).includes(`${COOKIE}=${pass}`)) return next();
  return page(false);
}
