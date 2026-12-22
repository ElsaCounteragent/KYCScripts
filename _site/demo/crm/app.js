/* Mock CRM SPA: #/queue, #/case/{id}, #/case/{id}/split, #/customer/{id}. */
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var scriptKeys = params.get('scripts') || 'macro01,note,sanctionsui';
  var scenarioKeys = params.get('scenario') || scriptKeys;
  var app = document.getElementById('app');
  var queueNode = null, injected = 0;

  function customerHeader(id) {
    var h = document.createElement('div');
    h.className = 'panel';
    h.innerHTML =
      '<div class="panel-title">Customer</div>' +
      '<div class="kv" data-testid="Customer.Login"><span>Login</span><span class="readonly-field"></span></div>' +
      '<div class="kv" data-testid="Customer.Profile"><span>Profile</span><span class="readonly-field"></span></div>' +
      '<div class="kv" data-testid="user-profile"><span>User ID</span><span class="readonly-field"></span></div>';
    h.querySelectorAll('.readonly-field').forEach(function (e) { e.textContent = 'cust_' + id; });
    return h;
  }

  function portalDropdown(wrap, options) {
    var input = wrap.querySelector('input');
    var arrow = wrap.querySelector('.select-choice');
    var portal = null;
    function close() { if (portal) { portal.remove(); portal = null; } }
    function open() {
      var wasOpen = !!portal;
      close();
      portal = document.createElement('ul');
      portal.className = 'custom-select-portal';
      var r = input.getBoundingClientRect();
      portal.style.left = (r.left + window.scrollX) + 'px';
      portal.style.top = (r.bottom + window.scrollY + 2) + 'px';
      portal.style.minWidth = r.width + 'px';
      options.forEach(function (t) {
        var li = document.createElement('li');
        li.className = 'custom-select-item';
        li.setAttribute('role', 'option');
        li.textContent = t;
        var seq = [];
        ['mouseover', 'mousedown', 'mouseup', 'click'].forEach(function (type) {
          li.addEventListener(type, function () {
            seq.push(type);
            if (type === 'click') {
              input.value = t;
              input.dispatchEvent(new Event('change', { bubbles: true }));
              MockCRM.log('Dropdown ' + input.id + ' <- "' + t + '" via ' + seq.join(' -> '), 'ok');
              close();
            }
          });
        });
        portal.appendChild(li);
      });
      document.body.appendChild(portal);
      if (!wasOpen) { MockCRM.log('Dropdown options portaled to <body> for ' + input.id + '.', 'log'); }
    }
    input.addEventListener('focus', open);
    input.addEventListener('click', open);
    arrow.addEventListener('click', open);
    input.addEventListener('input', function () {
      if (!portal) { open(); }
      var q = input.value.toLowerCase();
      Array.prototype.forEach.call(portal.children, function (li) {
        li.style.display = li.textContent.toLowerCase().indexOf(q) !== -1 ? '' : 'none';
      });
    });
    document.addEventListener('mousedown', function (e) {
      if (portal && !portal.contains(e.target) && !wrap.contains(e.target)) { close(); }
    });
  }

  function caseFields() {
    var wrap = document.createElement('div');
    wrap.className = 'panel';
    wrap.innerHTML =
      '<div class="panel-title">Case fields</div>' +
      '<div class="row">' +
      '  <div class="custom-select"><label>Status</label><input id="Case_Status_input"><span class="select-choice">&#9662;</span></div>' +
      '  <div class="custom-select"><label>Queue</label><input id="Case_Queue_input"><span class="select-choice">&#9662;</span></div>' +
      '</div>' +
      '<label class="block">Log description<textarea id="Case_LogDescription_input" rows="2"></textarea></label>';
    portalDropdown(wrap.querySelectorAll('.custom-select')[0], ['New', 'In Progress', 'Transferred', 'Closed']);
    portalDropdown(wrap.querySelectorAll('.custom-select')[1], ['General KYC', 'Specialized Tier Queue', 'Fraud Ops']);
    wrap.querySelector('#Case_LogDescription_input').addEventListener('change', function (e) {
      MockCRM.log('Log description updated: "' + e.target.value + '"', 'ok');
    });
    return wrap;
  }

  function buildQueue() {
    var node = document.createElement('div');
    node.className = 'panel';
    node.innerHTML =
      '<div class="panel-title">Review queue</div>' +
      '<table class="queue"><thead><tr><th>Case</th><th>Customer</th><th>Type</th><th></th></tr></thead><tbody></tbody></table>';
    var tb = node.querySelector('tbody');
    function addRow(id, type) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td>' + id + '</td><td>cust_' + id + '</td><td></td>' +
        '<td><a class="open-link" href="#/case/' + id + '">Open profile</a></td>';
      tr.children[2].textContent = type;
      tb.appendChild(tr);
    }
    addRow(900123, 'Standard review');
    addRow(900124, 'Enhanced review');
    var timer = setInterval(function () {
      if (injected >= 3) { clearInterval(timer); return; }
      injected++;
      var id = 900130 + injected;
      addRow(id, 'New arrival ' + injected);
      MockCRM.log('Queue: new case ' + id + ' injected (async arrival).', 'log');
    }, 6000);
    return node;
  }

  function buildCase(id, split) {
    window.onbeforeunload = function () { return 'Unsaved changes'; };
    var node = document.createElement('div');
    node.appendChild(customerHeader(id));
    if (split) {
      var p = document.createElement('div');
      p.className = 'panel';
      p.innerHTML = '<div class="panel-title">Log entry (embedded iframe - separate document, same origin)</div>';
      var f = document.createElement('iframe');
      f.src = 'logframe.html?scripts=' + encodeURIComponent(scriptKeys);
      f.style.width = '100%';
      f.style.height = '360px';
      f.style.border = '1px solid #22304a';
      p.appendChild(f);
      node.appendChild(p);
      window.addEventListener('message', function (e) {
        if (e.data && e.data.type === 'mock-case-saved') {
          MockCRM.toast('Case saved (macro completed inside the iframe)');
          setTimeout(function () { location.hash = '#/queue'; }, 1600);
        }
      });
    } else {
      var al = document.createElement('div');
      MockCRM.buildAutologger(al, {
        onSaved: function () { setTimeout(function () { location.hash = '#/queue'; }, 1500); }
      });
      node.appendChild(al);
      node.appendChild(caseFields());
    }
    return node;
  }

  var SCENARIOS = {
    router: { title: 'Case router', steps: [
      'Stay on the queue: within ~1s the first "Open profile" link is scrolled into view and clicked automatically.',
      'The clicked link is tagged data-automation-clicked="true" (inspect it in DevTools).',
      'Use the browser Back button: flagged links are skipped, the next fresh link is clicked.',
      'New cases arrive every 6s and are picked up too.'], fixtures: [] },
    macro01: { title: 'Verified Paste Loop & Save Slam', steps: [
      'Click this page once (focus), then press Alt+V.',
      'Enter a document reference ID in the prompt, e.g. 555123.',
      'Watch: PROCEDURE_01 submitted -> success modal -> paste-only editor appears.',
      'The first paste is dropped on purpose: the script verifies the editor content and retries.',
      'Modal dismissed, Save & Close clicked, case returns to the queue.',
      'The clipboard mirror below shows the generated template.'], fixtures: [] },
    crossframe: { title: 'Cross-Frame Signal Relay', steps: [
      'Keep this TOP page focused. Press Alt+Q (procedure B) or Alt+A (account cleared).',
      'For Alt+Q, type short notes into the prompt.',
      'The hotkey fires here, but the log panel lives in the iframe below.',
      'GM_setValue("macro_signal") is broadcast into the iframe, which submits, pastes, verifies, dismisses and saves.',
      'The top page shows the saved banner and returns to the queue.'], fixtures: [] },
    queue: { title: 'Queue Transfer', steps: [
      'Press Alt+Y (enhanced review). Alt+H = inactive account. Alt+U = custom type via prompt.',
      'Template pasted into the restrictive editor and verified (retry loop).',
      'Status options are portaled to <body>: the script finds the right option globally and clicks it with a full mouse sequence.',
      'Log description auto-filled; the queue dropdown is opened and LEFT OPEN for you.',
      'Human step: pick a queue option, then click Save & Close.'], fixtures: [] },
    note: { title: 'Compliance Note', steps: [
      'Press Alt+R to open the synthesizer overlay.',
      'Click the fixture button below, then paste into the overlay textarea.',
      'Click "Synthesize & Copy" and enter a document ref ID (e.g. 555123) in the prompt.',
      'The customer ID is scanned live from this page ([data-testid="Customer.Profile"]).',
      'The clipboard mirror shows the synthesized template.'],
      fixtures: [{ key: 'rawNote', label: 'Raw compliance note' }] },
    sanctionsui: { title: 'Sanctions Extraction UI', steps: [
      'Press Alt+G to toggle the terminal panel (bottom right).',
      'Copy a fixture below and paste it into "Raw Input String".',
      'Watch region + indication extract live (context-window regex).',
      'Try the false-positive sample: the distant "ID" mention is correctly ignored.',
      'Click "Compile & Copy" - the clipboard mirror shows the template.'],
      fixtures: [
        { key: 'sanctionsLow', label: 'Low-risk hit' },
        { key: 'sanctionsHigh', label: 'High-risk POR hit' },
        { key: 'falsePositive', label: 'False-positive test' }] },
    restriction: { title: 'Automated Account Restriction', steps: [
      'Press Alt+V and enter a document type plus numeric reference, e.g. "Passport 12345678".',
      'The script opens the closure modal and fills reason / department / category / subject.',
      'Subject options only render after the category is set — watch the deep-search poll loop.',
      'Review notes are filled inside the iframe; the critical-alert checkbox inside the Shadow DOM.',
      'Close Account is clicked, the success popup dismissed, and the reference ID copied.',
      'The clipboard mirror shows the copied reference ID.'] , fixtures: [] }
  };

  function scenarioFor(keys) {
    var list = keys.split(',').map(function (s) { return s.trim(); });
    var sc = SCENARIOS[list[0]] || { title: 'Mock CRM', steps: [], fixtures: [] };
    var fixtures = (sc.fixtures || []).slice();
    list.slice(1).forEach(function (k) {
      (SCENARIOS[k] && SCENARIOS[k].fixtures || []).forEach(function (f) {
        if (!fixtures.some(function (x) { return x.key === f.key; })) { fixtures.push(f); }
      });
    });
    return { title: sc.title + '  [' + keys + ']', steps: sc.steps, fixtures: fixtures };
  }

  function cleanup() {
    document.querySelectorAll('.custom-select-portal, .modal-overlay, .toast, .rx-scrim, .rx-modal, .rx-success')
      .forEach(function (n) { n.remove(); });
  }

  function route() {
    cleanup();
    var h = location.hash || '#/queue', m;
    app.innerHTML = '';
    if ((m = h.match(/^#\/case\/(\d+)\/split/))) {
      app.appendChild(buildCase(m[1], true));
    } else if ((m = h.match(/^#\/case\/(\d+)/))) {
      app.appendChild(buildCase(m[1], false));
    } else if ((m = h.match(/^#\/customer\/(\d+)/))) {
      var node = document.createElement('div');
      window.MockRestriction.build(node, m[1]);
      app.appendChild(node);
    } else {
      if (!queueNode) { queueNode = buildQueue(); }
      app.appendChild(queueNode);
    }
    window.__hudInit(scenarioFor(scenarioKeys));
    var badge = document.getElementById('scriptBadge');
    if (badge) { badge.textContent = 'scripts: ' + scriptKeys; }
  }

  window.addEventListener('hashchange', route);
  document.addEventListener('DOMContentLoaded', function () {
    route();
    window.__loadDemoScripts('../../', scriptKeys);
  });
})();