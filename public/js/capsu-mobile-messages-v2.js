/* CAPSU Connect — accessible conversation-first mobile messaging.
 * Works with the Student, Faculty and standalone Messages page without
 * replacing their existing message API or event handlers. */
(() => {
  'use strict';
  const mobile = window.matchMedia('(max-width: 800px)');
  const selectors = [
    '#section-messages .messages-layout',
    '.messages-app',
    '.messaging-container'
  ];
  function setup(wrapper) {
    if (wrapper.dataset.capsuMobileMessages === 'true') return;
    const inbox = wrapper.querySelector('.conversation-panel, .messages-sidebar');
    const chat = wrapper.querySelector('.chat-panel');
    const header = chat?.querySelector('.chat-header');
    const list = inbox?.querySelector('#conversationList');
    if (!inbox || !chat || !header || !list) return;
    wrapper.dataset.capsuMobileMessages = 'true';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'capsu-mobile-back';
    back.textContent = '← Back';
    back.setAttribute('aria-label', 'Back to conversations');
    header.prepend(back);
    function showInbox() {
      wrapper.classList.remove('capsu-mobile-chat-open');
      if (mobile.matches) {
        const search = inbox.querySelector('input[type="search"], input[id="conversationSearch"]');
        (search || inbox.querySelector('button'))?.focus({preventScroll:true});
      }
    }
    back.addEventListener('click', showInbox);
    // Existing app code handles selecting/loading the chat. This listener
    // only switches the mobile layout after the conversation is clicked.
    list.addEventListener('click', event => {
      const target = event.target.closest('[data-conversation-id], .conversation-item, .conversation');
      if (!target || !list.contains(target) || !mobile.matches) return;
      wrapper.classList.add('capsu-mobile-chat-open');
    });
    // Preserve normal desktop two-column messaging after a viewport change.
    const resetDesktop = () => {
      if (!mobile.matches) wrapper.classList.remove('capsu-mobile-chat-open');
    };
    if (mobile.addEventListener) mobile.addEventListener('change', resetDesktop);
    else mobile.addListener(resetDesktop);
    chat.addEventListener('keydown', event => {
      if (event.key === 'Escape' && mobile.matches) showInbox();
    });
  }
  function initialize() {
    selectors.forEach(selector => document.querySelectorAll(selector).forEach(setup));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize);
  else initialize();
})();
