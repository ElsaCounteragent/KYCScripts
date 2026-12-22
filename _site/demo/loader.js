(function () {
  var el = document.querySelector('script[src*="loader.js"]');
  if (!el || !el.src) return;
  var base = el.src.replace(/loader\.js(\?.*)?$/, '');
  if (!document.querySelector('link[href*="simple.css"]')) {
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'simple.css';
    document.head.appendChild(l);           // appended last so it wins
  }
  if (!window.__simpleLoaded) {
    window.__simpleLoaded = true;
    var s = document.createElement('script'); s.src = base + 'simple.js'; document.head.appendChild(s);
  }
})();
/* Injects the real repo userscripts (unmodified logic) as plain <script> tags, in order. */

(function () {
  'use strict';
  var MAP = {
    macro01: 'Verified%20Paste%20Loop%20&%20Save%20Slam.js',
    crossframe: 'Cross-Frame%20Signal%20Relay.js',
    queue: 'Queue%20Transfer.js',
    note: 'Compliance%20Note.js',
    sanctionsui: 'Context-Aware%20Sanctions%20Extraction%20%26%20Template%20Generator.js',
    router: 'Case%20router.js',
    scopebridge: 'AngularJS%20Scope%20Bridge.js',
    sanctionsfill: 'Sanctions%20Autofill.js',
    translation: 'Automated%20Translation.js',
    multitool: 'Context%20multi%20tool.js',
    autoopen: 'Auto-Open%20Compliance%20Reviews.js',
    levelupdater: 'Compliance%20level%20updater.js',
    elementclicker: 'Element%20Auto-Clicker.js',
    idredirect: 'ID%20extract%20and%20redirect.js',
    highlighter: 'Important%20text%20highlighter.js',
    transliterator: 'Transliterator.user.js',
    tagautomation: 'Compliance%20Tag%20Automation.js',
    restriction: 'Automated%20Account%20Restriction.js'
  };
  window.__loadDemoScripts = function (base, keys, done) {
    var list = String(keys || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var i = 0;
    (function next() {
      if (i >= list.length) { if (done) done(); return; }
      var key = list[i++], file = MAP[key];
      if (key === 'none') { next(); return; }
      if (!file) { console.warn('Unknown script key: ' + key); next(); return; }
      var s = document.createElement('script');
      s.src = base + file;
      s.onload = function () {
        if (window.__hudLog) { window.__hudLog('Loaded userscript: ' + key, 'ok'); }
        next();
      };
      s.onerror = function () {
        if (window.__hudLog) { window.__hudLog('FAILED to load ' + file + ' - serve the REPO ROOT on :8080', 'error'); }
        next();
      };
      document.head.appendChild(s);
    })();
  };
})();