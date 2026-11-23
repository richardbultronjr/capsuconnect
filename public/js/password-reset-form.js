/* Forgot/reset password forms. Never store the one-time token in localStorage. */
(function () {
  'use strict';
  const form = document.getElementById('passwordResetForm');
  if (!form) return;

  const isReset = document.body.dataset.capsuAuthPage === 'reset';
  const status = document.getElementById('passwordResetMessage');
  const button = form.querySelector('button[type="submit"]');
  const params = new URLSearchParams(window.location.search);
  const token = isReset ? (params.get('token') || '') : '';
  const linkedEmail = isReset ? (params.get('email') || '').trim().toLowerCase() : '';

  // Remove the one-time token and email from browser history immediately.
  if (isReset && window.location.search) {
    window.history.replaceState(null, '', window.location.pathname);
  }

  function showStatus(text, kind) {
    status.textContent = text;
    status.dataset.state = kind || '';
  }

  if (isReset) {
    const emailRow = document.getElementById('resetEmailRow');
    const emailInput = document.getElementById('resetEmail');
    if (linkedEmail) {
      emailInput.value = linkedEmail;
      emailRow.hidden = false;
    }
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      showStatus('This reset link is missing or invalid. Request a new password-reset email.', 'error');
      form.hidden = true;
    }
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (button.disabled) return;

    const fields = Object.fromEntries(new FormData(form));
    let payload;
    if (isReset) {
      if (!/^[a-f0-9]{64}$/i.test(token)) {
        showStatus('This reset link is invalid. Request a new one.', 'error');
        return;
      }
      if (typeof fields.new_password !== 'string' || fields.new_password.length < 12 || fields.new_password.length > 128 ||
          !/[a-z]/.test(fields.new_password) || !/[A-Z]/.test(fields.new_password) || !/[0-9]/.test(fields.new_password)) {
        showStatus('Use 12–128 characters with uppercase, lowercase, and a number.', 'error');
        return;
      }
      if (fields.new_password !== fields.confirm_password) {
        showStatus('The two passwords do not match.', 'error');
        return;
      }
      payload = { token, new_password: fields.new_password, confirm_password: fields.confirm_password };
      if (linkedEmail) payload.email = linkedEmail;
    } else {
      const email = String(fields.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showStatus('Please enter a valid email address.', 'error');
        return;
      }
      payload = { email };
    }

    button.disabled = true;
    const previousLabel = button.textContent;
    button.textContent = isReset ? 'Updating password…' : 'Sending link…';
    showStatus('', '');
    try {
      const response = await fetch('https://capsuconnect-api.onrender.com/api/auth/' + (isReset ? 'reset-password' : 'forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        showStatus(result.message || 'Unable to complete your request. Please try again.', 'error');
        return;
      }
      if (isReset) {
        form.reset();
        form.hidden = true;
        showStatus('', '');
        document.getElementById('passwordResetSuccess').hidden = false;
      } else {
        showStatus(result.message || 'If the account is active, you will receive a reset link shortly.', 'success');
      }
    } catch (_) {
      showStatus('Could not connect to CAPSU Connect. Check your connection and try again.', 'error');
    } finally {
      button.disabled = false;
      button.textContent = previousLabel;
    }
  });
})();
