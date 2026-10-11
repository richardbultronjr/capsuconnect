"use strict";
const API_BASE = "https://capsuconnect-api.onrender.com/api";
const getToken = () => localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
async function loadAnnouncements() {
  const container = document.getElementById("announcements");
  if (!container) return;
  container.innerHTML = "<p>Loading announcements...</p>";
  const auth = getToken();
  if (!auth) { container.innerHTML = '<p>Please <a href="/login.html">sign in</a> to view announcements.</p>'; return; }
  try {
    const response = await fetch(`${API_BASE}/announcements`, { headers: { Authorization: `Bearer ${auth}` } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`);
    const items = data.announcements || [];
    container.innerHTML = items.length ? items.map(a => `<article class="announcement-card" style="margin:12px 0;padding:18px;border:1px solid #ddd;border-radius:12px"><h2>${esc(a.title)}</h2><p style="white-space:pre-wrap">${esc(a.content)}</p><small>By ${esc(a.author || "CAPSU")} · ${a.created_at ? esc(new Date(a.created_at).toLocaleString()) : ""}</small></article>`).join("") : "<p>No announcements available.</p>";
  } catch (error) {
    console.error("LOAD ANNOUNCEMENTS ERROR:", error);
    container.innerHTML = `<p role="alert">${esc(error.message)}</p>`;
  }
}
function logout() {
  const auth = getToken();
  const user = (() => { try { return JSON.parse(localStorage.getItem("capsuUser") || "null"); } catch { return null; } })();
  if (auth && user?.id) fetch(`${API_BASE}/auth/logout`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth}` }, body: JSON.stringify({ user_id: user.id }) }).catch(() => {});
  localStorage.removeItem("capsuToken"); localStorage.removeItem("token"); localStorage.removeItem("capsuUser"); localStorage.removeItem("capsu_user");
  window.location.href = "/login.html";
}
window.logout = logout;
document.addEventListener("DOMContentLoaded", loadAnnouncements);
