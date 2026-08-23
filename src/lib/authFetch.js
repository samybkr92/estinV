/**
 * Attaches the session token to our own API calls.
 *
 * The app makes ~40 fetch() calls spread across the pages. Rather than thread a
 * client through every one, this patches fetch once at startup and adds the
 * Authorization header when — and only when — the request targets our API.
 * Requests to Google, Cloudinary or anywhere else are left untouched.
 *
 * The token is read per call rather than captured, so signing in or out takes
 * effect immediately without a reload.
 */
const API_BASE = import.meta.env.VITE_API_URL || "";

function isOurApi(url) {
  try {
    const u = new URL(url, window.location.origin);
    const sameOrigin = u.origin === window.location.origin;
    const onApiBase  = API_BASE && u.origin === new URL(API_BASE).origin;
    return (sameOrigin || onApiBase) && u.pathname.startsWith("/api/");
  } catch {
    return false;
  }
}

export function installAuthFetch() {
  const original = window.fetch;
  if (original.__estinventsPatched) return;

  const patched = (input, init = {}) => {
    const url = typeof input === "string" ? input : input?.url;
    if (!url || !isOurApi(url)) return original(input, init);

    const token = localStorage.getItem("estinvents_token");
    if (!token) return original(input, init);

    const headers = new Headers(init.headers || (typeof input !== "string" ? input.headers : undefined));
    if (!headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
    return original(input, { ...init, headers });
  };

  patched.__estinventsPatched = true;
  window.fetch = patched;
}
