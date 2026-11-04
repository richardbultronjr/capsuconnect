(() => {
  "use strict";
  const API_ORIGIN = "https://capsuconnect-api.onrender.com";
  const $id = (id) => document.getElementById(id);
  const TOKEN_KEYS = ["capsuToken", "token", "authToken", "capsu_token"];
  const USER_KEYS = ["capsuUser", "user", "capsu_user"];

  function stored(keys) {
    for (const store of [localStorage, sessionStorage]) for (const k of keys) {
      try { const v = store.getItem(k); if (v && v.trim()) return v.trim(); } catch (_) {}
    }
    return "";
  }
  const getToken = () => stored(TOKEN_KEYS);
  function getUser() { try { return JSON.parse(stored(USER_KEYS) || "null"); } catch (_) { return null; } }
  function saveUser(user) {
    const json = JSON.stringify(user);
    for (const store of [localStorage, sessionStorage]) for (const k of USER_KEYS) {
      try { if (store.getItem(k) || (store === localStorage && k === "capsuUser")) store.setItem(k, json); } catch (_) {}
    }
  }

  function initialsOf(user) {
    const parts = [user?.first_name, user?.last_name].filter(Boolean);
    let t = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0]
      : String(parts[0] || user?.username || user?.email || "").slice(0, 2);
    t = t.trim().toUpperCase();
    return t || (String(user?.role || "").toLowerCase() === "admin" ? "AD" : "?");
  }

  function url(value) {
    if (typeof value !== "string" || !value) return "";
    if (/^https?:\/\//i.test(value)) return value;
    return value.startsWith("/assets/") ? API_ORIGIN + value : "";
  }

  function placeholder(initials) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="104" height="104" viewBox="0 0 104 104"><rect width="104" height="104" fill="#1f5b9b"/><text x="52" y="52" text-anchor="middle" dominant-baseline="central" font-family="Arial" font-size="38" font-weight="700" fill="#fff">${String(initials || "?").replace(/[<&>]/g, "")}</text></svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }

  // Shows the photo if there is one, otherwise the initials.
  function render(el, initials, avatarPath) {
    if (!el) return;
    const u = url(avatarPath);
    if (el.tagName === "IMG") {
      el.onerror = () => { el.onerror = null; el.src = placeholder(initials); };
      el.src = u || placeholder(initials);
      return;
    }
    if (!u) { el.classList.remove("has-profile-photo"); el.textContent = initials || ""; return; }
    const img = new Image();
    img.alt = "Profile photo";
    img.onerror = () => { el.classList.remove("has-profile-photo"); el.textContent = initials || ""; };
    img.onload = () => { el.classList.add("has-profile-photo"); el.replaceChildren(img); };
    img.src = u;
  }

  // Center-crops to a square, 512px max, JPEG (white behind transparent PNGs).
  async function prepare(file) {
    if (!file) throw new Error("Choose an image first.");
    if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
    if (file.size > 12 * 1024 * 1024) throw new Error("Choose an image smaller than 12 MB.");
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error("That image could not be read. Try a JPG or PNG."));
        i.src = objectUrl;
      });
      const size = Math.min(img.naturalWidth, img.naturalHeight);
      const out = Math.min(512, size);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = out;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, out, out);
      ctx.drawImage(img, (img.naturalWidth - size) / 2, (img.naturalHeight - size) / 2, size, size, 0, 0, out, out);
      return canvas.toDataURL("image/jpeg", 0.88);
    } finally { URL.revokeObjectURL(objectUrl); }
  }

  async function upload(file) {
    const image = await prepare(file);
    const token = getToken();
    if (!token) throw new Error("Please sign in again.");
    let response;
    try {
      response = await fetch(`${API_ORIGIN}/api/profile/avatar`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ image })
      });
    } catch (_) { throw new Error("Cannot reach the CAPSU Connect server."); }
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) throw new Error(data.message || "Unable to upload profile photo.");
    saveUser({ ...(getUser() || {}), avatar: data.avatar });   // meetings read this
    return data;
  }

  window.CapsuAvatar = { url, render, initialsOf, placeholder, prepare, upload, getUser, saveUser };

  // ---- Admin page wiring (admin.html has no JS for this) ----
  function initAdmin() {
    const sidebarAvatar = $id("sidebarAvatar");
    const input = $id("adminProfilePhotoInput");
    if (!sidebarAvatar || !input) return;
    const paint = () => {
      const user = getUser() || {};
      const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "Administrator";
      const ini = initialsOf(user);
      for (const id of ["adminName", "sidebarAdminName"]) if ($id(id)) $id(id).textContent = name;
      render($id("headerAvatar"), ini, user.avatar);
      render(sidebarAvatar, ini, user.avatar);
      render($id("adminProfilePhotoPreview"), ini, user.avatar);
    };
    paint();
    sidebarAvatar.style.cursor = "pointer";
    sidebarAvatar.title = "Change profile photo";
    sidebarAvatar.addEventListener("click", () => window.showSection && window.showSection("adminProfile"));

    const button = $id("adminUploadPhoto"), status = $id("adminProfilePhotoStatus");
    button.addEventListener("click", async () => {
      button.disabled = true; button.textContent = "Uploading…"; status.textContent = "";
      try {
        await upload(input.files[0]);
        input.value = ""; status.textContent = "Profile photo updated."; paint();
      } catch (e) { status.textContent = e.message; }
      finally { button.disabled = false; button.textContent = "Upload photo"; }
    });
  }
  document.addEventListener("DOMContentLoaded", initAdmin);
})();