/* General info & compliance rules — self-contained panel.
 * Real fetches (delayed by the latency service worker) on tab entry and on modal open,
 * plus an embedded session frame with its own instrumented network activity.
 * This is the target surface for Compliance Tag Automation's waitForNetworkIdle. */
angular.module('portalApp').run(['$templateCache', function ($templateCache) {
  'use strict';
  $templateCache.put('tpl-general', '<general-panel></general-panel>');

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () {});
  }

  // Registered after bootstrap so it runs after the app's own hashchange handler.
  setTimeout(function () {
    function hudOverride() {
      var params = new URLSearchParams(location.search);
      if (params.get('scenario') !== 'tagautomation' || !window.__hudInit) { return; }
      window.__hudInit({
        title: 'Compliance Tag Automation  [' + (params.get('scripts') || '') + ']',
        steps: [
          'Start here on the overview, then press Alt+C.',
          'The script routes to General info and waits for network idle — watch the in-flight counter.',
          'It clicks Add rule, waits again for the modal-init API, then sets the application.',
          'It focuses the reason field, picks a portaled mat-option and clicks the save icon.',
          'Raise API latency to make the network-idle wait obvious.'
        ],
        fixtures: []
      });
    }
    window.addEventListener('hashchange', hudOverride);
    hudOverride();
  }, 0);
}]);

