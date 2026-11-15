"use strict";
const CHAT_BACKEND = "https://capsuconnect-api.onrender.com";
const chatToken = localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";
const socket = io(CHAT_BACKEND, { auth: { token: chatToken }, transports: ["websocket", "polling"] });
const $ = id => document.getElementById(id);
let currentConversationId = null;
let currentUserId = 0;
let currentUser = {};
let conversations = [];
let directoryUsers = [];
let selectedDmId = null;
let groupFilters = { courses: [], years: [], sections: [] };
let groupStudents = [];
const selectedGroupStudentIds = new Set();
const messageList = $("messageList");
const messageForm = $("messageForm");
const messageInput = $("messageInput");
const authHeaders = () => ({ "Content-Type": "application/json", ...(chatToken ? { Authorization: `Bearer ${chatToken}` } : {}) });

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value == null ? "" : String(value);
  return div.innerHTML;
}
function userName(user) {
  return [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || `User ${user.id}`;
}
async function api(path, options = {}) {
  const response = await fetch(`${CHAT_BACKEND}/api/messages${path}`, { ...options, headers: { ...authHeaders(), ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}
function loadCurrentUser() {
  const stored = localStorage.getItem("capsuUser") || localStorage.getItem("capsu_user");
  try { currentUser = stored ? JSON.parse(stored) : {}; currentUserId = Number(currentUser.id) || 0; } catch { currentUser = {}; }
}
function showStatus(message, isError = false) {
  const node = $("conversationModalStatus");
  if (!node) return;
  node.textContent = message || "";
  node.classList.toggle("error", Boolean(isError));
}
function openModal() {
  $("conversationModal").hidden = false;
  showStatus("");
  $("dmFormPanel").hidden = false;
  $("groupFormPanel").hidden = true;
  $("startDmMode").classList.add("active");
  $("startGroupMode").classList.remove("active");
  $("conversationModalTitle").textContent = "Start a conversation";
  renderDirectoryUsers();
}
function closeModal() { $("conversationModal").hidden = true; }
function switchMode(mode) {
  const group = mode === "group";
  $("dmFormPanel").hidden = group;
  $("groupFormPanel").hidden = !group;
  $("startDmMode").classList.toggle("active", !group);
  $("startGroupMode").classList.toggle("active", group);
  $("conversationModalTitle").textContent = group ? "Create a faculty group chat" : "Start a direct message";
  showStatus("");
  if (group && !groupFilters.courses.length && !groupFilters.years.length && !groupFilters.sections.length) loadGroupFilters();
}
async function loadConversations() {
  try {
    const data = await api("/conversations");
    conversations = data.conversations || [];
    renderConversations();
  } catch (error) {
    $("conversationList").innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
  }
}
function renderConversations() {
  const list = $("conversationList");
  const query = ($("conversationSearch")?.value || "").trim().toLowerCase();
  const rows = conversations.filter(c => String(c.name || "").toLowerCase().includes(query) || String(c.last_message || "").toLowerCase().includes(query));
  if (!rows.length) {
    list.innerHTML = `<div class="empty-state">${query ? "No matching conversations." : "No conversations yet. Use + to start a message."}</div>`;
    return;
  }
  list.innerHTML = rows.map(c => {
    const group = c.conversation_type === "group";
    const name = c.name || (group ? "Group chat" : "Direct message");
    return `<button type="button" class="conversation-item ${Number(c.id) === Number(currentConversationId) ? "active" : ""}" data-conversation-id="${Number(c.id)}" data-conversation-name="${escapeHtml(name)}" data-capsu-unread="${Number(c.unread_count) || 0}" data-capsu-kind="${group ? 'group' : 'direct'}">
      <span class="conversation-avatar">${group ? "👥" : escapeHtml(name.slice(0, 1).toUpperCase())}</span>
      <span class="conversation-copy"><span class="conversation-name">${escapeHtml(name)}</span><span class="conversation-preview">${escapeHtml(c.last_message || (group ? "Group chat" : "Direct message"))}</span></span>
      ${Number(c.unread_count) > 0 ? `<span class="conversation-unread">${Number(c.unread_count)}</span>` : ""}
    </button>`;
  }).join("");
  list.querySelectorAll("[data-conversation-id]").forEach(button => button.addEventListener("click", () => selectConversation(Number(button.dataset.conversationId), button.dataset.conversationName)));
}
async function selectConversation(conversationId, name) {
  currentConversationId = conversationId;
  window.CAPSUMobileMessages?.openChat();
  $("chatUserName").textContent = name;
  $("chatUserStatus").textContent = "Conversation";
  $("chatAvatar").textContent = name.slice(0, 1).toUpperCase();
  messageList.innerHTML = `<div class="empty-chat"><p>Loading messages…</p></div>`;
  socket.emit("join-conversation", conversationId);
  const lastVisibleId = await loadMessages(conversationId);
  if (lastVisibleId === null || Number(conversationId) !== Number(currentConversationId)) return;
  try {
    await api(`/conversations/${conversationId}/read`, { method: "PUT", body: JSON.stringify({ up_to_message_id: lastVisibleId }) });
    if (window.CAPSURefreshUnreadCounts) window.CAPSURefreshUnreadCounts();
  } catch (error) { console.debug("Unable to sync unread message count:", error); }
  renderConversations();
}
async function loadMessages(conversationId) {
  try {
    const data = await api(`/${conversationId}`);
    if (Number(conversationId) !== Number(currentConversationId)) return null;
    messageList.innerHTML = "";
    (data.messages || []).forEach(addMessage);
    if (!data.messages?.length) messageList.innerHTML = `<div class="empty-chat"><div>💬</div><h3>No messages yet</h3><p>Send the first message to start the conversation.</p></div>`;
    return data.messages?.length ? Number(data.messages[data.messages.length - 1].id) || 0 : 0;
  } catch (error) {
    messageList.innerHTML = `<div class="empty-chat"><p>${escapeHtml(error.message)}</p></div>`;
    return null;
  }
}
function addMessage(message) {
  const empty = messageList.querySelector(".empty-chat");
  if (empty) empty.remove();
  if (messageList.querySelector(`[data-message-id="${Number(message.id)}"]`)) return;
  const wrapper = document.createElement("div");
  wrapper.className = `message ${Number(message.sender_id) === Number(currentUserId) ? "mine" : ""}`;
  if (message.id) wrapper.dataset.messageId = Number(message.id);
  const sender = Number(message.sender_id) !== Number(currentUserId) ? `<div class="message-sender">${escapeHtml([message.first_name, message.last_name].filter(Boolean).join(" ") || message.username || "Participant")}</div>` : "";
  wrapper.innerHTML = `<div class="message-bubble">${sender}<div>${escapeHtml(message.message)}</div><div class="message-time">${message.created_at ? new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</div></div>`;
  messageList.appendChild(wrapper);
  messageList.scrollTop = messageList.scrollHeight;
}
async function loadDirectory() {
  try { const data = await api("/directory"); directoryUsers = data.users || []; renderDirectoryUsers(); }
  catch (error) { $("dmUserList").innerHTML = `<p class="modal-help">${escapeHtml(error.message)}</p>`; }
}
function renderDirectoryUsers() {
  const list = $("dmUserList");
  if (!list) return;
  const q = ($("dmUserSearch").value || "").trim().toLowerCase();
  const rows = directoryUsers.filter(u => `${userName(u)} ${u.username} ${u.role}`.toLowerCase().includes(q));
  list.innerHTML = rows.map(u => `<button type="button" class="selectable-user ${Number(selectedDmId) === Number(u.id) ? "selected" : ""}" data-dm-id="${Number(u.id)}">
    <span class="conversation-avatar">${escapeHtml(userName(u).slice(0,1).toUpperCase())}</span><span><strong>${escapeHtml(userName(u))}</strong><small>${escapeHtml(u.role || "user")}${u.course ? " · " + escapeHtml(u.course) : ""}</small></span><span class="selection-check">${Number(selectedDmId) === Number(u.id) ? "✓" : ""}</span>
  </button>`).join("") || `<p class="modal-help">No users found.</p>`;
  list.querySelectorAll("[data-dm-id]").forEach(button => button.addEventListener("click", () => {
    selectedDmId = Number(button.dataset.dmId);
    $("createDmButton").disabled = !selectedDmId;
    renderDirectoryUsers();
  }));
}
async function createDm() {
  if (!selectedDmId) return;
  try {
    $("createDmButton").disabled = true;
    const data = await api("/conversations", { method: "POST", body: JSON.stringify({ participant_ids: [selectedDmId] }) });
    closeModal();
    await loadConversations();
    await selectConversation(data.conversation_id, userName(directoryUsers.find(u => Number(u.id) === selectedDmId) || { id: selectedDmId }));
  } catch (error) { showStatus(error.message, true); }
  finally { $("createDmButton").disabled = !selectedDmId; }
}
function renderFilterOptions(targetId, key, values) {
  $(targetId).innerHTML = values.map(value => `<label class="filter-option"><input type="checkbox" value="${escapeHtml(value)}" data-filter-key="${key}"><span>${escapeHtml(value)}</span></label>`).join("") || `<small class="modal-help">No options available</small>`;
  $(targetId).querySelectorAll("input").forEach(input => input.addEventListener("change", loadGroupStudents));
}
async function loadGroupFilters() {
  try {
    const data = await api("/group-filters");
    groupFilters = { courses: data.courses || [], years: data.years || [], sections: data.sections || [] };
    renderFilterOptions("groupCourseFilters", "courses", groupFilters.courses);
    renderFilterOptions("groupYearFilters", "years", groupFilters.years);
    renderFilterOptions("groupSectionFilters", "sections", groupFilters.sections);
    await loadGroupStudents();
  } catch (error) { showStatus(error.message, true); }
}
function selectedFilters() {
  const result = { courses: [], years: [], sections: [] };
  document.querySelectorAll("[data-filter-key]:checked").forEach(input => result[input.dataset.filterKey].push(input.value));
  return result;
}
async function loadGroupStudents() {
  const filters = selectedFilters();
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, values]) => { if (values.length) params.set(key, values.join(",")); });
  const list = $("groupStudentList");
  list.innerHTML = `<p class="modal-help">Loading matching students…</p>`;
  try {
    const data = await api(`/group-students?${params.toString()}`);
    groupStudents = data.students || [];
    renderGroupStudents();
  } catch (error) {
    list.innerHTML = `<p class="modal-help">${escapeHtml(error.message)}</p>`;
  }
}
function renderGroupStudents() {
  const list = $("groupStudentList");
  $("groupStudentCount").textContent = `(${selectedGroupStudentIds.size} selected · ${groupStudents.length} shown)`;
  list.innerHTML = groupStudents.map(student => {
    const id = Number(student.id);
    const meta = [student.course, student.year_level, student.section].filter(Boolean).join(" · ");
    return `<label class="selectable-user student-option"><input type="checkbox" data-student-id="${id}" ${selectedGroupStudentIds.has(id) ? "checked" : ""}><span class="student-user-text"><strong>${escapeHtml(userName(student))}</strong><small>${escapeHtml(meta)}${student.student_id ? " · " + escapeHtml(student.student_id) : ""}</small></span></label>`;
  }).join("") || `<p class="modal-help">No active students match these filters. Clear some filters or choose another course/year/section.</p>`;
  list.querySelectorAll("[data-student-id]").forEach(input => input.addEventListener("change", () => {
    const id = Number(input.dataset.studentId);
    if (input.checked) selectedGroupStudentIds.add(id); else selectedGroupStudentIds.delete(id);
    updateGroupCreateButton();
    $("groupStudentCount").textContent = `(${selectedGroupStudentIds.size} selected · ${groupStudents.length} shown)`;
  }));
  updateGroupCreateButton();
}
function updateGroupCreateButton() {
  $("createGroupButton").disabled = !String($("groupTitle").value || "").trim() || selectedGroupStudentIds.size === 0;
}
async function createGroup() {
  const title = $("groupTitle").value.trim();
  const filters = selectedFilters();
  const student_ids = [...selectedGroupStudentIds];
  if (!title || !student_ids.length) return;
  try {
    $("createGroupButton").disabled = true;
    const data = await api("/groups", { method: "POST", body: JSON.stringify({ title, student_ids, ...filters }) });
    selectedGroupStudentIds.clear();
    $("groupTitle").value = "";
    closeModal();
    await loadConversations();
    await selectConversation(data.conversation_id, title);
  } catch (error) { showStatus(error.message, true); }
  finally { updateGroupCreateButton(); }
}
function setup() {
  $("newConversationButton")?.addEventListener("click", async () => {
    selectedDmId = null;
    $("createDmButton").disabled = true;
    $("startGroupMode").hidden = String(currentUser.role || "").toLowerCase() !== "faculty";
    $("groupFormPanel").hidden = true;
    $("dmFormPanel").hidden = false;
    openModal();
    if (!directoryUsers.length) await loadDirectory();
    if (String(currentUser.role || "").toLowerCase() === "faculty") loadGroupFilters();
  });
  $("closeConversationModal")?.addEventListener("click", closeModal);
  $("conversationModal")?.addEventListener("click", event => { if (event.target === $("conversationModal")) closeModal(); });
  $("startDmMode")?.addEventListener("click", () => switchMode("dm"));
  $("startGroupMode")?.addEventListener("click", () => switchMode("group"));
  $("dmUserSearch")?.addEventListener("input", renderDirectoryUsers);
  $("createDmButton")?.addEventListener("click", createDm);
  $("groupTitle")?.addEventListener("input", updateGroupCreateButton);
  $("createGroupButton")?.addEventListener("click", createGroup);
  $("selectAllGroupStudents")?.addEventListener("click", () => { groupStudents.forEach(s => selectedGroupStudentIds.add(Number(s.id))); renderGroupStudents(); });
  $("clearGroupStudents")?.addEventListener("click", () => { selectedGroupStudentIds.clear(); renderGroupStudents(); });
  $("conversationSearch")?.addEventListener("input", renderConversations);
  $("logoutButton")?.addEventListener("click", () => { localStorage.removeItem("capsuToken"); localStorage.removeItem("token"); localStorage.removeItem("authToken"); location.href = "/"; });
  messageForm?.addEventListener("submit", event => {
    event.preventDefault();
    const message = messageInput.value.trim();
    if (!message || !currentConversationId) return;
    socket.emit("send-message", { conversationId: currentConversationId, message });
    messageInput.value = "";
  });
  socket.on("new-message", message => {
    if (Number(message.conversationId || message.conversation_id) === Number(currentConversationId)) addMessage(message);
    loadConversations();
  });
  socket.on("chat:error", payload => showStatus(payload?.message || "Chat error.", true));
  socket.on("connect", () => { if (currentConversationId) socket.emit("join-conversation", currentConversationId); });
  socket.on("conversation:joined", () => {});
  socket.on("connect_error", error => console.warn("Chat socket connection failed:", error.message));
}
loadCurrentUser();
setup();
loadDirectory();
loadConversations();
