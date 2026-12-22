/* Demo HUD: scenario steps, live event log, clipboard mirror, fixture seeders, reset.
   Plain light bar pinned to the bottom; pages reserve space with padding-bottom. */
(function () {
  'use strict';
  var buf = [], clips = [];

  window.__hudLog = function (msg, cls) {
    buf.push({ msg: String(msg), cls: cls || 'log', t: new Date().toLocaleTimeString() });
    if (buf.length > 200) buf.shift();
    renderLog();
  };
  window.__hudClipboard = function (text) {
    clips.unshift(String(text));
    if (clips.length > 3) clips.pop();
    renderClips();
  };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function renderLog() {
    var box = document.getElementById('hud-log');
    if (!box) return;
    box.innerHTML = '';
    buf.slice(-60).forEach(function (r) {
      var line = el('div', 'hud-line hud-' + r.cls);
      line.appendChild(el('span', 'hud-t', r.t));
      line.appendChild(el('span', null, r.msg));
      box.appendChild(line);
    });
    box.scrollTop = box.scrollHeight;
  }
  function renderClips() {
    var box = document.getElementById('hud-clips');
    if (!box) return;
    box.innerHTML = '';
    clips.forEach(function (c) { box.appendChild(el('pre', 'hud-clip', c)); });
  }
  function injectCss() {
    if (document.getElementById('hud-css')) return;
    var s = document.createElement('style');
    s.id = 'hud-css';
    s.textContent = [
      '#demo-hud{position:fixed;left:0;right:0;bottom:0;z-index:7000;background:#fff;',
      'border-top:2px solid #2f6feb;color:#1c1e21;',
      'font:12px/1.45 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
      '.hud-head{display:flex;justify-content:space-between;align-items:center;padding:5px 12px;',
      'background:#f4f5f7;border-bottom:1px solid #d8dce1;font-weight:600}',
      '.hud-body{display:flex;gap:16px;padding:8px 12px;max-height:164px;overflow-y:auto}',
      '.hud-collapsed .hud-body{display:none}',
      '.hud-col{flex:1;min-width:0}',
      '.hud-steps{margin:0 0 6px 18px;padding:0}',
      '.hud-steps li{margin-bottom:3px}',
      '.hud-sub{margin:6px 0 3px;color:#697077;text-transform:uppercase;font-size:10px;letter-spacing:.05em}',
      '#hud-log{max-height:96px;overflow-y:auto;background:#f4f5f7;border:1px solid #d8dce1;',
      'border-radius:4px;padding:5px 7px;font-family:ui-monospace,Consolas,monospace;font-size:11px}',
      '.hud-line{margin-bottom:2px;word-break:break-word}',
      '.hud-t{color:#697077;margin-right:6px}',
      '.hud-warn{color:#9a6700}.hud-error{color:#cf222e}.hud-ok{color:#1a7f37}.hud-signal{color:#2f6feb}',
      '.hud-clip{background:#f4f5f7;border:1px solid #d8dce1;border-radius:4px;padding:5px 7px;',
      'white-space:pre-wrap;word-break:break-word;max-height:52px;overflow-y:auto;margin:0 0 5px;',
      'font-family:ui-monospace,Consolas,monospace;font-size:11px}',
      '.hud-btn{background:#fff;color:#1c1e21;border:1px solid #b6bdc6;border-radius:4px;',
      'padding:2px 9px;margin:2px 4px 2px 0;cursor:pointer;font-size:11px}',
      '.hud-btn:hover{border-color:#2f6feb;color:#2f6feb}',
      '.hud-reset{width:100%;margin-top:8px}',
      '.hud-note{margin-top:6px;color:#697077;font-size:10px}'
    ].join('');
    document.head.appendChild(s);
  }

  window.__hudInit = function (scenario) {
    injectCss();
    var old = document.getElementById('demo-hud');
    if (old) old.remove();

    var hud = el('div'); hud.id = 'demo-hud';
    var head = el('div', 'hud-head');
    var title = String(scenario.title || 'Mock CRM').replace(/\s*\[[^\]]*\]\s*$/, '');
    head.appendChild(el('span', null, 'Demo HUD - ' + title));
    var toggle = el('button', 'hud-btn', 'Hide');
    toggle.onclick = function () {
      hud.classList.toggle('hud-collapsed');
      toggle.textContent = hud.classList.contains('hud-collapsed') ? 'Show' : 'Hide';
    };
    head.appendChild(toggle);

    var body = el('div', 'hud-body');
    var left = el('div', 'hud-col');
    var right = el('div', 'hud-col');

    var steps = el('ol', 'hud-steps');
    (scenario.steps || []).forEach(function (s) { steps.appendChild(el('li', null, s)); });
    left.appendChild(steps);

    var reset = el('button', 'hud-btn hud-reset', 'Reset demo state (GM storage + session + reload)');
    reset.onclick = function () {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf('__gm_demo__') === 0) localStorage.removeItem(k);
      });
      sessionStorage.clear();
      location.reload();
    };
    left.appendChild(reset);
    left.appendChild(el('div', 'hud-note',
      'Run one scenario tab at a time: GM storage is shared across tabs, exactly like Tampermonkey.'));

    if (scenario.fixtures && window.FIXTURES) {
      right.appendChild(el('div', 'hud-sub', 'Seed clipboard (then paste into the target field):'));
      scenario.fixtures.forEach(function (f) {
        var b = el('button', 'hud-btn', f.label);
        b.onclick = function () {
          var text = window.FIXTURES[f.key];
          try {
            navigator.clipboard.writeText(text).then(
              function () { window.__hudLog('Fixture copied: ' + f.label, 'ok'); },
              function () { window.__hudLog('Copy blocked - click the page first, then retry.', 'warn'); }
            );
          } catch (e) { window.__hudLog('Clipboard unavailable in this context.', 'warn'); }
        };
        right.appendChild(b);
      });
    }

    right.appendChild(el('div', 'hud-sub', 'Clipboard mirror (last 3 writes):'));
    var clipsBox = el('div'); clipsBox.id = 'hud-clips'; right.appendChild(clipsBox);
    right.appendChild(el('div', 'hud-sub', 'Event log:'));
    var logBox = el('div'); logBox.id = 'hud-log'; right.appendChild(logBox);

    body.appendChild(left); body.appendChild(right);
    hud.appendChild(head); hud.appendChild(body);
    document.body.appendChild(hud);
    renderLog(); renderClips();
  };
})();
