/* CAPSU Connect — Messenger-style mobile inbox controls.
 * Presentation + client-side filters only. Existing API, search, open, send,
 * and read-receipt handlers continue to own message data and actions.
 */
(() => {
  'use strict';
  const media = window.matchMedia('(max-width: 800px)');
  const wrappers = ['#section-messages .messages-layout', '.messages-app', '.messaging-container'];
  const initialized = new WeakSet();
  const rowSelector = '#conversationList .conversation-item, #conversationList .conversation';

  function setup(wrapper) {
    if (initialized.has(wrapper)) return;
    const inbox = wrapper.querySelector('.conversation-panel, .messages-sidebar');
    const header = inbox?.querySelector('.conversation-header, .messages-sidebar-header');
    const search = inbox?.querySelector('.conversation-search, .search-box');
    const list = inbox?.querySelector('#conversationList');
    if (!inbox || !header || !search || !list) return;
    initialized.add(wrapper);

    const heading = document.createElement('h2');
    heading.className = 'capsu-messenger-heading';
    heading.textContent = 'Chats';
    header.prepend(heading);

    const filters = document.createElement('div');
    filters.className = 'capsu-messenger-filters';
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', 'Filter conversations');
    const choices = [['all', 'All'], ['unread', 'Unread'], ['group', 'Groups']];
    const buttons = choices.map(([value, label]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'capsu-messenger-filter';
      button.dataset.filter = value;
      button.textContent = label;
      button.setAttribute('aria-pressed', String(value === 'all'));
      filters.append(button);
      return button;
    });
    search.after(filters);
    const empty = document.createElement('div');
    empty.className = 'capsu-messenger-filter-empty';
    empty.setAttribute('role', 'status');
    empty.hidden = true;
    list.after(empty);
    let currentFilter = 'all';

    function update() {
      const rows = Array.from(list.querySelectorAll('.conversation-item, .conversation'));
      let visible = 0;
      rows.forEach(row => {
        const unread = Number(row.dataset.capsuUnread || row.querySelector('.conversation-unread')?.textContent || 0);
        const kind = String(row.dataset.capsuKind || '').toLowerCase();
        const matched = currentFilter === 'all' || (currentFilter === 'unread' && unread > 0) || (currentFilter === 'group' && kind === 'group');
        row.hidden = !matched;
        if (matched && getComputedStyle(row).display !== 'none') visible++;
      });
      empty.hidden = rows.length === 0 || visible > 0 || !media.matches;
      if (!empty.hidden) empty.textContent = currentFilter === 'unread' ? 'No unread conversations' : currentFilter === 'group' ? 'No group conversations' : 'No conversations found';
    }
    buttons.forEach(button => button.addEventListener('click', () => {
      currentFilter = button.dataset.filter;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      update();
    }));
    const observer = new MutationObserver(records => {
      if (records.some(record => record.type === 'childList')) update();
    });
    observer.observe(list, { childList: true });
    search.querySelector('input')?.addEventListener('input', () => requestAnimationFrame(update));
    if (media.addEventListener) media.addEventListener('change', update);
    update();
  }
  function start() { wrappers.forEach(selector => document.querySelectorAll(selector).forEach(setup)); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
