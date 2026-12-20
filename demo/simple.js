(function () {
  'use strict';
  var EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;
  function strip(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (EMOJI.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(EMOJI, '').replace(/\s{2,}/g, ' ');
  }
  function cleanTitle() {
    var b = document.querySelector('#demo-hud .hud-head b');
    if (b) b.textContent = b.textContent.replace(/\s*\[[^\]]*\]\s*$/, '');
  }
  function layoutHud() {
    var hud = document.getElementById('demo-hud');
    if (!hud || hud.__laid) return;
    var body = hud.querySelector('.hud-body');
    if (!body) return;
    hud.__laid = true;
    var left = document.createElement('div'); left.className = 'hud-col hud-left';
    var right = document.createElement('div'); right.className = 'hud-col';
    Array.prototype.slice.call(body.children).forEach(function (k) {
      (k.tagName === 'OL' ? left : right).appendChild(k);
    });
    body.appendChild(left); body.appendChild(right);
    cleanTitle();
  }
  function init() {
    document.body.classList.add('simple-scenario');
    layoutHud(); strip(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) {
        if (n.nodeType === 1) strip(n); else if (n.nodeType === 3 && EMOJI.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(EMOJI, '');
      }); });
      layoutHud(); cleanTitle();
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();