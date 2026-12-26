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
      'Stay on the queue. Within about a second the script opens the first "Open profile" link for you.',
      'A result panel (bottom left) shows which case was opened, with a 7 s countdown; "Keep open" keeps it to inspect, "Dismiss" clears it. The HUD logs the auto-open.',
      'Press the browser Back button. The script skips the link it already used (marked in the page) and opens the next fresh one.',
      'The launcher keeps a plain "last run" record (case + timestamp). New cases arrive every few seconds and are picked up automatically.'
    ], fixtures: [] },
    macro01: { title: 'Verified Paste Loop & Save Slam', steps: [
      'Click the page once, then press Alt+V to start.',
      'Type a document reference number into the small dialog that appears (for example 555123) and press OK.',
      'Watch the procedure get submitted and a confirmation window appear, then the notes editor opens.',
      'The first paste is deliberately lost. The script checks the editor, sees it is empty, and pastes again.',
      'The confirmation window is closed and the case is saved, returning you to the queue.',
      'The finished note is copied to your clipboard. Read it in the clipboard panel below.'
    ], fixtures: [] },
    crossframe: { title: 'Cross-Frame Signal Relay', steps: [
      'Keep this main page focused. Press Alt+Q for procedure B, or Alt+A for account cleared.',
      'If you pressed Alt+Q, type a short note into the dialog and press OK.',
      'The key press happens here, but the notes panel lives in the embedded frame below.',
      'The signal is sent into that frame, which fills the note, checks it, closes the confirmation and saves.',
      'The main page shows a saved message and returns to the queue.'
    ], fixtures: [] },
    queue: { title: 'Queue Transfer', steps: [
      'Press Alt+Y for enhanced review, Alt+H for an inactive account, or Alt+U to type your own.',
      'The note is pasted into the editor and checked; if a paste is lost it is retried.',
      'The status list is rendered elsewhere in the page; the script finds the right option and selects it.',
      'The log description is filled in and the queue list is opened, then left open for you.',
      'Your turn: pick a queue from the open list, then click Save & Close.'
    ], fixtures: [] },
    note: { title: 'Compliance Note', steps: [
      'Press Alt+R to open the note builder.',
      'Click a sample button below to copy it, then paste it into the note builder text box.',
      'Click "Synthesize & Copy" and type a document reference number into the dialog.',
      'The customer ID is read straight from this page, so it is always current.',
      'The finished note is copied to your clipboard. Read it in the clipboard panel below.'
    ],
      fixtures: [{ key: 'rawNote', label: 'Raw compliance note' }] },
    sanctionsui: { title: 'Sanctions Extraction UI', steps: [
      'Press Alt+G to open the extraction panel in the bottom-right corner.',
      'Click a sample below to copy it, then paste it into the "Raw Input String" box.',
      'Watch the region and indication get pulled out of the text as you paste.',
      'Try the false-positive sample: a far-away mention is correctly ignored.',
      'Click "Compile & Copy". The finished template is copied to your clipboard.'
    ],
      fixtures: [
        { key: 'sanctionsLow', label: 'Low-risk hit' },
        { key: 'sanctionsHigh', label: 'High-risk POR hit' },
        { key: 'falsePositive', label: 'False-positive test' }] },
    restriction: { title: 'Automated Account Restriction', steps: [
      'Press Alt+V, then type a document type and number into the dialog (for example "Passport 12345678").',
      'The script opens the closure form and fills in the reason, department, category and subject.',
      'The subject choices only appear after a category is picked; the script waits for them.',
      'The review note is filled in inside the embedded frame, and the critical-alert box is ticked.',
      'Close Account is clicked, the success message is dismissed, and the reference number is copied.',
      'The copied reference number is shown in the clipboard panel below.'
    ] , fixtures: [] }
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
      // Case router: the userscript tags the link it clicked with
      // data-automation-clicked. If this case was reached through such a link, the
      // navigation was automatic — surface it with the shared completion notice.
      if (scenarioKeys === 'router' && queueNode) {
        var auto = queueNode.querySelector('a.open-link[data-automation-clicked][href="#/case/' + m[1] + '"]');
        if (auto && window.__demoCompleted) {
          window.__demoCompleted('Case router opened case ' + m[1] + ' from the queue', {
            title: 'Case router — case opened automatically',
            logMsg: 'Case router auto-opened case ' + m[1] + '.'
          });
        }
      }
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