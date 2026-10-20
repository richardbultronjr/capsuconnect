"use strict";
const API_BASE = "https://capsuconnect-api.onrender.com/api";
const getToken = () => localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
async function adminApi(path, options = {}) {
  const token = getToken(); if (!token) throw new Error("Please sign in as an administrator.");
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`); return data;
}
function setMessage(message, isError = false) { const el = document.getElementById("emailListsMessage"); if (el) { el.textContent = message || ""; el.style.color = isError ? "#b42318" : "#16794b"; } }
async function loadDomains() {
  const container = document.getElementById("domains"); if (!container) return;
  container.innerHTML = "<p>Loading allowed domains...</p>";
  try {
    const data = await adminApi("/email-lists/domains"); const domains = data.domains || [];
    container.innerHTML = domains.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Domain</th><th>Description</th><th>Account type</th><th>Registration</th><th>Actions</th></tr></thead><tbody>${domains.map(d => `<tr><td>${escapeHtml(d.domain)}</td><td>${escapeHtml(d.description || "-")}</td><td>${escapeHtml(d.account_type || "general")}</td><td><span class="status-pill ${d.is_allowed ? "is-on" : "is-off"}">${d.is_allowed ? "Allowed" : "Blocked"}</span></td><td><button class="btn light" type="button" onclick="toggleDomain(${Number(d.id)},${d.is_allowed ? "false" : "true"})">${d.is_allowed ? "Block" : "Allow"}</button> <button class="btn danger" type="button" onclick="deleteDomain(${Number(d.id)})">Delete</button></td></tr>`).join("")}</tbody></table></div>` : "<p>No domains configured yet. Add an approved domain above.</p>";
  } catch (error) { console.error("LOAD DOMAINS ERROR:", error); container.textContent = error.message; }
}
async function loadEmails() {
  const container = document.getElementById("emails"); if (!container) return;
  container.innerHTML = "<p>Loading school email list...</p>";
  try {
    const data = await adminApi("/email-lists"); const emails = data.emails || [];
    container.innerHTML = emails.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Email</th><th>Name</th><th>Type</th><th>Verified</th><th>Invited</th><th>Actions</th></tr></thead><tbody>${emails.map(e => `<tr><td>${escapeHtml(e.email)}</td><td>${escapeHtml(e.name || "-")}</td><td>${escapeHtml(e.account_type || "general")}</td><td>${e.verified ? "Yes" : "No"}</td><td>${e.invited ? "Yes" : "No"}</td><td><button class="btn light" type="button" onclick="toggleEmailFlag(${Number(e.id)},'verified',${e.verified ? "false" : "true"})">${e.verified ? "Mark unverified" : "Mark verified"}</button> <button class="btn danger" type="button" onclick="deleteEmail(${Number(e.id)})">Delete</button></td></tr>`).join("")}</tbody></table></div>` : "<p>No email entries found. Add a school email below.</p>";
  } catch (error) { console.error("LOAD EMAIL LIST ERROR:", error); container.textContent = error.message; }
}
async function addDomain(event) {
  event?.preventDefault(); const domain = document.getElementById("domainInput")?.value.trim(); const description = document.getElementById("domainDescription")?.value.trim(); const account_type = document.getElementById("domainType")?.value || "general";
  if (!domain) return setMessage("Enter a domain, for example capsu.edu.ph.", true);
  try { await adminApi("/email-lists/domains", { method: "POST", body: JSON.stringify({ domain, description, account_type, is_allowed: true }) }); document.getElementById("domainInput").value = ""; document.getElementById("domainDescription").value = ""; setMessage("Domain added."); await loadDomains(); }
  catch (error) { setMessage(error.message, true); }
}
async function toggleDomain(id, is_allowed) { try { await adminApi(`/email-lists/domains/${Number(id)}`, { method: "PUT", body: JSON.stringify({ is_allowed }) }); setMessage(`Domain ${is_allowed ? "allowed" : "blocked"}.`); await loadDomains(); } catch (error) { setMessage(error.message, true); } }
async function deleteDomain(id) { if (!confirm("Delete this domain from the allowlist?")) return; try { await adminApi(`/email-lists/domains/${Number(id)}`, { method: "DELETE" }); setMessage("Domain deleted."); await loadDomains(); } catch (error) { setMessage(error.message, true); } }
async function addEmail(event) { event?.preventDefault(); const email = document.getElementById("emailInput")?.value.trim(); const name = document.getElementById("emailName")?.value.trim(); const account_type = document.getElementById("emailType")?.value || "general"; if (!email) return setMessage("Enter an email address.", true); try { await adminApi("/email-lists", { method: "POST", body: JSON.stringify({ email, name, account_type }) }); document.getElementById("emailInput").value = ""; document.getElementById("emailName").value = ""; setMessage("Email added to the list."); await loadEmails(); } catch (error) { setMessage(error.message, true); } }
async function toggleEmailFlag(id, field, value) { try { await adminApi(`/email-lists/${Number(id)}`, { method: "PUT", body: JSON.stringify({ [field]: value }) }); setMessage("Email entry updated."); await loadEmails(); } catch (error) { setMessage(error.message, true); } }
async function deleteEmail(id) { if (!confirm("Delete this email entry?")) return; try { await adminApi(`/email-lists/${Number(id)}`, { method: "DELETE" }); setMessage("Email entry deleted."); await loadEmails(); } catch (error) { setMessage(error.message, true); } }
function logout() { for (const storage of [localStorage, sessionStorage]) for (const key of ["capsuToken", "capsu_token", "token", "authToken", "accessToken", "jwt", "jwtToken", "capsuUser", "capsu_user", "user", "currentUser", "capsuRole", "role"]) storage.removeItem(key); window.location.replace("/staff-login.html"); }
window.loadDomains = loadDomains; window.loadEmails = loadEmails; window.addDomain = addDomain; window.toggleDomain = toggleDomain; window.deleteDomain = deleteDomain; window.addEmail = addEmail; window.toggleEmailFlag = toggleEmailFlag; window.deleteEmail = deleteEmail; window.logout = logout;
document.addEventListener("DOMContentLoaded", () => { loadDomains(); loadEmails(); document.getElementById("addDomainForm")?.addEventListener("submit", addDomain); document.getElementById("addEmailForm")?.addEventListener("submit", addEmail); });
