/* Demo HUD: a top-right popup carrying the full scenario guide, fixture seeders,
   clipboard mirror, live event log and reset. Pages reserve right-hand space via
   body.has-hud so the panel never covers interactive content on desktop widths. */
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
  // Render a guide step, turning hotkey combos such as Alt+V into kbd chips.
  function renderStep(text) {
    var li = el('li');
    String(text).split(/((?:Alt|Ctrl|Shift|Meta)\+[A-Za-z0-9]+)/g).forEach(function (part) {
      if (/^(?:Alt|Ctrl|Shift|Meta)\+[A-Za-z0-9]+$/.test(part)) li.appendChild(el('kbd', null, part));
      else if (part) li.appendChild(document.createTextNode(part));
    });
    return li;
  }
  function injectCss() {
    if (document.getElementById('hud-css')) return;
    var s = document.createElement('style');
    s.id = 'hud-css';
    s.textContent = [
      '#demo-hud{position:fixed;top:12px;right:12px;width:360px;max-height:calc(100vh - 24px);',
      'z-index:7000;display:flex;flex-direction:column;background:#fff;border:1px solid #d8dce1;',
      'border-radius:6px;box-shadow:0 4px 14px rgba(28,30,33,.14);color:#1c1e21;',
      'font:12px/1.45 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
      '.hud-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 12px;',
      'background:#f4f5f7;border-bottom:1px solid #d8dce1;border-radius:6px 6px 0 0;font-weight:600}',
      '.hud-collapsed .hud-head{border-bottom:0;border-radius:6px}',
      '.hud-body{padding:10px 12px;overflow-y:auto}',
      '.hud-collapsed .hud-body{display:none}',
      '.hud-title{font-weight:600;font-size:13px;margin-bottom:2px}',
      '.hud-sub{margin:10px 0 4px;color:#697077;text-transform:uppercase;font-size:10px;letter-spacing:.05em}',
      '.hud-steps{margin:0 0 4px 18px;padding:0}',
      '.hud-steps li{margin-bottom:5px}',
      '.hud-steps kbd{background:#e5e7eb;border:1px solid #d8dce1;border-radius:3px;padding:0 4px;font-size:11px;white-space:nowrap}',
      '#hud-log{max-height:150px;overflow-y:auto;background:#f4f5f7;border:1px solid #d8dce1;',
      'border-radius:4px;padding:5px 7px;font-family:ui-monospace,Consolas,monospace;font-size:11px}',
      '.hud-line{margin-bottom:2px;word-break:break-word}',
      '.hud-t{color:#697077;margin-right:6px}',
      '.hud-warn{color:#9a6700}.hud-error{color:#cf222e}.hud-ok{color:#1a7f37}.hud-signal{color:#2f6feb}',
      '.hud-clip{background:#f4f5f7;border:1px solid #d8dce1;border-radius:4px;padding:5px 7px;',
      'white-space:pre-wrap;word-break:break-word;max-height:72px;overflow-y:auto;margin:0 0 5px;',
      'font-family:ui-monospace,Consolas,monospace;font-size:11px}',
      '.hud-btn{background:#fff;color:#1c1e21;border:1px solid #b6bdc6;border-radius:4px;',
      'padding:2px 9px;margin:2px 4px 2px 0;cursor:pointer;font-size:11px}',
      '.hud-btn:hover{border-color:#2f6feb;color:#2f6feb}',
      '.hud-reset{width:100%;margin-top:10px}',
      '.hud-note{margin-top:8px;color:#697077;font-size:10px}'
    ].join('');
    document.head.appendChild(s);
  }

  window.__hudInit = function (scenario) {
    injectCss();
    var old = document.getElementById('demo-hud');
    if (old) old.remove();
    document.body.classList.add('has-hud');

    var hud = el('div'); hud.id = 'demo-hud';
    var head = el('div', 'hud-head');
    head.appendChild(el('span', null, 'Demo HUD'));
    var toggle = el('button', 'hud-btn', 'Hide');
    toggle.onclick = function () {
      hud.classList.toggle('hud-collapsed');
      toggle.textContent = hud.classList.contains('hud-collapsed') ? 'Show' : 'Hide';
    };
    head.appendChild(toggle);

    var body = el('div', 'hud-body');
    var title = String(scenario.title || 'Mock CRM').replace(/\s*\[[^\]]*\]\s*$/, '');
    body.appendChild(el('div', 'hud-title', title));
    body.appendChild(el('div', 'hud-sub', 'How to test this scenario'));
    var steps = el('ol', 'hud-steps');
    steps.appendChild(renderStep('Click anywhere on the page once so hotkeys and clipboard access work.'));
    (scenario.steps || []).forEach(function (s) { steps.appendChild(renderStep(s)); });
    body.appendChild(steps);

    if (scenario.fixtures && window.FIXTURES) {
      body.appendChild(el('div', 'hud-sub', 'Seed clipboard (then paste into the target field)'));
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
        body.appendChild(b);
      });
    }

    body.appendChild(el('div', 'hud-sub', 'Clipboard mirror (last 3 writes)'));
    var clipsBox = el('div'); clipsBox.id = 'hud-clips'; body.appendChild(clipsBox);
    body.appendChild(el('div', 'hud-sub', 'Event log'));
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
