/* Demo HUD: top-right popup. The guide ticks each step automatically as the
   human completes it (page click, hotkey, prompt, fixture, clipboard, back, nav).
   Informational steps render as plain notes. Fixture seeders, clipboard mirror,
   live event log and reset sit below the guide. */
(function () {
  'use strict';
  var buf = [], clips = [];
  var checks = [], done = [], lis = [], progressEl = null, actionable = 0;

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

  /* Observable window.close (mirrors the window.prompt wrapper below). Two
     scenarios — Compliance level updater, ID extract & redirect — call
     window.close() the instant they succeed. The userscripts stay untouched:
     the harness intercepts the call, logs it, shows a plain result panel with a
     visible countdown, sends a completion record to the launcher, and only then
     runs the ORIGINAL close. "Keep open" cancels the countdown for inspection;
     "Close now" closes immediately. The default still closes on its own.
     Installed at hud.js load time (before any userscript executes), so even the
     level updater's immediate close-on-reload recovery path is observable. */
  /* Observable completion notices (shared by two kinds of scenario). The
     self-closing scenarios (Compliance level updater, ID extract & redirect) call
     window.close() the instant they succeed; the auto-completing scenarios (Case
     router, Auto-Open Reviews) finish their action just as fast. The userscripts
     stay untouched: the harness logs the completion, shows a plain result panel
     with a visible countdown and "Keep open" / "Close now" (or "Dismiss") controls,
     and sends a completion record to the launcher. For closing scenarios the
     countdown ends in the ORIGINAL window.close(); for auto scenarios it simply
     dismisses the notice (the window stays open). Installed at hud.js load time,
     before any userscript executes, so even an immediate close-on-reload is seen. */
  var NOTICE_COUNTDOWN_S = 7;
  var origClose = window.close;
  var noticeState = 'idle'; // idle -> pending -> kept | done
  var noticeTimer = null, noticePanel = null, noticeCount = null, noticeCfg = null;

  function resolveResult(r) {
    // Pages register the concrete outcome (string, or function read at notice time).
    try { if (typeof r === 'function') r = r(); } catch (e) { r = null; }
    return r ? String(r) : 'The script completed its run on this page.';
  }
  function sendCompletionRecord(result) {
    var key = new URLSearchParams(location.search).get('scripts') || 'demo';
    var rec = { result: result, t: Date.now() };
    // Persistent fallback: survives launcher reloads, works without an opener.
    try { localStorage.setItem('kyc_demo_last_run_' + key, JSON.stringify(rec)); } catch (e) {}
    // Immediate when an opener exists (the self-closing windows are opened by it).
    try {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage({ type: 'kyc-demo-complete', key: key, result: rec.result, t: rec.t }, location.origin);
      }
    } catch (e) {}
  }
  function finishNotice() {
    if (noticeState === 'done') return;
    noticeState = 'done';
    clearInterval(noticeTimer);
    if (noticeCfg && noticeCfg.onFinish) noticeCfg.onFinish();
  }
  function startNotice(cfg) {
    if (noticeState !== 'idle') return; // one observable completion per page load
    noticeState = 'pending';
    noticeCfg = cfg;
    window.__hudLog(cfg.logMsg, 'log');
    sendCompletionRecord(cfg.result);
    if (cfg.beforePanel) cfg.beforePanel();
    injectCss();
    noticePanel = el('div'); noticePanel.id = 'demo-close-notice';
    noticePanel.appendChild(el('div', 'close-title', cfg.title));
    noticePanel.appendChild(el('div', 'close-result', cfg.result));
    noticeCount = el('div', 'close-count', cfg.countPrefix + NOTICE_COUNTDOWN_S + ' s.');
    noticePanel.appendChild(noticeCount);
    var actions = el('div', 'close-actions');
    var keep = el('button', 'hud-btn', 'Keep open');
    keep.onclick = function () {
      if (noticeState !== 'pending') return;
      noticeState = 'kept';
      clearInterval(noticeTimer);
      noticeCount.textContent = cfg.keepText;
      keep.disabled = true;
      window.__hudLog(cfg.keepLog, 'log');
    };
    var act = el('button', 'hud-btn', cfg.actionLabel);
    act.onclick = function () { finishNotice(); };
    actions.appendChild(keep); actions.appendChild(act);
    noticePanel.appendChild(actions);
    document.body.appendChild(noticePanel);
    var left = NOTICE_COUNTDOWN_S;
    noticeTimer = setInterval(function () {
      left -= 1;
      if (left <= 0) { finishNotice(); return; }
      if (noticeCount) noticeCount.textContent = cfg.countPrefix + left + ' s.';
    }, 1000);
  }
  function runOriginalClose() {
    if (noticeCount) noticeCount.textContent = 'Closing now.';
    window.__hudLog('Window closing (original window.close).', 'log');
    origClose.call(window);
    // Reached only if the browser refused the close (no window.open opener).
    setTimeout(function () {
      if (noticeCount) noticeCount.textContent =
        'window.close() was ignored by the browser — this window was not opened via window.open, so it stays open.';
    }, 400);
  }
  window.close = function () {
    if (noticeState !== 'idle') return;
    var result = resolveResult(window.__demoCloseResult);
    startNotice({
      title: 'Script finished — window.close() called',
      result: result,
      countPrefix: 'This window closes in ',
      keepText: 'Close cancelled — this window stays open for inspection.',
      keepLog: 'Close cancelled — window kept open for inspection.',
      actionLabel: 'Close now',
      logMsg: 'window.close() called by the script — closing in ' + NOTICE_COUNTDOWN_S + ' s. Result: ' + result,
      beforePanel: function () {
        // The level updater guards its about:blank fallback with `if (!window.closed)`.
        // `closed` is configurable on Window: shadow it so that fallback defers to the
        // harness while the close is pending. The script itself is not modified.
        try { Object.defineProperty(window, 'closed', { value: true, configurable: true, writable: true }); } catch (e) {}
      },
      onFinish: runOriginalClose
    });
  };
  // Auto-completing scenarios (Case router, Auto-Open Reviews) call this when their
  // action completes. Same observable panel + countdown + launcher record; the
  // countdown dismisses the notice — these scenarios do not close their window.
  window.__demoCompleted = function (result, opts) {
    if (noticeState !== 'idle') return;
    opts = opts || {};
    var r = resolveResult(result);
    startNotice({
      title: opts.title || 'Script finished — action completed automatically',
      result: r,
      countPrefix: 'This notice dismisses in ',
      keepText: 'Notice kept open for inspection.',
      keepLog: 'Completion notice kept open for inspection.',
      actionLabel: 'Dismiss',
      logMsg: (opts.logMsg || 'Automatic action completed.') + ' Result: ' + r,
      onFinish: function () {
        if (noticePanel) { noticePanel.remove(); noticePanel = null; noticeCount = null; }
        window.__hudLog('Completion notice dismissed.', 'log');
      }
    });
  };
  // Log script-driven window.open calls (the ID redirect's portal hop) to the HUD.
  var origOpen = window.open;
  window.open = function () {
    var w = origOpen.apply(window, arguments);
    window.__hudLog('window.open() called by the script: ' + String(arguments[0]), 'log');
    return w;
  };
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
    'Cross-Frame Signal Relay': [K('Alt+Q', 'Alt+A'), P, null, null, null],
    'Queue Transfer': [K('Alt+Y', 'Alt+H', 'Alt+U'), null, null, null, N('#/queue')],
    'Compliance Note': [K('Alt+R'), F, P, null, CL],
    'Sanctions Extraction UI': [K('Alt+G'), F, null, null, CL],
    'Automated Account Restriction': [K('Alt+V'), null, null, null, null, CL],
    'Note composer': [null, K('Alt+W', 'Alt+S'), K('Alt+E'), null, CL],
    'Automated Translation': [K('Alt+U', 'Alt+J'), null, null, null],
    'Context multi tool': [S('.req-row'), K('Ctrl+Q'), null, null, null],
    'Profile overview': [null, null],
    'General info': [null, null],
    'Risk signals': [null, null, K('Alt+T')],
    'Auto-Open Reviews': [null, null, B, null],
    'Compliance level updater': [null, null, null, null],
    'Element Auto-Clicker': [null, null, AUTO('case-open'), null],
    'Risk flag highlighter': [null, null, null],
    'ASCII Transliterator': [S('.sample-row'), K('Alt+T'), P, CL],
    'Compliance Tag Automation': [K('Alt+C'), null, null, null, null],
    'ID extract & redirect': [null, null, null]
  };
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
      'border-radius:6px;box-shadow:0 4px 14px rgba(28,30,33,.14);color:#1c1e21;',
      'font:12px/1.45 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
      '.hud-head{display:flex;align-items:center;gap:8px;padding:7px 12px;background:#f4f5f7;',
      'border-bottom:1px solid #d8dce1;border-radius:6px 6px 0 0;font-weight:600}',
      '.hud-collapsed .hud-head{border-bottom:0;border-radius:6px}',
      '.hud-progress{margin-left:auto;font-size:11px;color:#697077;font-weight:600}',
      '.hud-progress.complete{color:#1a7f37}',
      '.hud-body{padding:10px 12px;overflow-y:auto}',
      '.hud-collapsed .hud-body{display:none}',
      '.hud-title{font-weight:600;font-size:13px;margin-bottom:2px}',
      '.hud-sub{margin:10px 0 4px;color:#697077;text-transform:uppercase;font-size:10px;letter-spacing:.05em}',
      '.hud-steps{list-style:none;margin:0 0 4px;padding:0}',
      '.hud-steps li{display:flex;gap:8px;align-items:flex-start;margin-bottom:6px}',
      '.hud-steps li.info{color:#697077}',
      '.step-box{flex:none;width:16px;height:16px;border:1px solid #b6bdc6;border-radius:3px;background:#fff;position:relative;margin-top:1px}',
      'li.done .step-box{background:#1a7f37;border-color:#1a7f37}',
      'li.done .step-box::after{content:"";position:absolute;left:4px;top:1px;width:4px;height:8px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}',
      'li.done .step-text{color:#697077}',
      '.step-info-mark{flex:none;width:16px;text-align:center;color:#b6bdc6;margin-top:1px}',
      '.step-text{min-width:0}',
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
      '.hud-note{margin-top:8px;color:#697077;font-size:10px}',
      '#demo-close-notice{position:fixed;left:12px;bottom:12px;width:380px;max-width:calc(100vw - 24px);',
      'z-index:7000;background:#fff;border:1px solid #d8dce1;border-radius:6px;',
      'box-shadow:0 4px 14px rgba(28,30,33,.14);padding:10px 12px;color:#1c1e21;',
      'font:12px/1.45 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
      '.close-title{font-weight:600;margin-bottom:4px}',
      '.close-result{margin-bottom:4px}',
      '.close-count{color:#697077;margin-bottom:6px}',
      '.close-actions{display:flex;gap:6px}'
    ].join('');
    document.head.appendChild(s);
  }

  window.__hudInit = function (scenario) {
    injectCss();
    installBus();
    var old = document.getElementById('demo-hud');
    if (old) old.remove();
    document.body.classList.add('has-hud');

    var hud = el('div'); hud.id = 'demo-hud';
    var head = el('div', 'hud-head');
    head.appendChild(el('span', null, 'Demo HUD'));
    progressEl = el('span', 'hud-progress', '');
    head.appendChild(progressEl);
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

    var srcSteps = scenario.steps || [];
    // Purely automatic scenarios (e.g. the highlighter) need no page interaction,
    // so they set noClick to suppress the generic "click the page" first step.
    var needsClick = !scenario.noClick;
    var texts = (needsClick ? ['Click anywhere on the page once so hotkeys and clipboard access work.'] : []).concat(srcSteps);
    var map = CHECKS[title] || [];
    checks = needsClick ? [CLICK] : [];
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

    if (scenario.fixtures && window.FIXTURES) {
      body.appendChild(el('div', 'hud-sub', 'Seed clipboard (then paste into the target field)'));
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
    window.__hudEmit = tick;
    renderLog(); renderClips();
  };
})();
