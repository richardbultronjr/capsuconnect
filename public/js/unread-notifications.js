/* CAPSU Connect unified unread counters. Safe to include on authenticated dashboards. */
(() => {
  'use strict';
  const API = (window.CAPSU_API_BASE || 'https://capsuconnect-api.onrender.com/api').replace(/\/$/, '');
  const token = () => localStorage.getItem('capsuToken') || localStorage.getItem('token') || sessionStorage.getItem('capsuToken') || sessionStorage.getItem('token') || '';
  let socket = null;
  let refreshTimer = null;
  let refreshSequence = 0;
  const selectors = {
    messages: ['[data-unread-messages]', '#unreadMessagesBadge', '#messageUnreadBadge', '#messageBadge'],
    announcements: ['[data-unread-announcements]', '#unreadAnnouncementsBadge', '#announcementUnreadBadge', '#announcementBadge'],
    meetings: ['[data-unread-meetings]', '#unreadMeetingNotificationsBadge', '#meetingUnreadBadge'],
    total: ['[data-unread-total]', '#notificationBadge', '#notificationsBadge', '#notificationCount']
  };
  function paint(selectorList, value) {
    document.querySelectorAll(selectorList.join(',')).forEach(el => {
      const n = Math.max(0, Number(value) || 0);
      el.textContent = n > 99 ? '99+' : String(n);
      el.hidden = n === 0;
      el.classList.toggle('hidden', n === 0);
      el.classList.toggle('has-unread', n > 0);
      el.setAttribute('aria-label', `${n} unread`);
    });
  }
  async function refresh() {
    const auth = token();
    if (!auth) return false;
    const sequence = ++refreshSequence;
    try {
      const response = await fetch(`${API}/notifications/summary`, {
        headers: { Authorization: `Bearer ${auth}` }, cache: 'no-store'
      });
      if (!response.ok) return false;
      const data = await response.json();
      if (!data.success || !data.counts || sequence !== refreshSequence) return false;
      const c = data.counts;
      window.CAPSUNotificationCounts = c;

      // The summary endpoint is the single authority for dashboard totals.
      // A message being read changes only its unread caption, not total messages.
      if (data.totals) {
        for (const [id, count] of [
          ['statAnnouncements', data.totals.announcements],
          ['statMeetings', data.totals.meetings],
          ['statMessages', data.totals.messages],
          ['statFaculty', data.totals.faculty],
          ['statStudents', data.totals.students]
        ]) {
          const stat = document.getElementById(id);
          if (stat && Number.isFinite(Number(count))) stat.textContent = String(Math.max(0, Number(count)));
        }
      }

      for (const [id, count, unit] of [
        ['statMessages', c.unread_messages, 'unread'],
        ['statAnnouncements', c.unread_announcements, 'unread'],
        ['statMeetings', c.unread_meeting_notifications, 'unread updates']
      ]) {
        const stat = document.getElementById(id);
        if (!stat) continue;
        let sub = document.getElementById(`${id}UnreadCaption`);
        if (!sub) {
          sub = document.createElement('small');
          sub.id = `${id}UnreadCaption`;
          sub.className = 'capsu-stat-unread-caption';
          stat.insertAdjacentElement('afterend', sub);
        }
        const n = Math.max(0, Number(count) || 0);
        sub.textContent = `${n} ${unit}`;
        sub.setAttribute('aria-label', `${n} ${unit}`);
      }
      const button = document.getElementById('notificationButton');
      if (button) button.setAttribute('aria-label', `${Number(c.total) || 0} unread notifications`);
      const studentBadge = document.getElementById('capsuStudentUnreadBadge');
      if (studentBadge) { studentBadge.textContent = String(c.total || 0); studentBadge.hidden = !c.total; }
      const meetingBadge = document.getElementById('meetingBadge');
      if (meetingBadge) {
        meetingBadge.textContent = String(c.unread_meeting_notifications || 0);
        meetingBadge.hidden = !c.unread_meeting_notifications;
        meetingBadge.classList.toggle('hidden', !c.unread_meeting_notifications);
      }
      paint(selectors.messages, c.unread_messages);
      paint(selectors.announcements, c.unread_announcements);
      paint(selectors.meetings, c.unread_meeting_notifications);
      paint(selectors.total, c.total);
      window.dispatchEvent(new CustomEvent('capsu:unread-counts', { detail: { ...c, totals: data.totals } }));
      return true;
    } catch (error) {
      console.debug('[CAPSU notifications] refresh unavailable', error);
      return false;
    }
  }
  function buildInbox() {
    const button = document.getElementById('notificationButton');
    if (!button) return;
    // Admin has a native drawer: reuse it instead of opening a second panel.
    const adminPanel = document.getElementById('notificationPanel');
    if (adminPanel) {
      const existing = document.getElementById('notificationList');
      if (existing) {
        existing.id = 'capsuMeetingNoticeList';
        const mark = document.createElement('button');
        mark.type = 'button'; mark.className = 'btn light'; mark.textContent = 'Mark meeting notices as read';
        mark.addEventListener('click', async () => {
          try {
            const response = await fetch(`${API}/notifications/meetings/read`, { method: 'POST', headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' }, body: '{}' });
            if (!response.ok) throw new Error('Unable to mark meeting notices read');
            await showNotices(); await refresh();
          } catch (error) { console.warn(error.message); }
        });
        existing.parentNode.insertBefore(mark, existing);
        button.addEventListener('click', () => { void showNotices(); });
      }
      return;
    }
    if (!document.getElementById('notificationCount')) {
      const badge = document.createElement('span'); badge.id = 'capsuStudentUnreadBadge';
      badge.className = 'capsu-unread-badge'; badge.hidden = true;
      badge.setAttribute('aria-live', 'polite'); button.appendChild(badge);
    }
    const tray = document.createElement('section'); tray.className = 'capsu-notifications-tray hidden';
    tray.id = 'capsuNotificationsTray'; tray.setAttribute('aria-label', 'Meeting notifications');
    const title = document.createElement('h3'); title.textContent = 'Meeting notifications'; tray.appendChild(title);
    const list = document.createElement('div'); list.id = 'capsuMeetingNoticeList'; tray.appendChild(list);
    const mark = document.createElement('button'); mark.type = 'button'; mark.textContent = 'Mark meeting notices as read';
    mark.addEventListener('click', async () => {
      const auth = token(); if (!auth) return;
      try {
        const response = await fetch(`${API}/notifications/meetings/read`, { method: 'POST', headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' }, body: '{}' });
        if (!response.ok) throw new Error('Failed to mark meeting notices read');
        await showNotices(); await refresh();
      } catch (error) { console.warn(error.message); }
    });
    tray.appendChild(mark); document.body.appendChild(tray);
    button.setAttribute('aria-controls', 'capsuNotificationsTray');
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      const opening = tray.classList.contains('hidden');
      tray.classList.toggle('hidden', !opening); button.setAttribute('aria-expanded', String(opening));
      if (opening) void showNotices();
    });
  }
  async function showNotices() {
    const list = document.getElementById('capsuMeetingNoticeList'); if (!list) return;
    list.textContent = 'Loading…';
    try {
      const response = await fetch(`${API}/notifications/meetings`, { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' });
      if (!response.ok) throw new Error('Unable to fetch notices');
      const data = await response.json(); list.replaceChildren();
      for (const notice of data.notifications || []) {
        const line = document.createElement('div'); line.className = 'capsu-notice';
        const title = document.createElement('strong'); title.textContent = notice.title || 'Meeting';
        const body = document.createElement('p'); body.textContent = notice.message || '';
        line.append(title, body);
        if (notice.url && /^\/meeting\/[A-Za-z0-9_-]+$/.test(notice.url)) {
          const link = document.createElement('a'); link.href = notice.url; link.textContent = 'View meeting';
          link.addEventListener('click', () => {
            fetch(`${API}/notifications/meetings/read`, { method: 'POST', headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ key: notice.notification_key }) }).catch(() => {});
          }); line.appendChild(link);
        }
        if (notice.is_read) line.classList.add('read'); list.appendChild(line);
      }
      if (!list.childNodes.length) list.textContent = 'No meeting notices yet.';
    } catch (error) { list.textContent = 'Meeting notices could not be loaded.'; }
  }
  function connect() {
    const auth = token();
    if (!auth || socket || typeof window.io !== 'function') return;
    socket = window.io(API.replace(/\/api$/, ''), { auth: { token: auth }, transports: ['websocket', 'polling'] });
    socket.on('notification:changed', refresh);
    socket.on('connect', refresh);
    socket.on('connect_error', () => { if (socket) { socket.disconnect(); socket = null; } });
  }
  function start() {
    buildInbox(); refresh(); connect();
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = setInterval(() => { refresh(); connect(); }, 30000);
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
  document.addEventListener('click', event => {
    if (event.target.closest('[data-section="dashboard"]')) refresh();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.matches('[data-announcement-id][role="button"]')) event.target.click();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