angular.module('portalApp').directive('generalPanel', ['$timeout', function ($timeout) {
  'use strict';
  return {
    restrict: 'E',
    scope: {},
    controllerAs: 'g',
    bindToController: {},
    controller: ['$scope', '$element', function ($scope, $element) {
      var g = this;
      g.latencyOptions = [0, 600, 1200, 3000];
      g.latency = 1200;
      g.loading = true;
      g.profile = null;
      g.rules = [];
      g.reasons = [];
      g.modalOpen = false;
      g.reasonOverlay = false;
      g.form = { appId: null, reason: '' };
      g.flash = '';
      g.frameSrc = '';

      function api(name) { return '../api/' + name + '?delay=' + g.latency; }
      function say(msg) { g.flash = msg; $timeout(function () { if (g.flash === msg) { g.flash = ''; } }, 3500); }

      g.load = function () {
        g.loading = true;
        g.frameSrc = 'generalframe.html?scripts=' + encodeURIComponent(new URLSearchParams(location.search).get('scripts') || 'tagautomation') + '&delay=' + g.latency;
        Promise.all([
          fetch(api('profile.json')).then(function (r) { return r.json(); }),
          fetch(api('rules.json')).then(function (r) { return r.json(); })
        ]).then(function (res) {
          $timeout(function () {
            g.profile = res[0];
            g.rules = res[1].rules.slice();
            g.loading = false;
          });
        }).catch(function () {
          $timeout(function () { g.loading = false; say('API fetch failed — is the repo root served on :8080?'); });
        });
      };

      g.openRules = function () {
        g.form = { appId: null, reason: '' };
        g.reasonOverlay = false;
        g.reasons = [];
        g.modalOpen = true;
        // Modal init fires its own background API — the script waits for this to settle.
        fetch(api('rule-options.json'))
          .then(function (r) { return r.json(); })
          .then(function (d) { $timeout(function () { g.reasons = d.reasons; }); })
          .catch(function () { $timeout(function () { g.reasons = ['Periodic review']; }); });
      };
      g.closeRules = function () { g.modalOpen = false; g.reasonOverlay = false; };
      g.pickReason = function (r) { g.form.reason = r; g.reasonOverlay = false; };
      g.saveRule = function () {
        if (!g.form.appId || !g.form.reason) { say('Pick an application and a reason first.'); return; }
        var app = { '1': 'Standard Review', '2': 'Enhanced Review', '3': 'Periodic Review' }[g.form.appId] || 'Review';
        g.rules.unshift({ id: 'CR-' + (203 + g.rules.length), app: app, reason: g.form.reason,
          ts: new Date().toTimeString().slice(0, 5) });
        g.closeRules();
        say('Compliance rule saved — ' + g.form.reason);
      };
      g.removeRule = function (r) {
        var i = g.rules.indexOf(r);
        g.rules.splice(i, 1);
        say('Rule ' + r.id + ' removed.');
      };

      // Live in-flight counter (top window + iframes), written straight to the DOM.
      var timer = setInterval(function () {
        var el = document.getElementById('netCount');
        if (!el) { return; }
        var n = window.__activeRequests || 0;
        document.querySelectorAll('iframe').forEach(function (f) {
          try { n += (f.contentWindow && f.contentWindow.__activeRequests) || 0; } catch (e) {}
        });
        el.textContent = String(n);
        el.parentNode.classList.toggle('busy', n > 0);
      }, 120);
      $scope.$on('$destroy', function () { clearInterval(timer); });

      g.load();
    }],
    template: `
<div class="page-head">
  <div>
    <div class="eyebrow">Profile · general information</div>
    <h1>General info &amp; compliance rules</h1>
    <p class="lede">Every panel here loads over real, delayed network requests — including the embedded session frame. The Tag Automation script patches fetch/XHR across frames and waits for true network idle before touching the DOM.</p>
  </div>
  <div class="hotkey-chips"><span class="hk"><kbd>Alt</kbd>+<kbd>C</kbd> tag automation</span></div>
</div>

<div class="toolbar">
  <label style="display:flex;gap:8px;align-items:center;font-size:12px;color:var(--muted)">API latency
    <select ng-model="g.latency" ng-options="v as (v + ' ms') for v in g.latencyOptions" ng-change="g.load()" style="width:auto"></select>
  </label>
  <button class="btn sm" ng-click="g.load()">Reload data</button>
  <span class="net-chip" id="netChip">in-flight <b id="netCount">0</b></span>
  <span class="pill warn" ng-if="g.loading">loading…</span>
  <span class="pill ok" ng-if="!g.loading">settled</span>
</div>

<div class="grid-2">
  <div class="side-col">
    <div class="card">
      <div class="card-title">Profile fields</div>
      <div class="empty" ng-if="g.loading">Fetching profile over the delayed API…</div>
      <div class="profile-grid" ng-if="!g.loading && g.profile">
        <div class="pg-item"><b>Full name</b>{{g.profile.fullName}}</div>
        <div class="pg-item"><b>Date of birth</b>{{g.profile.dob}}</div>
        <div class="pg-item"><b>Country</b>{{g.profile.country}}</div>
        <div class="pg-item"><b>Customer since</b>{{g.profile.customerSince}}</div>
        <div class="pg-item"><b>Address</b>{{g.profile.address}}</div>
        <div class="pg-item"><b>Email</b>{{g.profile.email}}</div>
      </div>
    </div>
    <div class="card">
      <div class="card-title">Session frame</div>
      <iframe ng-src="{{g.frameSrc}}" style="width:100%;height:170px;border:1px solid var(--line);border-radius:9px"></iframe>
    </div>
  </div>
  <div class="card">
    <div class="card-title">Compliance rules
      <button id="actions-ComplianceRules" class="btn primary sm" ng-click="g.openRules()">Add rule</button></div>
    <div class="rule-row" ng-repeat="r in g.rules">
      <div class="grow"><div class="note-subject">{{r.reason}}</div><div class="note-meta">{{r.id}} · {{r.app}} · {{r.ts}}</div></div>
      <button class="icon-btn" title="Remove rule" ng-click="g.removeRule(r)"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>
    </div>
    <div class="empty" ng-if="!g.loading && !g.rules.length">No compliance rules applied.</div>
    <div class="empty" ng-if="g.loading">Fetching rules…</div>
    <div class="model-strip" ng-if="g.flash" style="margin-top:12px">{{g.flash}}</div>
  </div>
</div>

<div ng-if="g.modalOpen">
  <div class="modal-scrim" ng-click="g.closeRules()"></div>
  <compliance-rules-modal class="modal" role="dialog" aria-label="Compliance rules">
    <h2>Compliance rules</h2>
    <div class="sub">Apply a new rule to this profile</div>
    <div class="field"><label>Application</label>
      <select class="add-rule-application-id" ng-model="g.form.appId">
        <option value="">— choose —</option><option value="1">Standard Review</option>
        <option value="2">Enhanced Review</option><option value="3">Periodic Review</option>
      </select></div>
    <div class="field reason-wrap"><label>Reason</label>
      <input class="mat-input-element" ng-model="g.form.reason" ng-focus="g.reasonOverlay = true" placeholder="Focus to pick a reason…">
      <div class="cdk-overlay" ng-if="g.reasonOverlay">
        <mat-option ng-repeat="r in g.reasons" ng-click="g.pickReason(r)">{{r}}</mat-option>
        <mat-option ng-if="!g.reasons.length">loading options…</mat-option>
      </div>
    </div>
    <div class="actions" style="align-items:center">
      <i class="icon-save" title="Save rule" ng-click="g.saveRule()"><svg viewBox="0 0 24 24"><path d="M5 3h11l3 3v15H5Z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg></i>
      <button class="btn ghost" ng-click="g.closeRules()">Close</button>
    </div>
  </compliance-rules-modal>
</div>

<style>
  .net-chip{display:inline-flex;align-items:center;gap:7px;background:var(--bg2);border:1px solid var(--line);border-radius:20px;padding:5px 13px;font-size:12px;color:var(--dim)}
  .net-chip b{font-family:ui-monospace,Consolas,monospace;color:var(--green)}
  .net-chip.busy{border-color:var(--line2);color:var(--cyan)}
  .net-chip.busy b{color:var(--amber)}
</style>`
  };
}]);