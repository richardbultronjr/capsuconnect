/*
 * CAPSU Connect client-side navigation guard.
 * Keeps authenticated users on the correct role dashboard when they
 * navigate back to a login page, and prevents cached dashboards from
 * remaining visible after logout.
 *
 * This improves browser navigation UX only. API authorization must still
 * be enforced by the backend.
 */
(function () {
  "use strict";

  const TOKEN_KEYS = [
    "capsuToken", "capsu_token", "token", "authToken",
    "accessToken", "jwt", "jwtToken"
  ];
  const USER_KEYS = [
    "capsuUser", "capsu_user", "user", "currentUser"
  ];

  const LOGIN_PATHS = new Set([
    "/login.html",
    "/student-login.html",
    "/staff-login.html"
  ]);

  function firstStored(keys) {
    for (const storage of [window.localStorage, window.sessionStorage]) {
      for (const key of keys) {
        try {
          const value = storage.getItem(key);
          if (value && String(value).trim()) return String(value).trim();
        } catch (_) {}
      }
    }
    return "";
  }

  function readUser() {
    const raw = firstStored(USER_KEYS);
    if (!raw) return null;
    try {
      const user = JSON.parse(raw);
      return user && typeof user === "object" ? user : null;
    } catch (_) {
      return null;
    }
  }

  function normalizeRole(value) {
    const role = String(value || "").trim().toLowerCase();
    if (role === "teacher") return "faculty";
    if (role === "administrator") return "admin";
    return role;
  }

  function dashboardFor(role) {
    switch (normalizeRole(role)) {
      case "admin":
      case "staff":
        return "/admin/admin.html";
      case "faculty":
        return "/faculty/faculty.html";
      case "student":
        return "/student/student.html";
      default:
        return "";
    }
  }

  function loginForPath(path) {
    if (path.startsWith("/admin/")) return "/staff-login.html";
    return "/login.html";
  }

  function protectedRoleForPath(path) {
    if (path.startsWith("/admin/") && path.endsWith(".html")) return "admin";
    if (path.startsWith("/faculty/") && path.endsWith(".html")) return "faculty";
    if (path.startsWith("/student/") && path.endsWith(".html")) return "student";
    return "";
  }

  function navigateReplace(target) {
    if (target && window.location.pathname !== target) {
      window.location.replace(target);
    }
  }

  function reconcileNavigation() {
    const path = window.location.pathname || "/";
    const token = firstStored(TOKEN_KEYS);
    const user = readUser();
    const role = normalizeRole(user && user.role);
    const home = dashboardFor(role);
    const authenticated = Boolean(token && user && home);

    // If the browser Back button restores a login page from cache,
    // route an existing authenticated session back to its own dashboard.
    if (LOGIN_PATHS.has(path)) {
      if (authenticated) {
        const redirect = new URLSearchParams(window.location.search).get("redirect") || "";
        const safe = /^\/meeting\/[A-Za-z0-9_-]{1,128}(?:\?[^#]*)?$/.test(redirect);
        navigateReplace(safe ? redirect : home);
      }
      return;
    }

    // Protect dashboard HTML pages on fresh loads and BFCache restores.
    const expectedRole = protectedRoleForPath(path);
    if (!expectedRole) return;

    if (!authenticated) {
      navigateReplace(loginForPath(path));
      return;
    }

    const allowed = expectedRole === "admin"
      ? role === "admin" || role === "staff"
      : role === expectedRole;

    if (!allowed) navigateReplace(home);
  }

  // Run immediately in the document head, and re-check when a page is
  // restored by the browser's Back/Forward cache.
  reconcileNavigation();
  window.addEventListener("pageshow", reconcileNavigation);
  window.addEventListener("popstate", reconcileNavigation);
  window.addEventListener("storage", function (event) {
    if (!event || TOKEN_KEYS.includes(event.key) || USER_KEYS.includes(event.key)) {
      reconcileNavigation();
    }
  });
})();
