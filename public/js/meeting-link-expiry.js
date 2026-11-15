/* CAPSU Connect: synchronize meeting Join buttons with server-side expiry.
   The backend is authoritative; this only keeps already-open dashboards current. */
(() => {
  "use strict";
  const API = "https://capsuconnect-api.onrender.com/api/meetings";
  let previous = null;
  let busy = false;

  function token() {
    return localStorage.getItem("capsuToken") || localStorage.getItem("token") ||
      sessionStorage.getItem("capsuToken") || sessionStorage.getItem("token") || "";
  }

  function refreshCards() {
    for (const name of ["loadMeetings", "loadDashboardMeetings", "loadOngoingMeetings", "loadMeetingHistory"]) {
      if (typeof window[name] === "function") {
        try { Promise.resolve(window[name]()).catch(() => {}); } catch (_) { /* best effort */ }
      }
    }
  }

  async function sync() {
    if (busy || document.hidden || !token()) return;
    busy = true;
    try {
      const response = await fetch(API, {
        headers: { Authorization: `Bearer ${token()}`, Accept: "application/json" },
        cache: "no-store"
      });
      if (!response.ok) return;
      const data = await response.json();
      if (!Array.isArray(data.meetings)) return;
      const current = new Map(data.meetings.map(m => [Number(m.id), {
        join: m.can_join === true, status: String(m.status || ""), end: String(m.end_time || "")
      }]));
      if (previous && [...current].some(([id, value]) => {
        const old = previous.get(id);
        return !old || old.join !== value.join || old.status !== value.status || old.end !== value.end;
      })) refreshCards();
      previous = current;
      document.querySelectorAll("[data-meeting-join-id]").forEach(button => {
        const state = current.get(Number(button.dataset.meetingJoinId));
        if (state && !state.join) {
          button.disabled = true;
          button.setAttribute("aria-disabled", "true");
          button.classList.add("disabled");
          button.textContent = state.status === "completed" || state.status === "cancelled"
            ? "Meeting Ended" : "Meeting Unavailable";
        }
      });
    } catch (_) {
      // A temporary network failure should not break the dashboard.
    } finally { busy = false; }
  }

  document.addEventListener("click", event => {
    const button = event.target.closest?.("[data-meeting-join-id]");
    if (!button || !previous) return;
    const state = previous.get(Number(button.dataset.meetingJoinId));
    if (state && !state.join) {
      event.preventDefault();
      event.stopImmediatePropagation();
      button.disabled = true;
    }
  }, true);

  document.addEventListener("visibilitychange", () => { if (!document.hidden) void sync(); });
  window.addEventListener("focus", () => void sync());
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => void sync());
  else void sync();
  setInterval(() => void sync(), 15000);
})();
