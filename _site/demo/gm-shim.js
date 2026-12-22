/* GM_* polyfill for zero-install demo mode.
 * Defines only what is missing, so the same pages also work under real Tampermonkey.
 * GM_setValue / GM_addValueChangeListener are backed by localStorage + storage events,
 * which propagate across same-origin tabs AND iframes (mirrors Tampermonkey semantics).
 */
(function () {
  'use strict';
  if (window.__gmShimInstalled) return;
  window.__gmShimInstalled = true;

  var NS = '__gm_demo__';
  var listeners = {};

  function hud(msg, cls) {
    try {
      var sink = (window.parent !== window && window.parent.__hudLog) ? window.parent.__hudLog : window.__hudLog;
      if (sink) sink(msg, cls);
    } catch (e) {}
  }
  function read(n) {
    var raw = localStorage.getItem(NS + n);
    if (raw === null) return undefined;
    try { return JSON.parse(raw).v; } catch (e) { return undefined; }
  }
  function actionOf(v) {
    if (v && typeof v === 'object' && v.action) return v.action;
    if (typeof v === 'string') { try { return JSON.parse(v).action || 'updated'; } catch (e) {} }
    return 'updated';
  }
  function emit(n, oldV, newV, remote) {
    hud('signal ' + n + ' -> ' + actionOf(newV) + (remote ? ' (delivered to this frame)' : ' (local)'), 'signal');
    (listeners[n] || []).forEach(function (f) {
      try { f(n, oldV, newV, remote); } catch (e) { console.error(e); }
    });
  }

  if (typeof window.GM_getValue === 'undefined')
    window.GM_getValue = function (n, d) { var v = read(n); return v === undefined ? d : v; };

  if (typeof window.GM_setValue === 'undefined')
    window.GM_setValue = function (n, v) {
      var old = read(n);
      localStorage.setItem(NS + n, JSON.stringify({ v: v, t: Date.now() }));
      emit(n, old, v, false); // storage events never fire in the writing document: dispatch locally
    };

  if (typeof window.GM_addValueChangeListener === 'undefined')
    window.GM_addValueChangeListener = function (n, f) {
      (listeners[n] = listeners[n] || []).push(f);
      return n + ':' + listeners[n].length;
    };

  window.addEventListener('storage', function (e) {
    if (!e.key || e.key.indexOf(NS) !== 0) return;
    var n = e.key.slice(NS.length), o, v;
    try { o = e.oldValue ? JSON.parse(e.oldValue).v : undefined; } catch (err) {}
    try { v = e.newValue ? JSON.parse(e.newValue).v : undefined; } catch (err) {}
    emit(n, o, v, true);
  });

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }
  function mirror(text) {
    text = String(text);
    if (window.__hudClipboard) window.__hudClipboard(text);
    hud('clipboard <- ' + text.slice(0, 300) + (text.length > 300 ? ' ...' : ''), 'clip');
  }

  if (typeof window.GM_setClipboard === 'undefined')
    window.GM_setClipboard = function (data) {
      var text = String(data);
      mirror(text);
      try { navigator.clipboard.writeText(text).catch(function () { legacyCopy(text); }); }
      catch (e) { legacyCopy(text); }
    };

  if (typeof window.GM_addStyle === 'undefined')
    window.GM_addStyle = function (css) {
      var s = document.createElement('style');
      s.textContent = css;
      (document.head || document.documentElement).appendChild(s);
      return s;
    };

  if (typeof window.unsafeWindow === 'undefined') window.unsafeWindow = window;

  // Mirror direct Clipboard API writes too (the Sanctions UI panel uses navigator.clipboard directly).
  try {
    if (navigator.clipboard && !navigator.clipboard.__demoWrapped) {
      var origWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = function (t) { mirror(t); return origWrite(t); };
      navigator.clipboard.__demoWrapped = true;
    }
  } catch (e) {}

  // Capture console output into the HUD (originals still run).
  ['log', 'warn', 'error'].forEach(function (k) {
    var orig = console[k].bind(console);
    console[k] = function () {
      orig.apply(null, arguments);
      var parts = Array.prototype.map.call(arguments, function (a) {
        if (typeof a === 'string') return a;
        try { return JSON.stringify(a); } catch (e) { return String(a); }
      });
      hud(parts.join(' '), k);
    };
  });
})();