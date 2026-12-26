/* Legacy Portal — real AngularJS 1.8 app. Manual hash routing (no ngRoute dependency).
 * Dependent dropdowns populate only inside ng-change handlers, so a genuine digest cycle
 * (or the userscripts' scope bridge) is required to advance the cascade.
 */
(function () {
  'use strict';
  var app = angular.module('portalApp', []);

  app.config(['$locationProvider', function ($locationProvider) {
    // The manual hash router below owns all routing. An empty hashPrefix keeps
    // Angular from rewriting '#/x' into '#!/x' when the userscripts assign
    // location.hash directly (its $location watch would otherwise mangle the
    // route into '#!#%2Fx' and bounce every scenario back to overview).
    $locationProvider.hashPrefix('');
  }]);

  app.controller('PortalCtrl', ['$scope', '$timeout', function ($scope, $timeout) {
    var ctrl = this;
    var params = window.__portalParams || new URLSearchParams(location.search);
    ctrl.scriptKeys = params.get('scripts') || 'scopebridge,sanctionsfill';
    ctrl.formVariant = params.get('form') === 'sanctions' ? 'sanctions' : 'standard';
    ctrl.latencyOptions = [0, 400, 1200];
    ctrl.bench = { latency: 0, scenario: params.get('scenario') || 'typo', inspector: true, reloadSave: false };
    ctrl.toasts = [];
    ctrl.route = { id: '900123', tab: 'overview' };

    /* ---------- static option tables (exact texts the userscripts target) ---------- */
    var PH = { id: null, name: '— choose —' };
    ctrl.depts = [{ id: 1, name: 'Internal Dept' }, { id: 2, name: 'External Vendor' }, { id: 3, name: 'Customer Support' }];
    var TEAMS = { 1: [{ id: 11, name: 'Compliance' }, { id: 12, name: 'Fraud Ops' }, { id: 13, name: 'Payments' }],
                  2: [{ id: 21, name: 'Vendor Review' }, { id: 22, name: 'Escalations' }],
                  3: [{ id: 31, name: 'Frontline' }] };
    var TYPES = [{ id: 41, name: 'Internal Notes' }, { id: 42, name: 'Customer Communication' }];
    var CATEGORIES = [{ id: 51, name: 'Documents' }, { id: 52, name: 'Sanctions' }, { id: 53, name: 'Identity' }];
    var DISPOSITIONS = {
      51: [{ id: 61, name: 'Approved' }, { id: 62, name: 'Rejected' }, { id: 63, name: 'Further action required' }],
      52: [{ id: 71, name: 'Sanctions Low Risk - document/s requested' }, { id: 72, name: 'Sanctions High Risk - restrict' }, { id: 73, name: 'Sanctions cleared' }],
      53: [{ id: 81, name: 'Verified' }, { id: 82, name: 'Mismatch' }]
    };
    ctrl.qStatuses = [PH, { id: 3, name: 'Approved' }, { id: 9, name: 'NotRelevant' }, { id: 4, name: 'Rejected' }];
    ctrl.subReasons = [PH, { id: 112, name: 'Invalid answer' }, { id: 113, name: 'Duplicate entry' }, { id: 114, name: 'Customer unreachable' }];
    ctrl.reviewStatuses = [PH, { id: 3, name: 'Approved' }, { id: 4, name: 'Rejected' }, { id: 5, name: 'Further action required' }];
    ctrl.langs = [{ id: '98', name: 'German (DE)' }, { id: '77', name: 'Romanian (RO)' }, { id: '45', name: 'French (FR)' }];
    var ANSWERS = {
      typo: 'Customer stated it was a mistake during registration (typo in the ID number).',
      newid: 'Customer provided a new ID with a different number after renewal.',
      nomistake: "Customer can't remember submitting this answer and disputes the record."
    };
    ctrl.answerText = function () { return ANSWERS[ctrl.bench.scenario] || ANSWERS.typo; };

    /* ---------- seed data ---------- */
    function seed() {
      ctrl.profile = { id: ctrl.route.id, name: 'Test Personsson', login: 'cust_' + ctrl.route.id,
        tier: 'Tier-1', status: 'Approved', country: 'Romania', since: '2024-03-11',
        flags: ['SANCTIONS FLAG', 'PENDING MANUAL REVIEW'] };
      ctrl.notes = [
        { id: 'N-1042', subject: 'Third-Party Vendor Verified', disposition: 'Approved', ts: '09:41',
          body: '900123\n\nReview context: < STANDARD ACCOUNT REVIEW >\nReview outcome: Approved.' },
        { id: 'N-1041', subject: 'Sanctions indication - document/s requested', disposition: 'Further action', ts: '08:12',
          body: 'Dear Compliance Team,\n\nIndication – ID Place of birth\nSuspected Region – REGION C' }
      ];
      ctrl.documents = [
        { id: 'DOC-881', name: 'Passport — data page', lang: 'DE', translations: [
          { id: 'T-1', source: 'Native Speaker', lang: 'German (DE)', text: 'Reviewed and confirmed by a native speaker' }] },
        { id: 'DOC-882', name: 'Utility bill — address', lang: 'RO', translations: [] }
      ];
      ctrl.requirements = [
        { id: 'R-01', name: 'Reason for ID number mismatch', kind: 'questionnaire', priority: 'High', priorityRank: 1, status: 'Open', reviews: [] },
        { id: 'R-02', name: 'Address Verification (POR)', kind: 'standard', priority: 'Medium', priorityRank: 2, status: 'Open', reviews: [] },
        { id: 'R-03', name: 'Biometric Verification (Selfie)', kind: 'standard', priority: 'Medium', priorityRank: 2, status: 'Approved', reviews: [{ status: 'Approved', ts: '08:20' }] },
        { id: 'R-04', name: 'Government Issued Photo ID', kind: 'standard', priority: 'High', priorityRank: 1, status: 'Open', reviews: [] },
        { id: 'R-05', name: 'Proof of Name Change', kind: 'standard', priority: 'Low', priorityRank: 3, status: 'Open', reviews: [] },
        { id: 'R-06', name: 'Reason for name mismatch', kind: 'questionnaire', priority: 'Medium', priorityRank: 2, status: 'Open', reviews: [] }
      ];
      ctrl.activity = [
        { t: '09:41', msg: 'Note N-1042 saved — documents approved' },
        { t: '09:12', msg: 'Sanctions re-screen completed (LOW confidence)' },
        { t: '08:20', msg: 'Biometric verification approved' },
        { t: '08:02', msg: 'Case routed from General KYC queue' },
        { t: '07:55', msg: 'Compliance rule CR-201 applied' }
      ];
      ctrl.reviewItems = [
        { ctx: 'Standard Compliance Review', tab: 'requirements' },
        { ctx: 'Enhanced Due Diligence (EDD)', tab: 'notes' },
        { ctx: 'Regional License Verification', tab: 'general' }
      ];
      ctrl.workflowLinks = [{ id: 'W-1', label: 'Open case for review' }];
      ctrl.workflowObj = { openAction: true };
      // Element Auto-Clicker scenario: the case stays closed until the action span
      // un-hides and the real userscript clicks it. State lives for the whole page
      // load, so Back/revisit does not reopen or re-click; reload reseeds it.
      ctrl.caseReview = { opened: false, openedBy: null, openedAt: null,
        caseId: 'CR-' + ctrl.route.id + '-017' };
      ctrl.signalNotes = [
        { t: '09:58', text: 'Screening refresh: SANCTIONS FLAG persists; route to ENHANCED DUE DILIGENCE.' },
        { t: '10:04', text: 'Document upload UNVERIFIED — DATA MISMATCH on expiry date.' }
      ];
    }

    /* ---------- note form cascade ---------- */
    function withPh(arr) { return [PH].concat(arr || []); }
    function later(fn) { var d = Number(ctrl.bench.latency) || 0; if (d) { $timeout(fn, d); } else { fn(); } }
    function resetNote() {
      ctrl.note = { dept: 1, team: null, type: null, category: null, disposition: null, subjectText: '', description: '', notified: false };
      ctrl.teams = withPh(TEAMS[1]); ctrl.types = []; ctrl.categories = []; ctrl.dispositions = [];
    }
    // Idempotent cascade: ng-change also fires when a script (or the scope bridge)
    // re-assigns the same model value. Only reset downstream state on a *real*
    // change so an already-selected downstream option is not wiped mid-run.
    var lastDept = 1, lastTeam = null, lastCategory = null;
    ctrl.onDeptChange = function () {
      if (ctrl.note.dept === lastDept && ctrl.teams.length) { return; }
      lastDept = ctrl.note.dept; lastTeam = null; lastCategory = null;
      ctrl.note.team = null; ctrl.note.type = null; ctrl.note.category = null; ctrl.note.disposition = null;
      ctrl.teams = []; ctrl.types = []; ctrl.categories = []; ctrl.dispositions = [];
      later(function () { ctrl.teams = withPh(TEAMS[ctrl.note.dept]); });
    };
    ctrl.onTeamChange = function () {
      if (ctrl.note.team === lastTeam && ctrl.types.length) { return; }
      lastTeam = ctrl.note.team; lastCategory = null;
      ctrl.note.type = null; ctrl.note.category = null; ctrl.note.disposition = null;
      ctrl.types = []; ctrl.categories = []; ctrl.dispositions = [];
      later(function () { ctrl.types = withPh(TYPES); ctrl.categories = withPh(CATEGORIES); });
    };
    ctrl.onCategoryChange = function () {
      if (ctrl.note.category === lastCategory && ctrl.dispositions.length) { return; }
      lastCategory = ctrl.note.category;
      ctrl.note.disposition = null; ctrl.dispositions = [];
      later(function () { ctrl.dispositions = withPh(DISPOSITIONS[ctrl.note.category]); });
    };
    ctrl.nameOf = function (arr, id) {
      if (id === null || id === undefined) { return '—'; }
      var m = (arr || []).filter(function (x) { return x.id === id; })[0];
      return m ? m.name : '—';
    };
    ctrl.clearNote = function () { resetNote(); toast('Note form cleared'); };
    ctrl.saveNote = function () {
      if (!ctrl.note.description) { return; }
      ctrl.notes.unshift({ id: 'N-' + (1043 + ctrl.notes.length), subject: ctrl.note.subjectText || '(no subject)',
        disposition: ctrl.nameOf(ctrl.dispositions, ctrl.note.disposition), ts: now(), body: ctrl.note.description });
      logActivity('Note saved — ' + (ctrl.note.subjectText || 'untitled'));
      toast('Note saved to profile');
      resetNote();
    };
    ctrl.deleteNote = function (n) {
      var i = ctrl.notes.indexOf(n);
      ctrl.notes.splice(i, 1);
      toast('Note ' + n.id + ' deleted', 'warn', function () { ctrl.notes.splice(i, 0, n); });
    };

    /* ---------- translation ---------- */
    ctrl.translationModal = { open: false };
    ctrl.activeDoc = null;
    ctrl.review = { status: null, text: null };
    ctrl.selectedLanguageId = null;
    ctrl.selectDoc = function (d) { ctrl.activeDoc = d; };
    ctrl.openTranslation = function () {
      if (!ctrl.activeDoc) { ctrl.activeDoc = ctrl.documents[0]; }
      ctrl.review = { status: null, text: null }; ctrl.selectedLanguageId = null;
      ctrl.translationModal.open = true;
    };
    ctrl.closeTranslation = function () { ctrl.translationModal.open = false; };
    ctrl.submitTranslation = function () {
      var src = { '1': 'Machine Translation', '2': 'Certified Translator', '3': 'Native Speaker' }[ctrl.review.status] || 'Review';
      var lang = (ctrl.langs.filter(function (l) { return l.id === ctrl.selectedLanguageId; })[0] || {}).name || ctrl.selectedLanguageId;
      ctrl.activeDoc.translations.push({ id: 'T-' + Date.now(), source: src, lang: lang, text: ctrl.review.text });
      ctrl.translationModal.open = false;
      logActivity('Translation added to ' + ctrl.activeDoc.id + ' (' + lang + ')');
      toast('Translation submitted — ' + src);
    };
    ctrl.deleteTranslation = function (d, t) {
      var i = d.translations.indexOf(t);
      d.translations.splice(i, 1);
      toast('Translation removed', 'warn', function () { d.translations.splice(i, 0, t); });
    };

    /* ---------- requirements / questionnaire ---------- */
    ctrl.reqSearch = ''; ctrl.reqFilter = 'All'; ctrl.sortField = 'priorityRank';
    ctrl.selectedReq = null; ctrl.qEdit = false;
    ctrl.reviewModal = { open: false }; ctrl.newReviewStatus = null;
    ctrl.statusFilter = function (r) { return ctrl.reqFilter === 'All' || r.status === ctrl.reqFilter; };
    ctrl.selectReq = function (r) { ctrl.selectedReq = r; ctrl.qEdit = false; };
    function qScope() {
      var el = document.querySelector('.questionnaire-row');
      return el ? angular.element(el).scope() : $scope;
    }
    ctrl.openQuestionnaire = function () {
      var sc = qScope(); sc.newQStatus = null; sc.subReason = null;
      ctrl.qEdit = true;
    };
    ctrl.cancelQuestionnaire = function () { ctrl.qEdit = false; };
    ctrl.saveQuestionnaire = function () {
      var sc = qScope();
      var status = sc.newQStatus, sub = sc.subReason;
      if (status === null || status === undefined) { return; }
      var name = status === 3 ? 'Approved' : status === 9 ? 'NotRelevant' : 'Rejected';
      ctrl.selectedReq.status = name;
      ctrl.selectedReq.reviews.push({ status: name + (status === 9 ? ' — ' + ctrl.nameOf(ctrl.subReasons, sub) : ''), ts: now() });
      sc.newQStatus = null; sc.subReason = null;
      ctrl.qEdit = false;
      logActivity('Questionnaire ' + ctrl.selectedReq.id + ' -> ' + name);
      toast('Questionnaire status saved: ' + name);
    };
    ctrl.openReviewModal = function () {
      if (!ctrl.selectedReq) { toast('Select a requirement first', 'warn'); return; }
      ctrl.newReviewStatus = null; ctrl.reviewModal.open = true;
    };
    ctrl.closeReviewModal = function () { ctrl.reviewModal.open = false; };
    ctrl.submitReview = function () {
      if (ctrl.newReviewStatus === null || ctrl.newReviewStatus === undefined) { return; }
      var name = ctrl.nameOf(ctrl.reviewStatuses, ctrl.newReviewStatus);
      ctrl.selectedReq.status = name;
      ctrl.selectedReq.reviews.push({ status: name, ts: now() });
      ctrl.reviewModal.open = false; ctrl.newReviewStatus = null;
      logActivity('Review added to ' + ctrl.selectedReq.id + ' -> ' + name);
      toast('Review recorded: ' + name);
    };

    /* ---------- overview: tier + review items ---------- */
    // NOTE: the tier-modal helpers below are LIVE code, not dead leftovers: tpl-overview
    // renders the edit-compliance-level window and the Compliance level updater scenario
    // depends on it. (The earlier STATUS.md "dead code" list was wrong about these.)
    ctrl.tierModal = { open: false }; ctrl.tierDraft = null;
    ctrl.openTier = function () { ctrl.tierDraft = ctrl.profile.tier; ctrl.tierModal.open = true; };
    ctrl.closeTier = function () { ctrl.tierModal.open = false; };
    ctrl.saveTier = function () {
      var prevTier = ctrl.profile.tier;
      ctrl.profile.tier = ctrl.tierDraft; ctrl.tierModal.open = false;
      // Concrete outcome for the harness close panel (demo/hud.js). Registered as
      // a function so it is read at close time — after the script has verified the
      // header text and the binding has rendered the new tier.
      window.__demoCloseResult = function () {
        var header = document.getElementById('header-compliance-level');
        var headerText = header ? header.textContent.trim() : '';
        var verified = headerText.indexOf(ctrl.profile.tier) !== -1;
        return prevTier + ' -> ' + ctrl.profile.tier + (verified ? ' · header verified' : ' · header not yet updated');
      };
      logActivity('Compliance tier updated -> ' + ctrl.profile.tier);
      toast('Compliance tier updated: ' + ctrl.profile.tier);
      if (ctrl.bench.reloadSave) {
        // Simulate the production post-save reload: the real CRM navigates away
        // before the script's post-save cleanup runs, so the pending-close key
        // survives and the script's recovery branch closes the reloaded page.
        // The script's continuation (key removal + window.close) is a microtask
        // and always beats a same-tick reload — so let it finish, then re-arm
        // the key and reload. The userscript itself is untouched.
        setTimeout(function () {
          try { sessionStorage.setItem('compliance_update_pending_close', String(Date.now())); } catch (e) {}
          location.reload();
        }, 100);
      }
    };
    // The Element Auto-Clicker userscript dispatches targetBtn.click(), so the
    // event arrives untrusted with detail 0. A human click is trusted (detail 1).
    ctrl.openCaseForReview = function ($event) {
      var auto = !$event || !$event.isTrusted || $event.detail === 0;
      if (ctrl.caseReview.opened) {
        toast('Case ' + ctrl.caseReview.caseId + ' is already open for review');
        return;
      }
      ctrl.caseReview.opened = true;
      ctrl.caseReview.openedBy = auto ? 'auto' : 'manual';
      ctrl.caseReview.openedAt = now();
      logActivity('Case ' + ctrl.caseReview.caseId + ' opened ' + (auto ? 'automatically' : 'manually') + ' for review');
      if (auto) {
        // The HUD mirrors __hudLog into its event log, which is the lasting trace.
        if (window.__hudLog) {
          window.__hudLog('Case ' + ctrl.caseReview.caseId + ' opened automatically by the auto-clicker — no manual input.', 'ok');
        }
        if (window.__hudEmit) { window.__hudEmit({ kind: 'auto', key: 'case-open' }); }
        toast('Case opened automatically — review panel is now visible');
      } else {
        toast('Case opened for review');
      }
    };
    ctrl.openReview = function (item, $event) {
      // Auto-Open Reviews clicks a review-item link (which carries item.ctx) with a
      // synthetic, untrusted event. Surface that automatic open with the shared
      // completion notice. Manual review clicks are trusted; the menu shortcuts
      // pass only {tab} (no ctx), so neither triggers a notice.
      var auto = item.ctx && (!$event || !$event.isTrusted || $event.detail === 0);
      if (auto && window.__demoCompleted) {
        window.__demoCompleted('Auto-opened review "' + item.ctx + '" → ' + item.tab + ' tab', {
          title: 'Auto-Open Reviews — review opened automatically',
          logMsg: 'Auto-Open Reviews opened "' + item.ctx + '".'
        });
      }
      location.hash = '#/compliance/profile/' + ctrl.profile.id + '/' + item.tab;
    };
    ctrl.paymentMethods = function () { toast('Payment methods panel opened'); };

    /* ---------- risk signals ---------- */
    // The highlighter demonstrates flagging risk keywords already on the page (the
    // briefing + the seeded analyst notes). There are no note-injection controls:
    // this demo is about highlighting existing text, not about injecting new text.
    ctrl.copyText = function (text) {
      try {
        navigator.clipboard.writeText(text).then(
          function () { toast('Copied — press Alt+T and paste'); },
          function () { toast('Clipboard blocked — click the page and retry', 'warn'); });
      } catch (e) { toast('Clipboard unavailable', 'warn'); }
    };

    /* ---------- shared helpers ---------- */
    function now() { return new Date().toTimeString().slice(0, 5); }
    function logActivity(msg) { ctrl.activity.unshift({ t: now(), msg: msg }); }
    function toast(msg, kind, undo) {
      var t = { msg: msg, kind: kind || 'ok', undo: undo };
      ctrl.toasts.push(t);
      $timeout(function () { var i = ctrl.toasts.indexOf(t); if (i > -1) { ctrl.toasts.splice(i, 1); } }, 4500);
    }
    ctrl.undoToast = function (t) { if (t.undo) { t.undo(); } var i = ctrl.toasts.indexOf(t); if (i > -1) { ctrl.toasts.splice(i, 1); } };
    ctrl.seed = function (key) {
      var text = (window.FIXTURES || {})[key];
      if (!text) { return; }
      try {
        navigator.clipboard.writeText(text).then(
          function () { toast('Fixture copied: ' + key); },
          function () { toast('Clipboard blocked — click the page and retry', 'warn'); });
      } catch (e) { toast('Clipboard unavailable', 'warn'); }
    };
    ctrl.resetState = function () {
      // The auto-open demo is armed once per page load; a profile-state reset must
      // not close a case the userscript already opened (its observer is gone).
      var caseReview = ctrl.caseReview, workflowObj = ctrl.workflowObj;
      seed(); resetNote();
      ctrl.caseReview = caseReview; ctrl.workflowObj = workflowObj;
      ctrl.selectedReq = null; ctrl.qEdit = false;
      ctrl.translationModal.open = false; ctrl.reviewModal.open = false; ctrl.tierModal.open = false;
      ctrl.activeDoc = ctrl.documents[0];
      toast('Profile state reseeded');
    };

    /* ---------- digest counter (direct DOM write: no binding loop) ---------- */
    var digests = 0;
    $scope.$watch(function () {
      digests++;
      var el = document.getElementById('digestCount');
      if (el) { el.textContent = String(digests); }
    });

    /* ---------- manual hash router ---------- */
    function normalizeHash() {
      // Angular's default hashPrefix ('!') rewrites '#/x' to '#!/x' and can
      // percent-encode the path on its own location sync. Strip prefixes and
      // decode so the manual router always sees a canonical '#/...' string.
      var h = location.hash || '';
      try { h = decodeURIComponent(h); } catch (e) { /* leave as-is */ }
      h = h.replace(/^#!+/, '#').replace(/^#+/, '#');
      return h;
    }
    function parseHash() {
      var h = normalizeHash(), m;
      m = h.match(/^#\/compliance\/profile\/(\d+)\/(notes|translation|requirements|signals)/);
      if (m) { return { id: m[1], tab: m[2] }; }
      m = h.match(/^#\/profile\/(\d+)\/(overview|GeneralInfo)/);
      if (m) { return { id: m[1], tab: m[2] === 'GeneralInfo' ? 'general' : 'overview' }; }
      return null;
    }
    var TAB_SCENARIO = { notes: 'notes', translation: 'translation', requirements: 'requirements', overview: 'overview', general: 'general', signals: 'signals' };
    var SCENARIOS = {
      notes: { title: 'Note composer', steps: [
        'Scope Bridge uses the Standard form; Sanctions Autofill uses the Sanctions form — switch in the Demo bench.',
        'Alt+W: paste the bridge sample into the first prompt, then a reference ID (e.g. 555123). Alt+S skips the first prompt.',
        'Alt+E: seed a sanctions fixture, then press Alt+E and allow clipboard read.',
        'Dependent options only render after a real digest — raise Cascade latency to watch the scripts poll.',
        'Scope inspector + digest counter update live; templates land in the clipboard mirror.'],
        fixtures: [{ key: 'bridgeInput', label: 'Bridge input sample' }, { key: 'sanctionsLow', label: 'Sanctions Low' },
                   { key: 'sanctionsHigh', label: 'Sanctions High' }, { key: 'falsePositive', label: 'False positive' }] },
      translation: { title: 'Automated Translation', steps: [
        'Press Alt+U (German, id 98) or Alt+J (Romanian, id 77).',
        'The modal opens; Native Speaker + language are selected and the text inserted.',
        'Submit enables only after Angular registers the model — then the script clicks it.',
        'The translation appears in the document record below.'], fixtures: [] },
      requirements: { title: 'Context multi tool', steps: [
        'Click a requirement row to select it.',
        'Press Ctrl+Q (Ctrl, not Cmd, on macOS).',
        'Questionnaire rows: switch the answer scenario in the Demo bench — typo -> Approved, new ID -> no action, can\'t remember -> NotRelevant + Invalid answer.',
        'Standard rows: Add review -> Approved -> OK, fully automated.',
        'Status pills and review history update live.'], fixtures: [] },
      overview: { title: 'Profile overview', steps: [
        'Manual flows here are fully working: edit the compliance tier and open review items.',
        'Auto-Open Reviews and the Compliance level updater automate this page.'], fixtures: [] },
      general: { title: 'General info', steps: [
        'Edit and save profile fields; add or remove compliance rules (with undo).',
        'The rules modal is the Compliance Tag Automation target: Add rule, pick a reason, save.'], fixtures: [] },
      signals: { title: 'Risk signals', steps: [
        'The highlighter scans text nodes with a TreeWalker and marks risk flags already on the page.',
        'Whole-word matches only — the debounced MutationObserver uses \\b boundaries, so no substring false hits.',
        'Copy an international name below, press Alt+T, and paste to transliterate it to ASCII.'], fixtures: [] },
      autoopen: { title: 'Auto-Open Reviews', steps: [
        'On load, the first matching review item is opened automatically (you are routed to its tab).',
        'A result panel (bottom left) shows which review opened, with a 7 s countdown; "Keep open" keeps it to inspect, "Dismiss" clears it. A sessionStorage key records the opened customer ID.',
        'Use the browser Back button to return to the overview: the item is NOT opened again (dedupe).',
        'The launcher keeps a plain "last run" record (review + timestamp). Reload — the key persists for the session, so still no duplicate click.'], fixtures: [] },
      levelupdater: { title: 'Compliance level updater', steps: [
        'This window was opened via window.open so window.close() is permitted.',
        'Status is Approved and tier is not Tier-3, so the script edits the tier to Tier-3, saves, and verifies the header text.',
        'The script then calls window.close(): the HUD logs it and a result panel (bottom left) shows Tier-1 -> Tier-3 · header verified with a 7 s countdown. "Keep open" cancels the countdown so you can inspect; "Close now" closes immediately.',
        'After the window closes, the launcher keeps a plain "last run" record (result + timestamp). Recovery path: reopen, tick "Simulate post-save reload" on the overview, and run again.'], fixtures: [] },
      elementclicker: { title: 'Element Auto-Clicker', steps: [
        'Closed on load: the control reads “waiting for the case action…” and the real action (“Open case for review”) carries the ng-hide class.',
        'About 2.5 s after load the action un-hides, the MutationObserver sees the sibling ng-if leave the DOM, and the userscript clicks the control once — no manual input.',
        'The control turns green and keeps a static “opened automatically” badge. The case review panel appears below with a synthetic customer header and review note.',
        'Exactly once per page load: the observer disconnects after the click, so Back/forward and revisiting this route do not click again. Reload to re-arm the demo.'], fixtures: [] },
      highlighter: { title: 'Risk flag highlighter', noClick: true, steps: [
        'The briefing and seeded analyst notes are scanned ~1.5 s after load and flagged — no input needed.',
        'The TreeWalker + debounced MutationObserver match whole words only (no substring false hits).',
        'Different flags use different colors (amber / green / red).'], fixtures: [] },
      transliterator: { title: 'ASCII Transliterator', steps: [
        'Copy one international name from the samples card (select it, then Ctrl+C).',
        'Press Alt+T. A browser prompt dialog opens on top of the page.',
        'Paste the name you copied into that prompt and press OK.',
        'The script returns the ASCII version to your clipboard; read it in the clipboard mirror below.'], fixtures: [] }
    };
    function applyRoute() {
      var r = parseHash();
      if (!r) { location.hash = '#/profile/' + ctrl.route.id + '/overview'; return; }
      ctrl.route = r;
      ctrl.profile.id = r.id; ctrl.profile.login = 'cust_' + r.id;
      ctrl.selectedReq = null; ctrl.qEdit = false;
      if (r.tab === 'requirements' && !ctrl.caseReview.opened) {
        // Arm the ~2.5 s un-hide once per page load. After the case is opened the
        // observer is gone, so re-entering the route must not look like a re-arm.
        ctrl.caseReview.caseId = 'CR-' + r.id + '-017';
        ctrl.workflowObj.openAction = true;
        $timeout(function () { ctrl.workflowObj.openAction = false; }, 2500);
      }
      var key = params.get('scenario') || TAB_SCENARIO[r.tab] || 'overview';
      var sc = SCENARIOS[key] || SCENARIOS[TAB_SCENARIO[r.tab]] || SCENARIOS.overview;
      if (window.__hudInit) {
        window.__hudInit({ title: sc.title + '  [' + ctrl.scriptKeys + ']', steps: sc.steps, fixtures: sc.fixtures, noClick: sc.noClick });
        // Re-entering the route rebuilds the HUD; keep the auto-open step ticked.
        if (r.tab === 'requirements' && ctrl.caseReview.opened && ctrl.caseReview.openedBy === 'auto' && window.__hudEmit) {
          window.__hudEmit({ kind: 'auto', key: 'case-open' });
        }
      }
      if (!$scope.$$phase && !$scope.$root.$$phase) { $scope.$apply(); }
    }
    window.addEventListener('hashchange', applyRoute);

    /* ---------- init ---------- */
    seed(); resetNote();
    ctrl.activeDoc = ctrl.documents[0];
    applyRoute();
    if (params.get('from') === 'backoffice') { toast('Redirected from backoffice case review'); }
  }]);

  window.__bootPortal = function () {
    angular.bootstrap(document.getElementById('portalApp'), ['portalApp']);
    setTimeout(function () {
      var b = document.getElementById('bootOverlay');
      if (b) { b.classList.add('hidden'); }
    }, 350);
  };
})();
