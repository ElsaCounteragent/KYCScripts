/* Automated Account Restriction target surface.
 * Reproduces the encapsulation the script's deep DOM search must pierce:
 *  - the critical-alert checkbox lives inside an OPEN SHADOW ROOT
 *  - the review-notes textarea lives inside a SAME-ORIGIN IFRAME
 *  - the Subject options only exist after a Category is chosen (poll loop)
 */
window.MockRestriction = (function () {
  'use strict';

  function log(m, c) { if (window.MockCRM) { MockCRM.log(m, c); } }

  function injectCss() {
    if (document.getElementById('rx-css')) { return; }
    var s = document.createElement('style');
    s.id = 'rx-css';
    s.textContent = [
      '.rx-doc{display:flex;align-items:center;gap:11px;padding:11px 12px;border-radius:9px;background:#070c14;border:1px solid #22304a;margin-bottom:9px}',
      '.rx-doc .grow{flex:1;min-width:0}',
      '.rx-flag{background:linear-gradient(135deg,#ff4fd8,#ff5470);color:#fff;border-radius:6px;padding:2px 9px;font-size:11px;font-weight:700}',
      '.btn.danger{background:#7a1030;border-color:#ff5470;color:#ffd9e2}',
      '.btn.danger:hover{background:#a31640;box-shadow:0 0 14px rgba(255,84,112,.4)}',
      '.rx-scrim{position:fixed;inset:0;background:rgba(4,8,16,.68);z-index:6400}',
      '.rx-modal{position:fixed;z-index:6500;top:50%;left:50%;transform:translate(-50%,-50%);width:min(620px,94vw);max-height:88vh;overflow-y:auto;background:#101a2c;border:1px solid #3b4a63;border-radius:13px;padding:20px;box-shadow:0 24px 70px rgba(0,0,0,.6)}',
      '.rx-modal h2{margin:0 0 4px;font-size:17px;color:#8fd3ff}',
      '.rx-sub{color:#51617d;font-size:12px;margin-bottom:15px}',
      '.rx-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px;margin-bottom:13px}',
      '.rx-grid label{display:flex;flex-direction:column;gap:4px;font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:#7f93b5}',
      '.rx-modal select,.rx-modal textarea{background:#070c14;border:1px solid #3b4a63;color:#e6eefc;border-radius:7px;padding:7px 9px;font:inherit;width:100%}',
      '.rx-modal select:focus,.rx-modal textarea:focus{outline:none;border-color:#1f6feb}',
      '.rx-block{margin-bottom:12px}',
      '.rx-block .label{font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:#7f93b5;margin-bottom:4px}',
      '.rx-editable{min-height:62px;background:#070c14;border:1px dashed #3b4a63;border-radius:7px;padding:9px;white-space:pre-wrap;font:12px/1.5 ui-monospace,Consolas,monospace}',
      '.rx-editable:focus{outline:none;border-color:#1f6feb}',
      '.rx-check{display:flex;align-items:center;gap:9px;padding:8px 10px;background:#070c14;border:1px solid #22304a;border-radius:8px;margin-bottom:10px;font-size:13px;cursor:pointer}',
      '.rx-check input{width:auto}',
      '.rx-modal iframe{width:100%;height:132px;border:1px solid #22304a;border-radius:8px;margin-bottom:11px}',
      '.rx-actions{display:flex;gap:10px;align-items:center;margin-top:6px}',
      '.rx-success{position:fixed;z-index:6700;top:50%;left:50%;transform:translate(-50%,-50%);background:#101a2c;border:1px solid #7ee787;border-radius:12px;padding:22px;min-width:300px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.6)}',
      '.rx-success p{margin:0 0 14px;color:#7ee787;font-weight:600}',
      '.rx-note{font-size:11px;color:#51617d;margin-top:10px}'
    ].join('');
    document.head.appendChild(s);
  }

  function build(root, id) {
    injectCss();
    root.innerHTML =
      '<div class="panel">' +
      '  <div class="panel-title">Customer</div>' +
      '  <div class="kv" data-testid="Customer.Login"><span>Login</span><span class="readonly-field">cust_' + id + '</span></div>' +
      '  <div class="kv" data-testid="user-profile"><span>User ID</span><span class="readonly-field">cust_' + id + '</span></div>' +
      '  <div class="kv"><span>Status</span><span class="readonly-field" id="rxAcctState">Active</span></div>' +
      '</div>' +
      '<div class="panel">' +
      '  <div class="panel-title">Submitted documents</div>' +
      '  <div class="rx-doc"><div class="grow"><div class="note-subject">Passport — data page</div>' +
      '    <div class="note-meta">DOC-9931 · uploaded 09:12</div></div><span class="rx-flag">ALTERED</span></div>' +
      '  <div class="rx-doc"><div class="grow"><div class="note-subject">Utility bill — address</div>' +
      '    <div class="note-meta">DOC-9932 · uploaded 09:13</div></div><span class="badge">clean</span></div>' +
      '  <div class="row" style="margin-top:12px">' +
      '    <button class="btn danger" data-action="openRestrictionModal">RESTRICT ACCOUNT</button>' +
      '    <span class="badge">Alt+V runs the full 12-step workflow</span>' +
      '  </div>' +
      '  <div class="rx-note">The critical-alert checkbox is inside an open Shadow DOM; the review notes are inside a same-origin iframe.</div>' +
      '</div>';

    var modal = null, success = null;

    function openModal() {
      if (modal) { return; }
      modal = document.createElement('div');
      modal.innerHTML =
        '<div class="rx-scrim"></div>' +
        '<div class="rx-modal" role="dialog" aria-label="Restrict account">' +
        '  <h2>Restrict account</h2>' +
        '  <div class="sub rx-sub">Closure workflow · compliance documentation</div>' +
        '  <div class="rx-grid">' +
        '    <label>Closure reason<select id="rxReason"><option value="">— choose —</option>' +
        '      <option value="reason: fraud">Fraud</option><option value="reason: customer">Customer request</option></select></label>' +
        '    <label>Department<select id="rxDept"><option value="">— choose —</option>' +
        '      <option value="dept: compliance">Compliance</option><option value="dept: support">Support</option></select></label>' +
        '    <label>Category<select id="rxCat"><option value="">— choose —</option>' +
        '      <option value="cat: documents">Documentation</option><option value="cat: identity">Identity</option></select></label>' +
        '    <label>Subject<select id="rxSubj"><option value="">— choose —</option></select></label>' +
        '  </div>' +
        '  <div class="rx-block manual-log-params"><div class="label">Title</div>' +
        '    <div class="multiline-input"><textarea rows="2"></textarea></div></div>' +
        '  <div class="rx-block"><div class="label">Description</div>' +
        '    <div class="rx-editable" data-testid="ManualLog.Text" contenteditable="true"></div></div>' +
        '  <label class="rx-check"><input type="checkbox" data-testid="flag-for-review"> Flag for review</label>' +
        '  <iframe src="reviewframe.html" title="Review notes"></iframe>' +
        '  <div id="rxShadowHost"></div>' +
        '  <div class="rx-actions"><button class="btn danger" id="rxClose">Close Account</button>' +
        '    <span class="badge" id="rxState">pending</span></div>' +
        '</div>';
      document.body.appendChild(modal);

      // Critical-alert checkbox inside an OPEN SHADOW ROOT.
      var host = modal.querySelector('#rxShadowHost');
      var sr = host.attachShadow({ mode: 'open' });
      sr.innerHTML =
        '<style>.rx-check{display:flex;align-items:center;gap:9px;padding:8px 10px;background:#070c14;' +
        'border:1px solid #ff5470;border-radius:8px;margin-bottom:10px;font:13px system-ui,sans-serif;color:#ffd9e2;cursor:pointer}' +
        '.tag{margin-left:auto;font-size:10px;color:#ff5470;letter-spacing:.08em}</style>' +
        '<label class="rx-check"><input type="checkbox" data-testid="is-critical-alert"> Critical alert' +
        '<span class="tag">SHADOW DOM</span></label>';

      // Subject options appear only after a category is chosen (forces the poll loop).
      var cat = modal.querySelector('#rxCat'), subj = modal.querySelector('#rxSubj');
      cat.addEventListener('change', function () {
        subj.innerHTML = '<option value="">— choose —</option>';
        if (!cat.value) { return; }
        setTimeout(function () {
          var opts = cat.value === 'cat: documents'
            ? [['subj: altered_doc', 'Suspected fraudulent submission'], ['subj: expired', 'Expired document']]
            : [['subj: mismatch', 'Identity mismatch']];
          opts.forEach(function (o) {
            var el = document.createElement('option');
            el.value = o[0]; el.textContent = o[1];
            subj.appendChild(el);
          });
          log('Subject options rendered after category selection.', 'log');
        }, 600);
      });

      modal.querySelector('#rxClose').addEventListener('click', function () {
        var desc = modal.querySelector('[data-testid="ManualLog.Text"]');
        var title = modal.querySelector('.manual-log-params textarea');
        if (!cat.value || !subj.value || !title.value.trim() || !desc.innerText.trim()) {
          MockCRM.toast('Complete the closure form before closing the account.');
          return;
        }
        modal.querySelector('#rxState').textContent = 'closed';
        modal.remove(); modal = null;
        document.getElementById('rxAcctState').textContent = 'Restricted';
        log('Account closed and restricted.', 'ok');
        success = document.createElement('div');
        success.className = 'rx-success';
        success.setAttribute('role', 'dialog');
        success.innerHTML = '<p>Account restricted successfully</p><button class="btn btn-primary">OK</button>';
        success.querySelector('button').addEventListener('click', function () {
          if (success) { success.remove(); success = null; }
          log('Success popup dismissed.', 'log');
        });
        document.body.appendChild(success);
      });

      log('Restriction modal opened.', 'log');
    }

    root.querySelector('[data-action="openRestrictionModal"]').addEventListener('click', openModal);
    return { open: openModal };
  }

  return { build: build };
})();