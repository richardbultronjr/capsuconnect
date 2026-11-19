"use strict";
/* Admin announcement editor. Uses the same recipient API and audience rules
   as the faculty announcement form. No duplicate email logic in the browser. */
(() => {
  const $ = id => document.getElementById(id);
  const selected = new Set();
  let searchTimer;
  let searchGeneration = 0;
  let submitting = false;
  let editingId = null;
  let sectionGeneration = 0;
  const modal = () => $("announcementModal");
  const field = id => String($(id)?.value || "").trim();
  const show = (id, visible) => { if ($(id)) $(id).hidden = !visible; };
  const notify = (message, type) => {
    if (typeof window.showToast === "function") window.showToast(message, type);
    else alert(message);
  };

  function updateAudience() {
    const audience = field("adminAnnouncementAudience") || "all";
    show("adminAnnouncementCourseGroup", audience === "students");
    show("adminAnnouncementSelectedGroup", audience === "selected");
    if (audience === "selected") void searchRecipients();
  }

  async function loadCourses() {
    const select = $("adminAnnouncementCourse");
    if (!select) return;
    try {
      const result = await window.api("/courses");
      select.replaceChildren(new Option("All courses", "__ALL_COURSES__"));
      for (const course of result.courses || []) {
        if (course.active === false) continue;
        select.add(new Option(`${course.code} — ${course.name || course.code}`, course.code));
      }
    } catch (error) {
      notify(error.message || "Unable to load course options.", "error");
    }
  }

  async function loadSections(selectedSection = "__ALL_SECTIONS__") {
    const section = $("adminAnnouncementSection");
    if (!section) return;
    const year = field("adminAnnouncementYear") || "__ALL_YEARS__";
    const course = field("adminAnnouncementCourse") || "__ALL_COURSES__";
    const generation = ++sectionGeneration;
    section.replaceChildren(new Option("All sections", "__ALL_SECTIONS__"));
    section.disabled = year === "__ALL_YEARS__";
    if (section.disabled) return;
    try {
      const result = await window.api(`/announcements/student-groups?course=${encodeURIComponent(course)}&year=${encodeURIComponent(year)}`);
      if (generation !== sectionGeneration) return;
      for (const name of result.sections || []) section.add(new Option(name, name));
      section.value = selectedSection;
      if (!section.value) section.value = "__ALL_SECTIONS__";
    } catch (error) { notify(error.message || "Unable to load student sections.", "error"); }
  }

  function updateSelectedCount() {
    const count = $("adminAnnouncementRecipientCount");
    if (count) count.textContent = `${selected.size} user${selected.size === 1 ? "" : "s"} selected`;
  }

  async function searchRecipients() {
    const list = $("adminAnnouncementRecipientList");
    if (!list) return;
    const generation = ++searchGeneration;
    list.textContent = "Loading active users...";
    try {
      const search = field("adminAnnouncementRecipientSearch");
      const result = await window.api(`/announcements/recipients${search ? `?search=${encodeURIComponent(search)}` : ""}`);
      if (generation !== searchGeneration) return;
      list.replaceChildren();
      const users = Array.isArray(result.users) ? result.users : [];
      if (!users.length) {
        list.textContent = "No matching active users.";
        return;
      }
      for (const user of users) {
        const id = Number(user.id);
        const row = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = String(id);
        checkbox.checked = selected.has(id);
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) selected.add(id);
          else selected.delete(id);
          updateSelectedCount();
        });
        const details = document.createElement("span");
        details.className = "recipient-detail";
        const name = document.createElement("strong");
        name.textContent = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.full_name || user.username || user.email || `User ${id}`;
        const meta = document.createElement("small");
        meta.textContent = [user.role, user.course || user.department, user.email].filter(Boolean).join(" · ");
        details.append(name, meta);
        row.append(checkbox, details);
        list.appendChild(row);
      }
      updateSelectedCount();
    } catch (error) {
      if (generation === searchGeneration) list.textContent = `Unable to load users: ${error.message}`;
    }
  }

  window.openAnnouncementModal = function () {
    if (!modal()) return;
    selected.clear();
    editingId = null;
    if ($("adminPublishAnnouncementButton")) $("adminPublishAnnouncementButton").textContent = "Publish Announcement";
    updateSelectedCount();
    for (const id of ["announcementTitle", "announcementContent", "adminAnnouncementRecipientSearch"]) if ($(id)) $(id).value = "";
    if ($("announcementPriority")) $("announcementPriority").value = "normal";
    if ($("adminAnnouncementAudience")) $("adminAnnouncementAudience").value = "all";
    updateAudience();
    if ($("adminAnnouncementYear")) $("adminAnnouncementYear").value = "__ALL_YEARS__";
    void loadCourses().then(() => loadSections());
    modal().classList.add("active");
    $("announcementTitle")?.focus();
  };
  window.closeAnnouncementModal = function () { modal()?.classList.remove("active"); };

  window.editAdminAnnouncement = async function (id) {
    try {
      const result = await window.api(`/announcements/${encodeURIComponent(id)}`);
      const a = result.announcement || {};
      window.openAnnouncementModal();
      editingId = Number(id);
      if ($("announcementTitle")) $("announcementTitle").value = a.title || "";
      if ($("announcementContent")) $("announcementContent").value = a.content || "";
      if ($("announcementPriority")) $("announcementPriority").value = a.priority || "normal";
      if ($("adminAnnouncementAudience")) $("adminAnnouncementAudience").value = a.audience || "all";
      selected.clear();
      (a.participant_ids || []).forEach(userId => selected.add(Number(userId)));
      updateSelectedCount(); updateAudience();
      await loadCourses();
      if ($("adminAnnouncementCourse")) $("adminAnnouncementCourse").value = a.target_course || "__ALL_COURSES__";
      if ($("adminAnnouncementYear")) $("adminAnnouncementYear").value = a.target_year || "__ALL_YEARS__";
      await loadSections(a.target_section || "__ALL_SECTIONS__");
      if ($("adminPublishAnnouncementButton")) $("adminPublishAnnouncementButton").textContent = "Save Changes";
    } catch (error) { notify(error.message || "Unable to edit announcement.", "error"); }
  };

  window.createAnnouncement = async function () {
    if (submitting) return;
    const title = field("announcementTitle");
    const content = field("announcementContent");
    const audience = field("adminAnnouncementAudience") || "all";
    if (!title || !content) return notify("Enter an announcement title and content.", "error");
    if (audience === "selected" && selected.size === 0) return notify("Select at least one user.", "error");
    const payload = {
      title, content, priority: field("announcementPriority") || "normal",
      audience, is_published: 1,
      target_course: audience === "students" ? field("adminAnnouncementCourse") || "__ALL_COURSES__" : null,
      target_year: audience === "students" ? field("adminAnnouncementYear") || "__ALL_YEARS__" : null,
      target_section: audience === "students" ? field("adminAnnouncementSection") || "__ALL_SECTIONS__" : null,
      participant_ids: audience === "selected" ? Array.from(selected) : []
    };
    const button = $("adminPublishAnnouncementButton");
    submitting = true;
    if (button) { button.disabled = true; button.textContent = "Publishing..."; }
    try {
      const result = await window.api(editingId ? `/announcements/${editingId}` : "/announcements", { method: editingId ? "PUT" : "POST", body: JSON.stringify(payload) });
      const delivery = result.delivery || {};
      const count = Number(delivery.emailQueued || 0);
      notify(editingId ? "Announcement changes saved. Existing emails are not resent." : `Announcement published. ${count} email(s) queued for ${Number(delivery.recipients || 0)} recipients.${delivery.emailStatus === "waiting_for_email_configuration" ? " Configure Brevo on Render to send." : ""}`);
      window.closeAnnouncementModal();
      if (typeof window.loadAnnouncements === "function") await window.loadAnnouncements();
    } catch (error) {
      notify(error.message || "Unable to publish announcement.", "error");
    } finally {
      submitting = false;
      if (button) { button.disabled = false; button.textContent = editingId ? "Save Changes" : "Publish Announcement"; }
    }
  };

  window.viewAnnouncement = async function (id) {
    try {
      const result = await window.api(`/announcements/${encodeURIComponent(id)}`);
      const a = result.announcement || {};
      if ($("viewAnnouncementTitle")) $("viewAnnouncementTitle").textContent = a.title || "Announcement";
      if ($("viewAnnouncementContent")) $("viewAnnouncementContent").innerHTML = window.CAPSUAnnouncementFormat.render(a.content || "");
      if ($("viewAnnouncementAuthor")) $("viewAnnouncementAuthor").textContent = a.author || "CAPSU";
      if ($("viewAnnouncementDate")) $("viewAnnouncementDate").textContent = a.created_at ? new Date(a.created_at).toLocaleString("en-PH", { timeZone: "Asia/Manila" }) : "—";
      $("viewAnnouncementModal")?.classList.add("active");
    } catch (error) { notify(error.message || "Unable to view announcement.", "error"); }
  };
  window.closeViewAnnouncementModal = function () { $("viewAnnouncementModal")?.classList.remove("active"); };

  window.viewAdminAnnouncementEmailStatus = async function (id) {
    try {
      const result = await window.api(`/announcements/${encodeURIComponent(id)}/email-delivery`);
      const d = result.delivery || {};
      alert(`Announcement #${id} email status\n\nAccepted by Brevo: ${d.sent || 0}\nPending: ${(d.pending || 0) + (d.processing || 0) + (d.retry || 0)}\nFailed: ${d.failed || 0}\nCancelled: ${d.cancelled || 0}\n\n${d.configured ? "Email service configured" : "Brevo not configured on Render"}\n\nAcceptance does not guarantee inbox delivery.`);
    } catch (error) { notify(error.message || "Unable to check email status.", "error"); }
  };

  $("adminAnnouncementAudience")?.addEventListener("change", updateAudience);
  $("adminAnnouncementCourse")?.addEventListener("change", () => void loadSections());
  $("adminAnnouncementYear")?.addEventListener("change", () => void loadSections());
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => window.CAPSUAnnouncementFormat?.attach("announcementContent"));
  else window.CAPSUAnnouncementFormat?.attach("announcementContent");
  $("adminAnnouncementRecipientSearch")?.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { void searchRecipients(); }, 250);
  });
})();
