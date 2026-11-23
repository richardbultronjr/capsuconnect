(function () {
  "use strict";
  function setup() {
    document.querySelectorAll('input[type="password"]').forEach(function (input) {
      if (input.dataset.capsuPasswordToggle) return;
      input.dataset.capsuPasswordToggle = 'true';
      var wrapper = document.createElement('div');
      wrapper.className = 'capsu-password-wrap';
      input.parentNode.insertBefore(wrapper, input);
      wrapper.appendChild(input);
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'capsu-password-eye';
      button.setAttribute('aria-label', 'Show password');
      button.setAttribute('aria-pressed', 'false');
      button.textContent = 'Show';
      button.addEventListener('click', function () {
        var shown = input.type === 'password';
        input.type = shown ? 'text' : 'password';
        button.textContent = shown ? 'Hide' : 'Show';
        button.setAttribute('aria-label', shown ? 'Hide password' : 'Show password');
        button.setAttribute('aria-pressed', String(shown));
      });
      wrapper.appendChild(button);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup);
  else setup();
})();
