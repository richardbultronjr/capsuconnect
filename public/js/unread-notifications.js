/* CAPSU Connect unified unread counters. Safe to include on authenticated dashboards. */
(() => {
  'use strict';
  const API = (window.CAPSU_API_BASE || 'https://capsuconnect-api.onrender.com/api').replace(/\/$/, '');
  const token = () => localStorage.getItem('capsuToken') || localStorage.getItem('token') || sessionStorage.getItem('capsuToken') || sessionStorage.getItem('token') || '';
  let socket = null;
  let refreshTimer = null;
  const selectors = {
    messages: ['[data-unread-messages]', '#unreadMessagesBadge', '#messageUnreadBadge'],
    announcements: ['[data-unread-announcements]', '#unreadAnnouncementsBadge', '#announcementUnreadBadge'],
    meetings: ['[data-unread-meetings]', '#unreadMeetingNotificationsBadge', '#meetingUnreadBadge'],
    total: ['[data-unread-total]', '#notificationBadge', '#notificationsBadge']
  };
  function paint(selectorList, value) {
    document.querySelectorAll(selectorList.join(',')).forEach(el => {
      const n = Math.max(0, Number(value) || 0);
      el.textContent = n > 99 ? '99+' : String(n);
      el.hidden = n === 0;
      el.classList.toggle('has-unread', n > 0);
      el.setAttribute('aria-label', `${n} unread`);
    });
  }
  async function refresh() {
    const auth = token();
    if (!auth) return;
    try {
      const response = await fetch(`${API}/notifications/summary`, { headers: { Authorization: `Bearer ${auth}` }, cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      if (!data.success || !data.counts) return;
      const c = data.counts;
      window.CAPSUNotificationCounts = c;
      paint(selectors.messages, c.unread_messages);
      paint(selectors.announcements, c.unread_announcements);
      paint(selectors.meetings, c.unread_meeting_notifications);
      paint(selectors.total, c.total);
      window.dispatchEvent(new CustomEvent('capsu:unread-counts', { detail: c }));
    } catch (error) { console.debug('[CAPSU notifications] refresh unavailable', error); }
  }
  function connect() {
    const auth = token();
    if (!auth || socket || typeof window.io !== 'function') return;
    socket = window.io(API.replace(/\/api$/, ''), { auth: { token: auth }, transports: ['websocket', 'polling'] });
    socket.on('notification:changed', refresh);
    socket.on('connect_error', () => { if (socket) { socket.disconnect(); socket = null; } });
  }
  function start() {
    refresh(); connect();
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = setInterval(refresh, 30000);
  }
  window.CAPSURefreshUnreadCounts = refresh;
  document.addEventListener('click', async event => {
    const target = event.target.closest('[data-announcement-id]');
    if (!target) return;
    const id = Number(target.getAttribute('data-announcement-id'));
    if (!Number.isSafeInteger(id) || id <= 0) return;
    try {
      await fetch(`${API}/notifications/announcements/${id}/read`, { method: 'POST', headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' } });
      refresh();
    } catch (error) { console.debug('[CAPSU notifications] announcement read sync unavailable', error); }
  }, true);
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
