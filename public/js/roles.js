"use strict";

const API_BASE = "https://capsuconnect-api.onrender.com/api";
const getToken = () => localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

async function loadRoles() {
  const container = document.getElementById("roles");
  if (!container) return;
  const token = getToken();
  if (!token) {
    container.textContent = "Please log in as an administrator to view role statistics.";
    return;
  }
  container.textContent = "Loading roles...";
  try {
    const response = await fetch(`${API_BASE}/roles`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`);
    const roles = data.roles || [];
    container.innerHTML = roles.length ? roles.map(role => `<div class="admin-card"><h2>${escapeHtml(role.role)}</h2><p>Users: ${Number(role.user_count) || 0}</p></div>`).join("") : "<p>No roles found.</p>";
  } catch (error) {
    console.error("LOAD ROLES ERROR:", error);
    container.textContent = error.message;
  }
}

function logout() {
  const keys = ["capsuToken", "capsu_token", "token", "authToken", "accessToken", "jwt", "jwtToken", "capsuUser", "capsu_user", "user", "currentUser", "capsuRole", "role"];
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of keys) storage.removeItem(key);
  }
  window.location.replace("/staff-login.html");
}

window.loadRoles = loadRoles;
window.logout = logout;
document.addEventListener("DOMContentLoaded", loadRoles);
