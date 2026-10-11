"use strict";

const API_BASE = "https://capsuconnect-api.onrender.com/api";
const getToken = () => localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

async function fetchAdminData(path) {
  const token = getToken();
  if (!token) throw new Error("Please log in as an administrator.");
  const response = await fetch(`${API_BASE}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`);
  return data;
}

async function loadDomains() {
  const container = document.getElementById("domains");
  if (!container) return;
  container.textContent = "Loading allowed domains...";
  try {
    const data = await fetchAdminData("/email-lists/domains");
    const domains = data.domains || [];
    container.innerHTML = domains.length ? domains.map(domain => `<div class="admin-card"><h3>${escapeHtml(domain.domain)}</h3><p>${escapeHtml(domain.description || "")}</p><p>Type: ${escapeHtml(domain.account_type || "general")}</p><p>Allowed: ${domain.is_allowed ? "Yes" : "No"}</p></div>`).join("") : "<p>No allowed domains configured.</p>";
  } catch (error) {
    console.error("LOAD DOMAINS ERROR:", error);
    container.textContent = error.message;
  }
}

async function loadEmails() {
  const container = document.getElementById("emails");
  if (!container) return;
  container.textContent = "Loading email list...";
  try {
    const data = await fetchAdminData("/email-lists");
    const emails = data.emails || [];
    if (!emails.length) { container.innerHTML = "<p>No email entries found.</p>"; return; }
    container.innerHTML = `<div style="overflow-x:auto"><table border="1" cellpadding="10" cellspacing="0" width="100%"><thead><tr><th>Email</th><th>Name</th><th>Type</th><th>Verified</th><th>Invited</th></tr></thead><tbody>${emails.map(email => `<tr><td>${escapeHtml(email.email)}</td><td>${escapeHtml(email.name || "")}</td><td>${escapeHtml(email.account_type || "general")}</td><td>${email.verified ? "Yes" : "No"}</td><td>${email.invited ? "Yes" : "No"}</td></tr>`).join("")}</tbody></table></div>`;
  } catch (error) {
    console.error("LOAD EMAIL LIST ERROR:", error);
    container.textContent = error.message;
  }
}

function logout() {
  localStorage.removeItem("capsuToken");
  localStorage.removeItem("token");
  localStorage.removeItem("capsuUser");
  localStorage.removeItem("capsu_user");
  window.location.href = "/login.html";
}

window.loadDomains = loadDomains;
window.loadEmails = loadEmails;
window.logout = logout;
document.addEventListener("DOMContentLoaded", () => { loadDomains(); loadEmails(); });
