/* Mock CRM components shared by the top page and the embedded log iframe.
 * Deliberately reproduces the hostile quirks the userscripts were built to defeat:
 *  - a paste-only editor that reverts programmatic writes (and can drop the first paste)
 *  - an async success modal after procedure submit
 *  - a Save & Close button targeted via data-action / data-testid
 */
window.MockCRM = (function () {
  'use strict';

  function log(m, c) {
    try {
      var sink = window.__hudLog || (window.parent !== window && window.parent.__hudLog);
      if (sink) sink(m, c);
    } catch (e) {}
  }

  function toast(text) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = text;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2500);
  }

  function modal(title, text) {
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    var dlg = document.createElement('div');
    dlg.className = 'modal-dialog';
    dlg.setAttribute('role', 'dialog');
    dlg.innerHTML = '<div class="modal-title"></div><p></p><button class="btn btn-primary">OK</button>';
    dlg.querySelector('.modal-title').textContent = title;
    dlg.querySelector('p').textContent = text;
    dlg.querySelector('button').onclick = function () {
      overlay.remove();
      log('OK modal dismissed (human click).', 'log');
    };
    overlay.appendChild(dlg);
    document.body.appendChild(overlay);
  }

  function buildAutologger(root, opts) {
    opts = opts || {};
    var state = { pastes: 0, dropped: 0, flaky: opts.flaky !== false, saved: false };

    root.innerHTML =
      '<div class="panel">' +
      '  <div class="panel-title">Autologger</div>' +
      '  <div class="row">' +
      '    <label>Procedure ID <input id="inputLogIdField" placeholder="PROCEDURE_..."></label>' +
      '    <button id="submitLogId" class="btn">Submit procedure</button>' +
      '    <label class="chk"><input type="checkbox" id="flakyToggle"> simulate restrictive editor (drops 1st paste)</label>' +
      '  </div>' +
      '  <div id="editorSection" class="hidden">' +
      '    <div class="sub">Log description - paste-only editor (typing and .value/.innerHTML writes are rejected)</div>' +
      '    <div class="rich-text-editor" tabindex="0" data-testid="editorInstance"></div>' +
      '  </div>' +
      '  <div class="row">' +
      '    <button class="btn primary" data-action="save-and-close" data-testid="CaseSaveAndClose">Save &amp; Close</button>' +
      '    <span id="saveState" class="badge">unsaved</span>' +
      '  </div>' +
      '</div>';

    var input = root.querySelector('#inputLogIdField');
    var submit = root.querySelector('#submitLogId');
    var section = root.querySelector('#editorSection');
    var editor = root.querySelector('.rich-text-editor');
    var flaky = root.querySelector('#flakyToggle');
    flaky.checked = state.flaky;
    flaky.onchange = function () { state.flaky = flaky.checked; };

    var approved = '';
    function render(text) { approved = text; editor.textContent = text; }

    // Reject programmatic writes: anything not rendered by the paste handler is reverted.
    new MutationObserver(function () {
      if (editor.textContent !== approved) {
        editor.textContent = approved;
        log('Editor reverted a programmatic write (paste-only editor).', 'warn');
      }
    }).observe(editor, { childList: true, characterData: true, subtree: true });

    editor.addEventListener('paste', function (e) {
      e.preventDefault();
      var text = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
      state.pastes++;
      if (state.flaky && state.dropped === 0 && text) {
        state.dropped++;
        log('Editor DROPPED paste attempt ' + state.pastes + ' (simulated restriction) - watch the verify/retry loop.', 'warn');
        return;
      }
      render(text);
      log('Editor accepted paste attempt ' + state.pastes + ' (' + text.length + ' chars).', 'ok');
    });

    submit.addEventListener('click', function () {
      var v = (input.value || '').trim();
      if (!/^PROCEDURE_/.test(v)) { toast('Unknown procedure ID: ' + v); return; }
      log('Procedure submitted: ' + v, 'ok');
      setTimeout(function () {
        section.classList.remove('hidden');
        modal('Procedure ' + v + ' accepted', 'The log entry editor is now available.');
        log('CRM opened success modal + editor (async, ~600ms).', 'log');
      }, 600);
    });

    root.querySelector('[data-action="save-and-close"]').addEventListener('click', function () {
      if (!approved.trim()) { toast('Nothing to save - editor is empty.'); return; }
      state.saved = true;
      root.querySelector('#saveState').textContent = 'saved';
      log('Case saved & closed.', 'ok');
      toast('Case saved');
      if (opts.onSaved) opts.onSaved();
    });

    return { editor: editor, state: state };
  }

  return { buildAutologger: buildAutologger, modal: modal, toast: toast, log: log };
})();