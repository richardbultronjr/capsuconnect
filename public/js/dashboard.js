"use strict";

const DASHBOARD_API = "https://capsuconnect-api.onrender.com/api";
const dashboardToken = () => localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

async function loadAnnouncements() {
  const container = document.getElementById("announcementList");
  const count = document.getElementById("announcementCount");
  if (!container || !count) return;

  const token = dashboardToken();
  if (!token) {
    count.textContent = "0";
    container.innerHTML = '<div class="empty-state">Please <a href="/login.html">sign in</a> to view campus announcements.</div>';
    return;
  }

  try {
    const response = await fetch(`${DASHBOARD_API}/announcements`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) throw new Error(data.message || `Unable to load announcements (${response.status}).`);

    const announcements = Array.isArray(data.announcements) ? data.announcements : [];
    count.textContent = String(announcements.length);
    if (!announcements.length) {
      container.innerHTML = '<div class="empty-state">No campus announcements yet. Check back for updates.</div>';
      return;
    }

    container.innerHTML = announcements.slice(0, 8).map(item => `
      <article class="announcement-item">
        <h4>${escapeHtml(item.title || "Campus announcement")}</h4>
        <p>${escapeHtml(item.content || "")}</p>
        <div class="announcement-meta">
          <span>${escapeHtml(item.author || "CAPSU Connect")}</span>
          <time>${escapeHtml(formatDate(item.created_at))}</time>
        </div>
      </article>
    `).join("");
  } catch (error) {
    console.error("DASHBOARD ANNOUNCEMENTS ERROR:", error);
    count.textContent = "—";
    container.innerHTML = `<div class="empty-state" role="alert">${escapeHtml(error.message || "Unable to load announcements. Please try again later.")}</div>`;
  }
}

function loadUser() {
  const target = document.getElementById("headerUserName");
  if (!target) return;
  try {
    const user = JSON.parse(localStorage.getItem("capsuUser") || localStorage.getItem("capsu_user") || "null");
    const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim();
    target.textContent = name;
  } catch (error) {
    console.warn("Unable to read signed-in user details.", error);
  }
}

function logout() {
  const token = dashboardToken();
  let user = null;
  try { user = JSON.parse(localStorage.getItem("capsuUser") || localStorage.getItem("capsu_user") || "null"); } catch { /* ignore malformed cached profile */ }
  if (token && user?.id) {
    fetch(`${DASHBOARD_API}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ user_id: user.id })
    }).catch(() => {});
  }
  const keys = ["capsuToken", "capsu_token", "token", "authToken", "accessToken", "jwt", "jwtToken", "capsuUser", "capsu_user", "user", "currentUser", "capsuRole", "role"];
  for (const storage of [localStorage, sessionStorage]) for (const key of keys) storage.removeItem(key);
  window.location.replace("/login.html");
}

window.logout = logout;
document.addEventListener("DOMContentLoaded", () => {
  loadUser();
  loadAnnouncements();
});
