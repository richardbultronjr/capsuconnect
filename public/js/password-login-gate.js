/* Handle admin-issued temporary passwords before granting normal application access. */
(function () {
  "use strict";
  window.CAPSUHandleTemporaryLogin = function (result) {
    if (!result || !(result.passwordChangeRequired || result.user?.must_change_password)) return false;
    const token = result.token || result.accessToken || result.access_token;
    if (!token) return false;
    for (const key of ["capsuToken", "capsu_token", "token", "authToken", "accessToken", "jwt", "jwtToken", "capsuUser", "capsu_user", "user"]) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
    sessionStorage.setItem("capsuPasswordChangeToken", token);
    const role = String(result.user?.role || "student").toLowerCase();
    sessionStorage.setItem("capsuPasswordChangeRole", role);
    const redirect = new URLSearchParams(window.location.search).get("redirect") || "";
    const safe = /^\/meeting\/[A-Za-z0-9_-]{1,128}(?:\?[^#]*)?$/.test(redirect) ? redirect : "";
    window.location.replace("/change-password.html" + (safe ? `?redirect=${encodeURIComponent(safe)}` : ""));
    return true;
  };
})();
