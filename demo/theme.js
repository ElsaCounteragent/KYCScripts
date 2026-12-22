(function () {
  'use strict';
  function cleanTitle() {
    var b = document.querySelector('#demo-hud .hud-head b');
    if (b) b.textContent = b.textContent.replace(/\s*\[[^\]]*\]\s*$/, '');
  }
  function init() {
    cleanTitle();
    new MutationObserver(cleanTitle).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();