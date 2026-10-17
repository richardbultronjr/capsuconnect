(() => {
  const key = 'capsuTheme';
  const path = location.pathname.toLowerCase();
  if (path.includes('/student/student.html')) sessionStorage.setItem('capsuReturnPath', '/student/student.html');
  else if (path.includes('/faculty/faculty.html')) sessionStorage.setItem('capsuReturnPath', '/faculty/faculty.html');
  else if (path.includes('/admin/admin.html')) sessionStorage.setItem('capsuReturnPath', '/admin/admin.html');
  const apply = theme => { document.body.dataset.theme = theme; localStorage.setItem(key, theme); };
  const init = () => {
    apply(localStorage.getItem(key) === 'light' ? 'light' : 'dark');
    if (document.getElementById('ccThemeToggle')) return;
    const button = document.createElement('button');
    button.id = 'ccThemeToggle'; button.type = 'button'; button.setAttribute('aria-label','Switch light or dark theme');
    const paint = () => { const light = document.body.dataset.theme === 'light'; button.innerHTML = `${light ? '☾' : '☀'} <span>${light ? 'Dark mode' : 'Light mode'}</span>`; };
    button.addEventListener('click', () => { apply(document.body.dataset.theme === 'light' ? 'dark' : 'light'); paint(); });
    document.body.appendChild(button); paint();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
