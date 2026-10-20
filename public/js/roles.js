"use strict";
const API_BASE = "https://capsuconnect-api.onrender.com/api";
const getToken = () => localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
let roleUsers = [];
async function api(path, options = {}) {
  const token = getToken();
  if (!token) throw new Error("Please sign in as an administrator.");
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`);
  return data;
}
function roleUserName(user) { return [user.first_name, user.last_name].filter(Boolean).join(" ").trim() || user.username || user.email || `User ${user.id}`; }
function showRoleError(message) { const el = document.getElementById("rolesError"); if (el) el.textContent = message || ""; }
async function loadRoles() {
  const container = document.getElementById("roles");
  if (!container) return;
  container.innerHTML = "<p>Loading role statistics...</p>";
  showRoleError("");
  try {
    const data = await api("/roles");
    const roles = data.roles || [];
    container.innerHTML = `<div class="admin-grid role-stats">${roles.map(item => `<article class="admin-card"><h2>${escapeHtml(item.role)}</h2><p><strong>${Number(item.user_count) || 0}</strong> assigned account(s)</p><p>${item.role === "admin" ? "Administrator access" : item.role === "faculty" ? "Faculty portal access" : "Student portal access"}</p></article>`).join("")}</div>`;
    await loadRoleUsers();
  } catch (error) { console.error("LOAD ROLES ERROR:", error); container.innerHTML = ""; showRoleError(error.message); }
}
async function loadRoleUsers() {
  const body = document.getElementById("roleUsersTable");
  if (!body) return;
  body.innerHTML = '<tr><td colspan="5">Loading users...</td></tr>';
  try {
    const query = encodeURIComponent(document.getElementById("roleUserSearch")?.value.trim() || "");
    const data = await api(`/users${query ? `?search=${query}` : ""}`);
    roleUsers = data.users || [];
    if (!roleUsers.length) { body.innerHTML = '<tr><td colspan="5">No users found.</td></tr>'; return; }
    const me = JSON.parse(localStorage.getItem("capsuUser") || "null");
    body.innerHTML = roleUsers.map(user => {
      const self = Number(me?.id) === Number(user.id);
      const role = ["student", "faculty", "admin"].includes(user.role) ? user.role : "student";
      return `<tr><td>${Number(user.id)}</td><td>${escapeHtml(roleUserName(user))}</td><td>${escapeHtml(user.email || "-")}</td><td><select id="roleSelect-${Number(user.id)}" ${self ? "disabled title='You cannot change your own role here'" : ""}><option value="student" ${role === "student" ? "selected" : ""}>Student</option><option value="faculty" ${role === "faculty" ? "selected" : ""}>Faculty</option><option value="admin" ${role === "admin" ? "selected" : ""}>Admin</option></select></td><td><button class="btn primary" type="button" onclick="saveUserRole(${Number(user.id)})" ${self ? "disabled" : ""}>Save role</button></td></tr>`;
    }).join("");
  } catch (error) { console.error("LOAD ROLE USERS ERROR:", error); body.innerHTML = `<tr><td colspan="5">${escapeHtml(error.message)}</td></tr>`; }
}
async function saveUserRole(id) {
  const select = document.getElementById(`roleSelect-${Number(id)}`);
  if (!select) return;
  if (!confirm(`Change this user's role to ${select.value}?`)) return;
  try {
    const result = await api(`/users/${Number(id)}/role`, { method: "PUT", body: JSON.stringify({ role: select.value }) });
    showRoleError(result.message || "Role updated successfully.");
    await loadRoles();
  } catch (error) { showRoleError(error.message); }
}

const PERMISSION_LABELS = {
  admin: { manage_users: "Manage users", approve_registrations: "Approve registrations", manage_roles: "Manage roles", manage_meetings: "Manage meetings", publish_announcements: "Publish announcements", manage_guest_access: "Manage guest access", manage_email_lists: "Manage email lists" },
  faculty: { create_meetings: "Create class meetings", manage_own_meetings: "Manage own meetings", communicate_with_students: "Communicate with students", publish_announcements: "Publish announcements" },
  student: { join_meetings: "Join meetings", view_announcements: "View announcements", manage_personal_account: "Manage personal account" }
};
let rolePermissions = {};
async function loadRolePermissions() {
  const editor = document.getElementById("permissionEditor");
  if (!editor) return;
  editor.innerHTML = "<p>Loading permissions...</p>";
  try {
    const data = await api("/roles/permissions");
    rolePermissions = data.permissions || {};
    editor.innerHTML = Object.entries(PERMISSION_LABELS).map(([role, labels]) => {
      const permissions = rolePermissions[role] || {};
      return `<section class="permission-role" data-role="${role}"><h3>${escapeHtml(role)}</h3>${Object.entries(labels).map(([key, label]) => `<label class="permission-item"><input type="checkbox" data-permission="${key}" ${permissions[key] ? "checked" : ""}><span>${escapeHtml(label)}</span></label>`).join("")}<button class="btn primary" type="button" onclick="saveRolePermissions('${role}')">Save ${escapeHtml(role)} permissions</button></section>`;
    }).join("");
  } catch (error) {
    editor.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
  }
}
async function saveRolePermissions(role) {
  const card = document.querySelector(`.permission-role[data-role="${role}"]`);
  if (!card) return;
  const permissions = {};
  card.querySelectorAll("input[data-permission]").forEach(input => { permissions[input.dataset.permission] = input.checked; });
  const status = document.getElementById("permissionStatus");
  status.textContent = `Saving ${role} permissions...`;
  const buttons = card.querySelectorAll("button");
  buttons.forEach(button => button.disabled = true);
  try {
    const result = await api(`/roles/permissions/${encodeURIComponent(role)}`, { method: "PUT", body: JSON.stringify({ permissions }) });
    rolePermissions[role] = result.permissions || permissions;
    status.textContent = result.message || `${role} permissions saved.`;
  } catch (error) {
    status.textContent = error.message;
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
}

function logout() {
  const keys = ["capsuToken", "capsu_token", "token", "authToken", "accessToken", "jwt", "jwtToken", "capsuUser", "capsu_user", "user", "currentUser", "capsuRole", "role"];
  for (const storage of [localStorage, sessionStorage]) for (const key of keys) storage.removeItem(key);
  window.location.replace("/staff-login.html");
}
window.loadRoles = loadRoles; window.loadRoleUsers = loadRoleUsers; window.saveUserRole = saveUserRole; window.loadRolePermissions = loadRolePermissions; window.saveRolePermissions = saveRolePermissions; window.logout = logout;
document.addEventListener("DOMContentLoaded", () => { loadRoles(); loadRolePermissions(); document.getElementById("roleUserSearch")?.addEventListener("input", debounceRoleSearch); });
let roleSearchTimer; function debounceRoleSearch() { clearTimeout(roleSearchTimer); roleSearchTimer = setTimeout(loadRoleUsers, 250); }
