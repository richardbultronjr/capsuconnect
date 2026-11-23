"use strict";
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('Reset email link contains URL-encoded registered email and token', () => {
  const source = read('routes/auth.js');
  assert.match(source, /\/reset-password\.html\?token=\$\{encodeURIComponent\(token\)\}&email=\$\{encodeURIComponent\(user\.email\)\}/);
  assert.match(source, /if \(resetEmail\) lookup\.email_hash = hashResetToken\(resetEmail\)/);
  assert.match(source, /findOneAndDelete\(lookup\)/);
});

test('Reset page has read-only email, two passwords, eye script and no-referrer policy', () => {
  const html = read('public/reset-password.html');
  assert.match(html, /id="resetEmail"[^>]*readonly/);
  assert.match(html, /name="new_password"/);
  assert.match(html, /name="confirm_password"/);
  assert.match(html, /auth-password-tools\.js/);
  assert.match(html, /name="referrer" content="no-referrer"/);
});

test('Password toggles are icon-only, accessible and not submit buttons', () => {
  const js = read('public/js/auth-password-tools.js');
  assert.match(js, /button\.type = 'button'/);
  assert.match(js, /button\.innerHTML = eyeOpen/);
  assert.match(js, /aria-label/);
  assert.doesNotMatch(js, /button\.textContent = 'Show'/);
  assert.doesNotMatch(js, /button\.textContent = 'Hide'/);
});

test('Reset page removes secret query string from browser history', () => {
  const js = read('public/js/password-reset-form.js');
  assert.match(js, /window\.history\.replaceState\(null, '', window\.location\.pathname\)/);
  assert.match(js, /if \(linkedEmail\) payload\.email = linkedEmail/);
});
