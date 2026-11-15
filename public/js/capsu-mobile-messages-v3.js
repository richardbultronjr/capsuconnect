/* CAPSU Connect — mobile conversations v3
 * Works with student, faculty, and standalone Messages without replacing
 * existing API requests or message send handlers.
 */
(() => {
  'use strict';
  const media = window.matchMedia('(max-width: 800px)');
  const WRAPPERS = ['#section-messages .messages-layout', '.messages-app', '.messaging-container'];
  const SELECTED_ROW = '[data-conversation-id], [data-id], .conversation-item, .conversation';
  const controllers = new WeakMap();

  function initialize(wrapper) {
    if (controllers.has(wrapper)) return;
    const inbox = wrapper.querySelector('.conversation-panel, .messages-sidebar');
    const chat = wrapper.querySelector('.chat-panel');
    const list = inbox?.querySelector('#conversationList');
    const header = chat?.querySelector('.chat-header');
    if (!inbox || !chat || !list || !header) return;

    wrapper.dataset.capsuMobileMessages = 'v3';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'capsu-mobile-back';
    back.textContent = '← Conversations';
    back.setAttribute('aria-label', 'Back to conversations');
    header.prepend(back);

    function showInbox() {
      wrapper.classList.remove('capsu-mobile-chat-open');
      if (media.matches) {
        const search = inbox.querySelector('#conversationSearch, input[type="search"]');
        if (search && document.activeElement?.closest('.chat-panel')) search.focus({ preventScroll: true });
      }
    }
    function showChat() {
      if (!media.matches) return;
      wrapper.classList.add('capsu-mobile-chat-open');
      // The message API is still handled by the existing student/faculty app.
      // Keep the keyboard closed until the user taps the message field.
      const active = document.activeElement;
      if (active && active.closest('.conversation-panel') && active.blur) active.blur();
    }
    controllers.set(wrapper, { showChat, showInbox });
    back.addEventListener('click', showInbox);

    // CAPTURE phase is essential: legacy handlers re-render #conversationList
    // synchronously when a row is clicked. A bubble listener may not be reached
    // reliably on all mobile browsers after the original row is replaced.
    list.addEventListener('click', event => {
      const row = event.target.closest?.(SELECTED_ROW);
      if (row && list.contains(row)) showChat();
    }, true);

    // Student rows were divs with inline onclick, so provide keyboard support.
    list.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const row = event.target.closest?.(SELECTED_ROW);
      if (!row || !list.contains(row) || row.matches('button,a')) return;
      event.preventDefault();
      row.click();
    }, true);

    function onViewportChange() {
      if (!media.matches) wrapper.classList.remove('capsu-mobile-chat-open');
    }
    if (media.addEventListener) media.addEventListener('change', onViewportChange);
    else media.addListener(onViewportChange);
    chat.addEventListener('keydown', event => {
      if (event.key === 'Escape' && media.matches) showInbox();
    });
  }

  function allControllers() {
    WRAPPERS.forEach(selector => document.querySelectorAll(selector).forEach(initialize));
    return WRAPPERS.flatMap(selector => Array.from(document.querySelectorAll(selector))
      .map(wrapper => controllers.get(wrapper)).filter(Boolean));
  }

  // Called by the real conversation selection functions too, including after
  // creating a new direct message or group chat programmatically.
  window.CAPSUMobileMessages = {
    openChat() { allControllers().forEach(controller => controller.showChat()); },
    showInbox() { allControllers().forEach(controller => controller.showInbox()); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', allControllers);
  else allControllers();
})();
