(function () {
  "use strict";
  const form = document.getElementById('passwordResetForm');
  if (!form) return;
  const message = document.getElementById('passwordResetMessage');
  const resetToken = new URLSearchParams(location.search).get('token');
  if (resetToken) history.replaceState(null, '', location.pathname);
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    const reset = location.pathname.includes('/reset-password.html');
    const token = resetToken;
    const fields = Object.fromEntries(new FormData(form));
    if (reset && !token) { message.textContent = 'This reset link is missing its token.'; return; }
    if (reset && fields.new_password !== fields.confirm_password) { message.textContent = 'Passwords do not match.'; return; }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true; message.textContent = 'Please wait…';
    try {
      const response = await fetch('https://capsuconnect-api.onrender.com/api/auth/' + (reset ? 'reset-password' : 'forgot-password'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reset ? { token, ...fields } : fields)
      });
      const result = await response.json();
      message.textContent = result.message || (response.ok ? 'Request received.' : 'Unable to complete request.');
      if (response.ok && reset) form.reset();
    } catch (_) { message.textContent = 'Could not reach the server. Try again.'; }
    finally { button.disabled = false; }
  });
})();
