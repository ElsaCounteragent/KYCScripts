/* Demo HUD: scenario steps, live event log, clipboard mirror, fixture seeders, reset. */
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
      '#demo-hud{position:fixed;top:12px;right:12px;width:340px;max-height:92vh;z-index:7000;',
      'pointer-events:none;',
      'background:#0d1420;border:1px solid #3b4a63;border-radius:10px;color:#c9d6ea;',
      'font:12px/1.45 system-ui,sans-serif;display:flex;flex-direction:column;box-shadow:0 8px 24px rgba(0,0,0,.5)}',
      '#demo-hud .hud-head,#demo-hud .hud-body{pointer-events:auto}',
      '.hud-head{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;',
      'border-bottom:1px solid #3b4a63;font-weight:600;color:#8fd3ff}',
      '.hud-body{padding:10px;overflow-y:auto}',
      '.hud-collapsed .hud-body{display:none}',
      '.hud-steps{margin:0 0 8px 18px;padding:0}',
      '.hud-steps li{margin-bottom:4px}',
      '.hud-sub{margin:8px 0 4px;color:#7f93b5;text-transform:uppercase;font-size:10px;letter-spacing:.06em}',
      '#hud-log{max-height:200px;overflow-y:auto;background:#070c14;border:1px solid #22304a;',
      'border-radius:6px;padding:6px;font-family:ui-monospace,Consolas,monospace;font-size:11px}',
      '.hud-line{margin-bottom:2px;word-break:break-word}',
      '.hud-t{color:#51617d;margin-right:6px}',
      '.hud-warn{color:#ffcc66}.hud-error{color:#ff6b6b}.hud-ok{color:#7ee787}',
      '.hud-signal{color:#c792ea}.hud-clip{color:#8fd3ff}',
      '.hud-clip{background:#070c14;border:1px solid #22304a;border-radius:6px;padding:6px;',
      'white-space:pre-wrap;word-break:break-word;max-height:110px;overflow-y:auto;margin:0 0 6px}',
      '.hud-btn{background:#1b2740;color:#c9d6ea;border:1px solid #3b4a63;border-radius:6px;',
      'padding:3px 8px;margin:2px 4px 2px 0;cursor:pointer;font-size:11px}',
      '.hud-btn:hover{background:#27395e}',
      '.hud-reset{width:100%;margin-top:10px}',
      '.hud-note{margin-top:8px;color:#51617d;font-size:10px}'
    ].join('');
    document.head.appendChild(s);
  }

  window.__hudInit = function (scenario) {
    injectCss();
    var old = document.getElementById('demo-hud');
    if (old) old.remove();

    var hud = el('div'); hud.id = 'demo-hud';
    var head = el('div', 'hud-head');
    head.appendChild(el('span', null, 'Demo HUD - ' + (scenario.title || 'Mock CRM')));
    var toggle = el('button', 'hud-btn', '-');
    toggle.onclick = function () {
      hud.classList.toggle('hud-collapsed');
      toggle.textContent = hud.classList.contains('hud-collapsed') ? '+' : '-';
    };
    head.appendChild(toggle);

    var body = el('div', 'hud-body');
    var steps = el('ol', 'hud-steps');
    (scenario.steps || []).forEach(function (s) { steps.appendChild(el('li', null, s)); });
    body.appendChild(steps);

    if (scenario.fixtures && window.FIXTURES) {
      var fr = el('div');
      fr.appendChild(el('div', 'hud-sub', 'Seed clipboard (then paste into the target field):'));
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
        fr.appendChild(b);
      });
      body.appendChild(fr);
    }

    body.appendChild(el('div', 'hud-sub', 'Clipboard mirror (last 3 writes):'));
    var clipsBox = el('div'); clipsBox.id = 'hud-clips'; body.appendChild(clipsBox);
    body.appendChild(el('div', 'hud-sub', 'Event log:'));
    var logBox = el('div'); logBox.id = 'hud-log'; body.appendChild(logBox);

    var reset = el('button', 'hud-btn hud-reset', 'Reset demo state (GM storage + session + reload)');
    reset.onclick = function () {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf('__gm_demo__') === 0) localStorage.removeItem(k);
      });
      sessionStorage.clear();
      location.reload();
    };
    body.appendChild(reset);
    body.appendChild(el('div', 'hud-note',
      'Run one scenario tab at a time: GM storage is shared across tabs, exactly like Tampermonkey.'));

    hud.appendChild(head); hud.appendChild(body);
    document.body.appendChild(hud);
    renderLog(); renderClips();
  };
})();