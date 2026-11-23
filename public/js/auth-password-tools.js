/* Shared, accessible eye-icon password visibility toggle for CAPSU Connect. */
(function () {
  'use strict';

  const eyeOpen = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.7"/></svg>';
  const eyeClosed = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.5 6.1c.5-.1 1-.1 1.5-.1 5.9 0 9.5 6 9.5 6a16 16 0 0 1-3.1 3.6M6.2 7.8A16.5 16.5 0 0 0 2.5 12s3.6 6 9.5 6c1.4 0 2.6-.3 3.7-.8"/><path d="M10 10a2.7 2.7 0 0 0 3.9 3.9"/></svg>';

  function addEye(input) {
    if (input.dataset.capsuPasswordToggle === 'true') return;
    if (input.closest('.capsu-password-wrap')) return;
    input.dataset.capsuPasswordToggle = 'true';

    const wrapper = document.createElement('div');
    wrapper.className = 'capsu-password-wrap';
    input.parentNode.insertBefore(wrapper, input);
    wrapper.appendChild(input);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'capsu-password-eye';
    button.setAttribute('aria-label', 'Show password');
    button.setAttribute('title', 'Show password');
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = eyeOpen;
    button.addEventListener('click', function () {
      const show = input.type === 'password';
      const selectionStart = input.selectionStart;
      const selectionEnd = input.selectionEnd;
      input.type = show ? 'text' : 'password';
      button.innerHTML = show ? eyeClosed : eyeOpen;
      button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      button.setAttribute('title', show ? 'Hide password' : 'Show password');
      button.setAttribute('aria-pressed', String(show));
      // Preserve cursor location without stealing focus from the password input.
      if (document.activeElement === input && selectionStart != null && selectionEnd != null) {
        try { input.setSelectionRange(selectionStart, selectionEnd); } catch (_) {}
      }
    });
    wrapper.appendChild(button);
  }

  function setup() {
    document.querySelectorAll('input[type="password"]').forEach(addEye);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup);
  else setup();
})();
