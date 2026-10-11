"use strict";
const API_BASE = "https://capsuconnect-api.onrender.com/api";
const token = () => localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
async function api(path, options = {}) {
  const auth = token();
  const response = await fetch(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`, {
    ...options,
    headers: { ...(options.headers || {}), ...(options.body ? { "Content-Type": "application/json" } : {}), ...(auth ? { Authorization: `Bearer ${auth}` } : {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`);
  return data;
}
async function loadUsers() {
  const container = document.getElementById("usersContainer");
  container.innerHTML = "<p>Loading users...</p>";
  try {
    const params = new URLSearchParams();
    const search = document.getElementById("search")?.value.trim();
    const status = document.getElementById("status")?.value;
    const role = document.getElementById("role")?.value;
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (role && ["admin", "faculty", "student"].includes(role)) params.set("role", role);
    const data = await api(`/users?${params.toString()}`);
    const users = data.users || [];
    if (!users.length) { container.innerHTML = "<p>No matching users found.</p>"; return; }
    container.innerHTML = `<div style="overflow-x:auto"><table class="users-table" style="width:100%;border-collapse:collapse"><thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Course / Department</th><th>Status</th><th>Actions</th></tr></thead><tbody>${users.map(user => `<tr><td>${esc(`${user.first_name || ""} ${user.last_name || ""}`.trim())}</td><td>${esc(user.username)}</td><td>${esc(user.email)}</td><td>${esc(user.role)}</td><td>${esc(user.course || user.department || "—")}</td><td>${esc(user.account_status || "pending")}</td><td>${user.account_status === "pending" ? `<button type="button" data-action="approve" data-id="${Number(user.id)}">Approve</button> <button type="button" data-action="reject" data-id="${Number(user.id)}">Reject</button>` : ""}</td></tr>`).join("")}</tbody></table></div>`;
    container.querySelectorAll("button[data-action]").forEach(button => button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await api(`/users/${button.dataset.id}/${button.dataset.action}`, { method: "PUT", body: JSON.stringify({}) });
        await loadUsers();
      } catch (error) { alert(error.message); button.disabled = false; }
    }));
  } catch (error) {
    console.error("LOAD USERS ERROR:", error);
    container.innerHTML = `<p role="alert">${esc(error.message)}. Make sure you are logged in as an administrator.</p>`;
  }
}
function logout() {
  const auth = token();
  const current = localStorage.getItem("capsuUser");
  let userId;
  try { userId = JSON.parse(current || "null")?.id; } catch { userId = null; }
  if (auth && userId) fetch(`${API_BASE}/auth/logout`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth}` }, body: JSON.stringify({ user_id: userId }) }).catch(() => {});
  localStorage.removeItem("capsuToken"); localStorage.removeItem("token"); localStorage.removeItem("capsuUser"); localStorage.removeItem("capsu_user");
  window.location.href = "/login.html";
}
window.loadUsers = loadUsers;
window.logout = logout;
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("search")?.addEventListener("keydown", event => { if (event.key === "Enter") loadUsers(); });
  loadUsers();
});
