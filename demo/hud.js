/* Demo HUD: top-right popup. The guide ticks each step automatically as the
   human completes it (page click, hotkey, prompt, fixture, clipboard, back, nav).
   The scenario name sits in the HUD head, in a plain banner at the top of the
   page, and in the tab title. Fixture buttons, clipboard mirror, event log and
   reset sit below the steps. */
(function () {
  'use strict';
  var buf = [], clips = [];
  var checks = [], done = [], lis = [], progressEl = null, actionable = 0;
  var baseTitle = null;

  function emit(e) { if (window.__hudEmit) window.__hudEmit(e); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  window.__hudLog = function (msg, cls) {
    buf.push({ msg: String(msg), cls: cls || 'log', t: new Date().toLocaleTimeString() });
    if (buf.length > 200) buf.shift();
    renderLog();
  };
  window.__hudClipboard = function (text) {
    clips.unshift(String(text));
    if (clips.length > 3) clips.pop();
    renderClips();
    emit({ kind: 'clip', text: String(text) });
  };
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
  function stepText(node, text) {
    String(text).split(/((?:Alt|Ctrl|Shift|Meta)\+[A-Za-z0-9]+)/g).forEach(function (p) {
      if (/^(?:Alt|Ctrl|Shift|Meta)\+[A-Za-z0-9]+$/.test(p)) node.appendChild(el('kbd', null, p));
      else if (p) node.appendChild(document.createTextNode(p));
    });
  }

  function K() { return { t: 'key', k: Array.prototype.slice.call(arguments) }; }
  function S(s) { return { t: 'sel', s: s }; }
  function N(h) { return { t: 'nav', h: h }; }
  function AUTO(key) { return { t: 'auto', key: key }; }
  var P = { t: 'prompt' }, CL = { t: 'clip' }, F = { t: 'fixture' }, B = { t: 'back' }, CLICK = { t: 'click' };
  var CHECKS = {
    'Case router': [null, null, B, null],
    'Verified Paste Loop & Save Slam': [K('Alt+V'), P, null, null, null, CL],
    'Cross-Frame Signal Relay': [K('Alt+Q', 'Alt+A'), P, null, null],
    'Queue Transfer': [K('Alt+Y', 'Alt+H', 'Alt+U'), null, null, null, N('#/queue')],
    'Compliance Note': [K('Alt+R'), F, P, null, CL],
    'Sanctions Extraction UI': [K('Alt+G'), F, null, null, CL],
    'Automated Account Restriction': [K('Alt+V'), null, null, null, null, CL],
    'AngularJS Scope Bridge': [K('Alt+W', 'Alt+S'), null, null, CL],
    'Sanctions Autofill': [K('Alt+E'), F, null, CL],
    'Note composer': [null, K('Alt+W', 'Alt+S', 'Alt+E'), null, CL],
    'Automated Translation': [K('Alt+U', 'Alt+J'), null, null, null],
    'Context multi tool': [S('.req-row'), K('Ctrl+Q'), null, null],
    'Profile overview': [null, null],
    'General info': [null, null],
    'Risk signals': [null, K('Alt+T'), CL],
    'Auto-Open Reviews': [null, B, null],
    'Compliance level updater': [null, null, null],
    'Element Auto-Clicker': [null, AUTO('case-open'), null, null],
    'Risk flag highlighter': [null, null, S('.sig-controls')],
    'ASCII Transliterator': [S('.sample-row'), K('Alt+T'), P, CL],
    'Compliance Tag Automation': [K('Alt+C'), null, null, null],
    'ID extract & redirect': [null, null, null]
  };
  function triggersFor(title) {
    if (title === 'Profile overview' || title === 'General info') return ['manual'];
    var map = CHECKS[title] || [];
    for (var i = 0; i < map.length; i++) {
      if (map[i] && map[i].t === 'key') return map[i].k.slice();
    }
    return ['auto'];
  }
  function matches(c, e) {
    if (!c) return false;
    if (c.t === 'click') return e.kind === 'pageclick';
    if (c.t === 'key') return e.kind === 'key' && c.k.indexOf(e.combo) !== -1;
    if (c.t === 'prompt') return e.kind === 'prompt';
    if (c.t === 'clip') return e.kind === 'clip';
    if (c.t === 'fixture') return e.kind === 'fixture';
    if (c.t === 'back') return e.kind === 'back';
    if (c.t === 'nav') return e.kind === 'nav' && e.hash.indexOf(c.h) !== -1;
    if (c.t === 'sel') return e.kind === 'pageclick' && e.target && e.target.closest && !!e.target.closest(c.s);
    if (c.t === 'auto') return e.kind === 'auto' && e.key === c.key;
    return false;
  }
  function tick(e) {
    var changed = false;
    for (var i = 0; i < checks.length; i++) {
      if (!checks[i] || done[i]) continue;
      if (matches(checks[i], e)) { done[i] = true; lis[i].classList.add('done'); changed = true; }
    }
    if (changed) updateProgress();
  }
  function updateProgress() {
    var d = 0;
    for (var i = 0; i < checks.length; i++) if (checks[i] && done[i]) d++;
    if (progressEl) {
      progressEl.textContent = d + '/' + actionable;
      progressEl.classList.toggle('complete', actionable > 0 && d === actionable);
    }
  }
  function installBus() {
    if (window.__hudBus) return;
    window.__hudBus = true;
    window.addEventListener('keydown', function (e) {
      var mods = [];
      if (e.altKey) mods.push('Alt');
      if (e.ctrlKey) mods.push('Ctrl');
      if (e.shiftKey) mods.push('Shift');
      if (e.metaKey) mods.push('Meta');
      if (!mods.length) return;
      var code = e.code || '', k = null;
      if (code.indexOf('Key') === 0) k = code.slice(3);
      else if (code.indexOf('Digit') === 0) k = code.slice(5);
      else if (e.key && e.key.length === 1) k = e.key.toUpperCase();
      if (k) emit({ kind: 'key', combo: mods.join('+') + '+' + k });
    }, true);
    document.addEventListener('pointerdown', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('#demo-hud')) return;
      emit({ kind: 'pageclick', target: t });
    }, true);
    window.addEventListener('popstate', function () { emit({ kind: 'back' }); });
    window.addEventListener('hashchange', function () { emit({ kind: 'nav', hash: location.hash }); });
    var op = window.prompt;
    window.prompt = function (m, d) {
      var r = op.call(window, m, d);
      if (r !== null) emit({ kind: 'prompt', value: r });
      return r;
    };
  }
  function injectCss() {
    if (document.getElementById('hud-css')) return;
    var s = document.createElement('style');
    s.id = 'hud-css';
    s.textContent = [
      '#demo-hud{position:fixed;top:12px;right:12px;width:360px;max-height:calc(100vh - 24px);',
      'z-index:7000;display:flex;flex-direction:column;background:#fff;border:1px solid #d8dce1;',
      'border-radius:6px;color:#1c1e21;',
      'font:12px/1.45 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
      '.hud-head{display:flex;align-items:center;gap:8px;padding:7px 12px;background:#fff;',
      'border-bottom:1px solid #d8dce1;border-radius:6px 6px 0 0}',
      '.hud-collapsed .hud-head{border-bottom:0;border-radius:6px}',
      '.hud-scenario-name{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.hud-progress{margin-left:auto;font-size:11px;color:#697077;font-weight:600;flex:none}',
      '.hud-progress.complete{color:#1c1e21}',
      '.hud-body{padding:10px 12px;overflow-y:auto}',
      '.hud-collapsed .hud-body{display:none}',
      '.hud-sub{margin:10px 0 4px;color:#697077;font-size:11px;font-weight:600}',
      '.hud-steps{list-style:none;margin:0 0 4px;padding:0}',
      '.hud-steps li{display:flex;gap:8px;align-items:flex-start;margin-bottom:6px}',
      '.hud-steps li.info{color:#697077}',
      '.step-box{flex:none;width:16px;height:16px;border:1px solid #b6bdc6;border-radius:3px;background:#fff;position:relative;margin-top:1px}',
      'li.done .step-box{background:#1c1e21;border-color:#1c1e21}',
      'li.done .step-box::after{content:"";position:absolute;left:4px;top:1px;width:4px;height:8px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}',
      'li.done .step-text{color:#697077}',
      '.step-info-mark{flex:none;width:16px;text-align:center;color:#b6bdc6;margin-top:1px}',
      '.step-text{min-width:0}',
      '.hud-steps kbd{font:inherit;background:none;border:0;padding:0;white-space:nowrap}',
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
      '.hud-btn:hover{border-color:#1c1e21;color:#1c1e21}',
      '.hud-reset{width:100%;margin-top:10px}',
      '#demo-scenario-banner{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 14px;',
      'color:#1c1e21;font:12px/1.45 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
      '#demo-scenario-banner .banner-title{font-size:13px;font-weight:600}',
      '#demo-scenario-banner .banner-trigger{color:#697077}',
      '#demo-scenario-banner kbd{font:inherit;background:none;border:0;padding:0}'
    ].join('');
    document.head.appendChild(s);
  }

  function renderBanner(title, triggers) {
    var old = document.getElementById('demo-scenario-banner');
    if (old) old.remove();
    var b = el('div'); b.id = 'demo-scenario-banner';
    b.appendChild(el('strong', 'banner-title', title));
    b.appendChild(document.createTextNode(' '));
    triggers.forEach(function (t) {
      if (/^(?:Alt|Ctrl|Shift|Meta)\+/.test(t)) b.appendChild(el('kbd', 'hud-trigger', t));
      else b.appendChild(el('span', 'banner-trigger hud-trigger', t));
      b.appendChild(document.createTextNode(' '));
    });
    document.body.insertBefore(b, document.body.firstChild);
  }

  window.__hudInit = function (scenario) {
    injectCss();
    installBus();
    var old = document.getElementById('demo-hud');
    if (old) old.remove();
    document.body.classList.add('has-hud');

    var title = String(scenario.title || 'Mock CRM').replace(/\s*\[[^\]]*\]\s*$/, '');
    var triggers = triggersFor(title);
    if (baseTitle === null) baseTitle = document.title;
    document.title = title + ' — ' + baseTitle;
    renderBanner(title, triggers);

    var hud = el('div'); hud.id = 'demo-hud';
    var head = el('div', 'hud-head');
    head.appendChild(el('span', 'hud-scenario-name', title));
    progressEl = el('span', 'hud-progress', '');
    head.appendChild(progressEl);
    var toggle = el('button', 'hud-btn', 'Hide');
    toggle.onclick = function () {
      hud.classList.toggle('hud-collapsed');
      toggle.textContent = hud.classList.contains('hud-collapsed') ? 'Show' : 'Hide';
    };
    head.appendChild(toggle);

    var body = el('div', 'hud-body');

    var srcSteps = scenario.steps || [];
    var texts = ['Click the page once to enable hotkeys and clipboard.'].concat(srcSteps);
    var map = CHECKS[title] || [];
    checks = [CLICK];
    for (var i = 0; i < srcSteps.length; i++) checks.push(map[i] || null);
    done = []; lis = []; actionable = 0;
    var list = el('ol', 'hud-steps');
    texts.forEach(function (txt, idx) {
      var c = checks[idx];
      var li = el('li', c ? 'step' : 'step info');
      if (c) { li.appendChild(el('span', 'step-box')); actionable++; }
      else { li.appendChild(el('span', 'step-info-mark', '-')); }
      var tx = el('span', 'step-text');
      stepText(tx, txt);
      li.appendChild(tx);
      list.appendChild(li);
      lis.push(li); done.push(false);
    });
    body.appendChild(list);
    updateProgress();

    if (scenario.fixtures && scenario.fixtures.length && window.FIXTURES) {
      body.appendChild(el('div', 'hud-sub', 'Samples'));
      scenario.fixtures.forEach(function (f) {
        var b = el('button', 'hud-btn', f.label);
        b.onclick = function () {
          emit({ kind: 'fixture', key: f.key });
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

    body.appendChild(el('div', 'hud-sub', 'Clipboard'));
    var clipsBox = el('div'); clipsBox.id = 'hud-clips'; body.appendChild(clipsBox);
    body.appendChild(el('div', 'hud-sub', 'Event log'));
    var logBox = el('div'); logBox.id = 'hud-log'; body.appendChild(logBox);

    var reset = el('button', 'hud-btn hud-reset', 'Reset demo');
    reset.onclick = function () {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf('__gm_demo__') === 0) localStorage.removeItem(k);
      });
      sessionStorage.clear();
      location.reload();
    };
    body.appendChild(reset);

    hud.appendChild(head); hud.appendChild(body);
    document.body.appendChild(hud);
    window.__hudEmit = tick;
    renderLog(); renderClips();
  };
})();
