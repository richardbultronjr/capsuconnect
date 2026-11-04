/* CAPSU Connect - unified top navbar + light/dark switch (all portals) */
(function () {
  var KEY = 'capsu-theme';
  var root = document.documentElement;
  var portal = (document.currentScript && document.currentScript.getAttribute('data-portal')) || '';

  function getTheme() {
    try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; }
  }
  function setTheme(t) {
    root.setAttribute('data-cap-theme', t);
    try { localStorage.setItem(KEY, t); } catch (e) {}
    var b = document.querySelector('.cap-theme-toggle');
    if (b) {
      b.setAttribute('aria-checked', String(t === 'dark'));
      b.title = 'Switch to ' + (t === 'dark' ? 'light' : 'dark') + ' mode';
      b.querySelector('.cap-icon').textContent = t === 'dark' ? '☾' : '☀';
    }
  }

  // apply immediately (script runs in <head>) to avoid a flash
  root.setAttribute('data-cap-theme', getTheme());

  function cleanup() {
    ['capHeaderMenu', 'capHeaderTray', 'capThemeSwitch'].forEach(function (id) {
      var el = document.getElementById(id); if (el) el.remove();
    });
    document.querySelectorAll('.theme-switch,.cap-notice-dialog').forEach(function (el) { el.remove(); });
  }

  function build() {
    cleanup();
    var header = document.querySelector('header.topbar, header.top-header');
    if (!header || header.classList.contains('cap-topbar')) return;
    header.classList.add('cap-topbar');
    if (getComputedStyle(header).position === 'static') header.style.position = 'relative';

    // keep mobile menu button + logout button visible
    var menu = header.querySelector('#mobileMenu');
    if (menu) header.prepend(menu);
    var logout = header.querySelector('.logout-button');

    var brand = document.createElement('div');
    brand.className = 'cap-topbar-brand';
    brand.innerHTML = '<img src="/assets/capsu-logo.png" alt="" width="38" height="38">' +
      '<div class="cap-brand-text"><strong>CAPSU Connect</strong>' +
      (portal ? '<small></small>' : '') + '</div>';
    if (portal) brand.querySelector('small').textContent = portal;
    brand.querySelector('img').onerror = function () { this.style.display = 'none'; };

    var right = document.createElement('div');
    right.className = 'cap-topbar-right';
    if (logout) right.appendChild(logout);

    var sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'cap-theme-toggle';
    sw.setAttribute('role', 'switch');
    sw.setAttribute('aria-label', 'Toggle light/dark mode');
    sw.innerHTML = '<span class="cap-knob"></span><span class="cap-icon"></span>';
    sw.addEventListener('click', function () {
      setTheme(root.getAttribute('data-cap-theme') === 'dark' ? 'light' : 'dark');
    });
    right.appendChild(sw);

    header.appendChild(brand);
    header.appendChild(right);
    setTheme(getTheme());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();

  window.addEventListener('storage', function (e) {
    if (e.key === KEY) root.setAttribute('data-cap-theme', e.newValue === 'light' ? 'light' : 'dark');
  });
})();
