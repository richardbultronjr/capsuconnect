/* Keep a public meeting invitation URL across sign-in and registration. */
(() => {
  "use strict";
  const fromQuery = new URLSearchParams(window.location.search).get("redirect") || "";
  // Only local CAPSU meeting routes, never arbitrary URLs or //other-host.
  const invite = /^\/meeting\/[A-Za-z0-9_-]{1,128}(?:\?[^#]*)?$/.test(fromQuery) ? fromQuery : "";
  if (!invite) return;
  const withInvite = url => {
    const item = new URL(url, window.location.origin);
    if (item.origin !== window.location.origin) return url;
    item.searchParams.set("redirect", invite);
    return item.pathname + item.search + item.hash;
  };
  document.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute("href") || "";
    if (/^\/(?:student-login|staff-login|login|register|pending)\.html(?:\?|$)/.test(href)) a.href = withInvite(href);
  });
  const box = document.createElement("div");
  box.className = "capsu-invite-context";
  box.setAttribute("role", "status");
  box.textContent = window.location.pathname.endsWith("pending.html")
    ? "Your meeting invitation has been saved in this link. You can join after an administrator approves your account and you sign in."
    : "Meeting invitation detected. Sign in to continue to your meeting, or register if you do not have an account yet.";
  const target = document.querySelector(".login-card, .register-container, .register-card, .pending-card, main");
  if (target) target.insertBefore(box, target.firstChild);
})();
