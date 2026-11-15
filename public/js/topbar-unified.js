/* CAPSU Connect - unified top navbar + light/dark switch (all portals) */
(function () {
  var KEY = 'capsu-theme';
  var root = document.documentElement;
  var portal = (document.currentScript && document.currentScript.getAttribute('data-portal')) || '';

  // CAPSU Connect now supports light mode only.
  function getTheme() { return 'light'; }
  function setTheme() {
    root.setAttribute('data-cap-theme', 'light');
    root.style.colorScheme = 'light';
    try { localStorage.setItem(KEY, 'light'); } catch (e) {}
    document.querySelectorAll('.cap-theme-toggle,.theme-switch,.theme-toggle,#themeToggle,#themeSwitch')
      .forEach(function (el) { el.remove(); });
  }
  setTheme();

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

    header.appendChild(brand);
    header.appendChild(right);
    setTheme();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();

  window.addEventListener('storage', function (e) {
    if (e.key === KEY) setTheme();
  });
})();
