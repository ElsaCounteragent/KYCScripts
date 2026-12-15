/* View templates, registered in $templateCache (no network fetches). */
angular.module('portalApp').run(['$templateCache', function ($templateCache) {
  'use strict';

  $templateCache.put('tpl-notes', `
<div class="page-head">
  <div>
    <div class="eyebrow">Compliance workspace · AngularJS 1.x</div>
    <h1>Review note composer</h1>
    <p class="lede">Dependent dropdowns only render after a genuine digest cycle. Set <code>.value</code> without bridging the scope and the cascade stays empty — that is exactly the problem the Scope Bridge solves.</p>
  </div>
  <div class="hotkey-chips"><span class="hk"><kbd>Alt</kbd>+<kbd>W</kbd> / <kbd>Alt</kbd>+<kbd>S</kbd> Scope Bridge</span><span class="hk"><kbd>Alt</kbd>+<kbd>E</kbd> Sanctions Autofill</span></div>
</div>
<div class="grid-2">
  <div class="card">
    <div class="card-title">New internal note <span class="pill info">{{ctrl.formVariant}} form</span></div>
    <div class="cascade">
      <span class="cstep" ng-class="{lit: ctrl.note.dept !== null}"><i></i>Dept</span><span class="carrow">→</span>
      <span class="cstep" ng-class="{lit: ctrl.note.team !== null}"><i></i>Team</span><span class="carrow">→</span>
      <span class="cstep" ng-class="{lit: ctrl.note.category !== null}"><i></i>Category</span><span class="carrow">→</span>
      <span class="cstep" ng-class="{lit: ctrl.note.disposition !== null}"><i></i>Disposition</span>
    </div>
    <div class="field"><label>Department</label>
      <select ng-model="ctrl.note.dept" ng-options="d.id as d.name for d in ctrl.depts" ng-change="ctrl.onDeptChange()"></select></div>
    <div class="field"><label>Team</label>
      <select ng-model="ctrl.note.team" ng-options="t.id as t.name for t in ctrl.teams" ng-change="ctrl.onTeamChange()"></select></div>
    <div class="field"><label>Note type</label>
      <select ng-model="ctrl.note.type" ng-options="t.id as t.name for t in ctrl.types"></select></div>
    <div class="field"><label>Category</label>
      <select ng-model="ctrl.note.category" ng-options="c.id as c.name for c in ctrl.categories" ng-change="ctrl.onCategoryChange()"></select></div>
    <div class="field"><label>Disposition</label>
      <select ng-model="ctrl.note.disposition" ng-options="d.id as d.name for d in ctrl.dispositions"></select></div>
    <div class="md-row">
      <div class="md-container md-ink-ripple" md-ink-ripple-checkbox role="checkbox" aria-checked="{{ctrl.note.notified}}"
           ng-class="{checked: ctrl.note.notified}" ng-click="ctrl.note.notified = !ctrl.note.notified">
        <svg viewBox="0 0 24 24"><path d="M4 12l6 6L20 6"/></svg>
      </div>
      <span>Customer notified of document request</span>
    </div>
    <div ng-if="ctrl.formVariant === 'standard'">
      <div class="field"><label>Subject</label><input id="subject-field" ng-model="ctrl.note.subjectText"></div>
      <div class="field"><label>Description</label><textarea id="description-field" rows="9" ng-model="ctrl.note.description"></textarea></div>
    </div>
    <div ng-if="ctrl.formVariant === 'sanctions'">
      <div class="field"><label>Subject</label><input id="Subject" ng-model="ctrl.note.subjectText"></div>
      <div class="field"><label>Description</label><textarea id="Description" rows="9" ng-model="ctrl.note.description"></textarea></div>
    </div>
    <div class="actions">
      <button class="btn primary" ng-click="ctrl.saveNote()" ng-disabled="!ctrl.note.description">Save note</button>
      <button class="btn ghost" ng-click="ctrl.clearNote()">Clear</button>
    </div>
  </div>
  <div class="side-col">
    <div class="card inspector" ng-if="ctrl.bench.inspector">
      <div class="card-title">Scope inspector <span class="pill info">live model</span></div>
      <div class="chips">
        <span class="kv-chip"><b>dept</b><span>{{ctrl.nameOf(ctrl.depts, ctrl.note.dept)}}</span></span>
        <span class="kv-chip"><b>team</b><span>{{ctrl.nameOf(ctrl.teams, ctrl.note.team)}}</span></span>
        <span class="kv-chip"><b>type</b><span>{{ctrl.nameOf(ctrl.types, ctrl.note.type)}}</span></span>
        <span class="kv-chip"><b>category</b><span>{{ctrl.nameOf(ctrl.categories, ctrl.note.category)}}</span></span>
        <span class="kv-chip"><b>disposition</b><span>{{ctrl.nameOf(ctrl.dispositions, ctrl.note.disposition)}}</span></span>
        <span class="kv-chip"><b>subject</b><span>{{ctrl.note.subjectText || '—'}}</span></span>
        <span class="kv-chip"><b>description</b><span>{{ctrl.note.description.length || 0}} chars</span></span>
        <span class="kv-chip"><b>notified</b><span>{{ctrl.note.notified}}</span></span>
      </div>
    </div>
    <div class="card">
      <div class="card-title">Saved notes <input class="search" ng-model="ctrl.noteSearch" placeholder="Search notes…"></div>
      <div class="note-item" ng-repeat="n in ctrl.notes | filter:ctrl.noteSearch">
        <div class="grow"><div class="note-subject">{{n.subject}}</div><div class="note-meta">{{n.id}} · {{n.ts}}</div></div>
        <span class="pill" ng-class="{ok: n.disposition==='Approved', warn: n.disposition!=='Approved'}">{{n.disposition}}</span>
        <button class="icon-btn" title="Delete note" ng-click="ctrl.deleteNote(n)"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg></button>
      </div>
      <div class="empty" ng-if="!(ctrl.notes | filter:ctrl.noteSearch).length">No notes match.</div>
    </div>
  </div>
</div>`);

  $templateCache.put('tpl-translation', `
<div class="page-head">
  <div>
    <div class="eyebrow">Compliance workspace · legacy AngularJS forms</div>
    <h1>Document translation review</h1>
    <p class="lede">The submit button stays disabled until Angular's model registers the status, language and text — synthetic events alone are not enough, digest timing is.</p>
  </div>
  <div class="hotkey-chips"><span class="hk"><kbd>Alt</kbd>+<kbd>U</kbd> German (98)</span><span class="hk"><kbd>Alt</kbd>+<kbd>J</kbd> Romanian (77)</span></div>
</div>
<div class="card">
  <div class="card-title">Documents <button id="doc-add-translation" class="btn primary sm" ng-click="ctrl.openTranslation()">Add translation</button></div>
  <div class="req-row" ng-repeat="d in ctrl.documents" ng-class="{'selected-requirement': ctrl.activeDoc === d}" ng-click="ctrl.selectDoc(d)">
    <span class="prio Medium"></span>
    <span class="req-name">{{d.name}}</span>
    <span class="kind">{{d.id}}</span>
    <span class="pill info">{{d.lang}}</span>
    <span class="pill" ng-class="{ok: d.translations.length, warn: !d.translations.length}">{{d.translations.length}} translation(s)</span>
  </div>
</div>
<div class="card" style="margin-top:16px">
  <div class="card-title">Translations — {{ctrl.activeDoc.name}}</div>
  <div class="trans-row" ng-repeat="t in ctrl.activeDoc.translations">
    <div class="grow"><div class="note-subject">{{t.text}}</div><div class="note-meta">{{t.source}} · {{t.lang}}</div></div>
    <button class="icon-btn" title="Remove translation" ng-click="ctrl.deleteTranslation(ctrl.activeDoc, t)"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>
  </div>
  <div class="empty" ng-if="!ctrl.activeDoc.translations.length">No translations yet — press Alt+U or Alt+J, or add one manually.</div>
</div>
<div ng-if="ctrl.translationModal.open">
  <div class="modal-scrim" ng-click="ctrl.closeTranslation()"></div>
  <div class="modal" role="dialog" aria-label="Add translation">
    <h2>Add translation</h2>
    <div class="sub">{{ctrl.activeDoc.name}} · {{ctrl.activeDoc.id}}</div>
    <div class="field"><label>Review status</label>
      <select id="review-status" ng-model="ctrl.review.status">
        <option value="">— choose —</option><option value="1">Machine Translation</option>
        <option value="2">Certified Translator</option><option value="3">Native Speaker</option>
      </select></div>
    <div class="field"><label>Language</label>
      <select ng-model="ctrl.selectedLanguageId">
        <option value="">— choose —</option><option value="98">German (DE)</option>
        <option value="77">Romanian (RO)</option><option value="45">French (FR)</option>
      </select></div>
    <div class="field"><label>Translation text</label><textarea id="translation-text" rows="4" ng-model="ctrl.review.text"></textarea></div>
    <div class="model-strip">model → status: {{ctrl.review.status || '—'}} · language: {{ctrl.selectedLanguageId || '—'}} · chars: {{ctrl.review.text.length || 0}}</div>
    <div class="actions">
      <button class="btn ghost" ng-click="ctrl.closeTranslation()">Cancel</button>
      <button id="review-submit-btn" class="btn primary" ng-click="ctrl.submitTranslation()"
              ng-disabled="!ctrl.review.status || !ctrl.selectedLanguageId || !ctrl.review.text">Submit</button>
    </div>
  </div>
</div>`);

  $templateCache.put('tpl-requirements', `
<div class="page-head">
  <div>
    <div class="eyebrow">Compliance workspace · context-aware decision tree</div>
    <h1>Requirements &amp; questionnaires</h1>
    <p class="lede">Ctrl+Q reads the selected requirement and the customer's answer, then routes to the correct approval or rejection path. Switch the answer scenario in the Demo bench to walk every branch.</p>
  </div>
  <div class="hotkey-chips"><span class="hk"><kbd>Ctrl</kbd>+<kbd>Q</kbd> run multi-tool</span></div>
</div>
<div style="margin-bottom:14px">
  <span ng-if="ctrl.workflowLinks.length == 1" class="workflow-chip" ng-click="ctrl.runWorkflow()">
    <span ng-show="!ctrl.workflowObj.openAction">▶ {{ctrl.workflowLinks[0].label}}</span>
    <span ng-show="ctrl.workflowObj.openAction">waiting for workflow action…</span>
  </span>
</div>
<div class="toolbar">
  <input class="search" ng-model="ctrl.reqSearch" placeholder="Search requirements…">
  <button class="fchip" ng-class="{on: ctrl.reqFilter==='All'}" ng-click="ctrl.reqFilter='All'">All</button>
  <button class="fchip" ng-class="{on: ctrl.reqFilter==='Open'}" ng-click="ctrl.reqFilter='Open'">Open</button>
  <button class="fchip" ng-class="{on: ctrl.reqFilter==='Approved'}" ng-click="ctrl.reqFilter='Approved'">Approved</button>
  <button class="fchip" ng-class="{on: ctrl.reqFilter==='NotRelevant'}" ng-click="ctrl.reqFilter='NotRelevant'">NotRelevant</button>
  <select ng-model="ctrl.sortField"><option value="priorityRank">Sort: priority</option><option value="name">Sort: name</option><option value="status">Sort: status</option></select>
</div>
<div class="grid-2">
  <div class="card">
    <div class="card-title">Requirement queue</div>
    <div class="req-row" ng-repeat="r in ctrl.requirements | filter:ctrl.reqSearch | filter:ctrl.statusFilter | orderBy:ctrl.sortField"
         ng-class="{'selected-requirement': ctrl.selectedReq === r}" ng-click="ctrl.selectReq(r)">
      <span class="prio {{r.priority}}"></span>
      <span class="req-name">{{r.name}}</span>
      <span class="kind">{{r.kind}}</span>
      <span class="pill" ng-class="{ok: r.status==='Approved', warn: r.status==='Open', info: r.status==='NotRelevant', bad: r.status==='Rejected'}">{{r.status}}</span>
    </div>
    <div class="empty" ng-if="!(ctrl.requirements | filter:ctrl.reqSearch | filter:ctrl.statusFilter).length">No requirements match.</div>
  </div>
  <div class="card">
    <div class="card-title">Detail <span ng-if="ctrl.selectedReq" class="pill info">{{ctrl.selectedReq.id}}</span></div>
    <div class="empty" ng-if="!ctrl.selectedReq">Select a requirement to inspect it.</div>
    <div ng-if="ctrl.selectedReq">
      <h3 style="margin:0 0 10px">{{ctrl.selectedReq.name}}</h3>
      <div ng-if="ctrl.selectedReq.kind === 'questionnaire'">
        <div class="questionnaire-row">
          <div class="q-label">Customer answer</div>
          <div class="answer"><span>{{ctrl.answerText()}}</span></div>
        </div>
        <button id="edit-status-btn" class="btn sm" ng-show="!ctrl.qEdit" ng-click="ctrl.openQuestionnaire()">Edit status</button>
        <div class="edit-form" ng-show="ctrl.qEdit">
          <div class="field"><label>Status</label>
            <select ng-model="newQStatus" ng-options="s.id as s.name for s in ctrl.qStatuses"></select></div>
          <div class="field" ng-show="newQStatus === 9"><label>Sub-reason</label>
            <select id="sub-reason-select" ng-model="subReason" ng-options="r.id as r.name for r in ctrl.subReasons"></select></div>
          <div class="actions">
            <button id="save-state-btn" class="btn primary sm" ng-click="ctrl.saveQuestionnaire()"
                    ng-disabled="newQStatus === null || newQStatus === undefined || (newQStatus === 9 && (subReason === null || subReason === undefined))">OK</button>
            <button class="btn ghost sm" ng-click="ctrl.cancelQuestionnaire()">Cancel</button>
          </div>
        </div>
      </div>
      <div ng-if="ctrl.selectedReq.kind === 'standard'">
        <button id="doc-add-review-btn" class="btn primary" ng-click="ctrl.openReviewModal()">Add new review</button>
      </div>
      <div class="review-hist" ng-if="ctrl.selectedReq.reviews.length">
        <div class="q-label" style="margin-top:14px">Review history</div>
        <div ng-repeat="h in ctrl.selectedReq.reviews"><span class="pill ok">{{h.status}}</span><time>{{h.ts}}</time></div>
      </div>
    </div>
  </div>
</div>
<div ng-if="ctrl.reviewModal.open">
  <div class="modal-scrim" ng-click="ctrl.closeReviewModal()"></div>
  <div class="modal" role="dialog" aria-label="Add review">
    <h2>Add new review</h2>
    <div class="sub">{{ctrl.selectedReq.name}}</div>
    <div class="field"><label>Review status</label>
      <select id="review-status-select" ng-model="ctrl.newReviewStatus" ng-options="s.id as s.name for s in ctrl.reviewStatuses"></select></div>
    <div class="actions">
      <button class="btn ghost" ng-click="ctrl.closeReviewModal()">Cancel</button>
      <button id="review-submit-btn" class="btn primary" ng-click="ctrl.submitReview()"
              ng-disabled="ctrl.newReviewStatus === null || ctrl.newReviewStatus === undefined">OK</button>
    </div>
  </div>
</div>`);

  $templateCache.put('tpl-overview', `
<div class="page-head">
  <div>
    <div class="eyebrow">Profile · {{ctrl.profile.id}}</div>
    <h1>{{ctrl.profile.name}}</h1>
    <p class="lede">Customer since {{ctrl.profile.since}} · {{ctrl.profile.country}}. Review items and tier management are live — the watchers that automate them are loaded per scenario.</p>
  </div>
  <div class="hotkey-chips"><span class="hk">auto-open · tier updater</span></div>
</div>
<div class="grid-3">
  <div class="card">
    <div class="card-title">Risk profile</div>
    <div class="profile-grid">
      <div class="pg-item"><b>Status</b>{{ctrl.profile.status}}</div>
      <div class="pg-item"><b>Tier</b>{{ctrl.profile.tier}}</div>
      <div class="pg-item"><b>Country</b>{{ctrl.profile.country}}</div>
      <div class="pg-item"><b>Customer ID</b>{{ctrl.profile.id}}</div>
    </div>
    <div class="flag-row"><span class="flag" ng-repeat="f in ctrl.profile.flags" ng-class="{amber: f==='PENDING MANUAL REVIEW'}">{{f}}</span></div>
  </div>
  <div class="card">
    <div class="card-title">Compliance tier</div>
    <p class="lede" style="margin-bottom:12px">Current tier: <strong>{{ctrl.profile.tier}}</strong></p>
    <button id="edit-compliance-level" class="btn" ng-click="ctrl.openTier()">Edit compliance level</button>
    <label style="display:flex;gap:7px;align-items:center;margin-top:14px;font-size:12px;color:var(--muted)">
      <input type="checkbox" ng-model="ctrl.bench.reloadSave"> Simulate post-save reload (recovery path)
    </label>
  </div>
  <div class="card">
    <div class="card-title">Quick menu</div>
    <div class="menu-item" id="menuPaymentMethods" ng-click="ctrl.paymentMethods()">💳 Payment methods</div>
    <div class="menu-item" ng-click="ctrl.openReview({tab:'notes'})">📝 Note composer</div>
    <div class="menu-item" ng-click="ctrl.openReview({tab:'requirements'})">✅ Requirements</div>
  </div>
  <div class="card">
    <div class="card-title">Open review items</div>
    <div class="details" ng-repeat="item in ctrl.reviewItems">
      <h3 class="section-header">{{item.ctx}}</h3>
      <a ng-click="ctrl.openReview(item)">Open review →</a>
    </div>
  </div>
  <div class="card">
    <div class="card-title">Activity</div>
    <div class="timeline">
      <div class="tl-item" ng-repeat="a in ctrl.activity | limitTo:8"><span class="tl-dot"></span><div><p>{{a.msg}}</p><time>{{a.t}}</time></div></div>
    </div>
  </div>
</div>
<div ng-if="ctrl.tierModal.open">
  <div class="modal-scrim" ng-click="ctrl.closeTier()"></div>
  <div class="modal" role="dialog" aria-label="Edit compliance level">
    <h2>Compliance level</h2>
    <div class="sub">Update the customer's compliance tier</div>
    <div class="field"><label>Tier</label>
      <select name="complianceTier" ng-model="ctrl.tierDraft">
        <option value="Tier-1">Tier-1</option><option value="Tier-2">Tier-2</option><option value="Tier-3">Tier-3</option>
      </select></div>
    <div class="actions">
      <button class="btn ghost" ng-click="ctrl.closeTier()">Cancel</button>
      <button class="btn primary" data-action="update-compliance" ng-click="ctrl.saveTier()"
              ng-disabled="!ctrl.tierDraft || ctrl.tierDraft === ctrl.profile.tier">Save</button>
    </div>
  </div>
</div>`);

  // NOTE: the old ctrl-bound 'tpl-general' block was removed here. The general tab is
  // rendered by general.js's self-contained <general-panel> directive, which overrides
  // this template key at bootstrap (app.js's ctrl.general / ctrl.rules leftovers and
  // this markup survived from pass 3 and were deleted as dead code).
  $templateCache.put('tpl-general', `
<div class="page-head">
  <div>
    <div class="eyebrow">Profile · general information</div>
    <h1>General info &amp; compliance rules</h1>
    <p class="lede">Profile fields and the compliance-rules modal are fully functional. The rules modal is the target of the network-instrumented Tag Automation script (pass 4).</p>
  </div>
  <div class="hotkey-chips"><span class="hk"><kbd>Alt</kbd>+<kbd>C</kbd> arrives in pass 4</span></div>
</div>
<div class="grid-2">
  <div class="card">
    <div class="card-title">Profile fields
      <button class="btn sm ghost" ng-click="ctrl.editingGeneral = !ctrl.editingGeneral">{{ctrl.editingGeneral ? 'Cancel' : 'Edit'}}</button></div>
    <div class="field"><label>Full name</label><input ng-model="ctrl.general.fullName" ng-disabled="!ctrl.editingGeneral"></div>
    <div class="field"><label>Date of birth</label><input ng-model="ctrl.general.dob" ng-disabled="!ctrl.editingGeneral"></div>
    <div class="field"><label>Country</label><input ng-model="ctrl.general.country" ng-disabled="!ctrl.editingGeneral"></div>
    <div class="field"><label>Address</label><input ng-model="ctrl.general.address" ng-disabled="!ctrl.editingGeneral"></div>
    <div class="field"><label>Email</label><input ng-model="ctrl.general.email" ng-disabled="!ctrl.editingGeneral"></div>
    <div class="actions" ng-if="ctrl.editingGeneral"><button class="btn primary" ng-click="ctrl.saveGeneral()">Save changes</button></div>
  </div>
  <div class="card">
    <div class="card-title">Compliance rules
      <button id="actions-ComplianceRules" class="btn primary sm" ng-click="ctrl.openRules()">Add rule</button></div>
    <div class="rule-row" ng-repeat="r in ctrl.rules">
      <div class="grow"><div class="note-subject">{{r.reason}}</div><div class="note-meta">{{r.id}} · {{r.app}} · {{r.ts}}</div></div>
      <button class="icon-btn" title="Remove rule" ng-click="ctrl.removeRule(r)"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>
    </div>
    <div class="empty" ng-if="!ctrl.rules.length">No compliance rules applied.</div>
  </div>
</div>
<div ng-if="ctrl.rulesModal.open">
  <div class="modal-scrim" ng-click="ctrl.closeRules()"></div>
  <compliance-rules-modal class="modal" role="dialog" aria-label="Compliance rules">
    <h2>Compliance rules</h2>
    <div class="sub">Apply a new rule to this profile</div>
    <div class="field"><label>Application</label>
      <select class="add-rule-application-id" ng-model="ctrl.ruleForm.appId">
        <option value="">— choose —</option><option value="1">Standard Review</option>
        <option value="2">Enhanced Review</option><option value="3">Periodic Review</option>
      </select></div>
    <div class="field reason-wrap"><label>Reason</label>
      <input class="mat-input-element" ng-model="ctrl.ruleForm.reason" ng-focus="ctrl.reasonOverlay = true" placeholder="Focus to pick a reason…">
      <div class="cdk-overlay" ng-if="ctrl.reasonOverlay">
        <mat-option ng-repeat="r in ctrl.ruleReasons" ng-click="ctrl.pickReason(r)">{{r}}</mat-option>
      </div>
    </div>
    <div class="actions" style="align-items:center">
      <i class="icon-save" title="Save rule" ng-click="ctrl.saveRule()"><svg viewBox="0 0 24 24"><path d="M5 3h11l3 3v15H5Z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg></i>
      <button class="btn ghost" ng-click="ctrl.closeRules()">Close</button>
    </div>
  </compliance-rules-modal>
</div>`);

  $templateCache.put('tpl-signals', `
<style>
  .briefing-text{font-size:14px;line-height:1.9;color:var(--muted)}
  .signal-note{display:flex;gap:10px;padding:9px 11px;border-radius:9px;background:var(--bg2);border:1px solid var(--line);margin-bottom:8px;font-size:13px;animation:rise .4s both}
  .signal-note time{color:var(--dim);font-size:11px;flex:none;margin-top:2px}
  .sample-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:var(--bg2);border:1px solid var(--line);margin-bottom:7px}
  .sample-row .grow{flex:1;font-family:ui-monospace,Consolas,monospace;font-size:13px}
  .sig-controls{display:flex;gap:12px;align-items:center;margin-bottom:12px;flex-wrap:wrap}
  .sig-controls label{display:flex;gap:7px;align-items:center;font-size:12px;color:var(--muted)}
</style>
<div class="page-head">
  <div>
    <div class="eyebrow">Compliance workspace · text processing</div>
    <h1>Risk signals &amp; case text</h1>
    <p class="lede">A reading surface for the TreeWalker highlighter and the ASCII transliterator. Analyst notes inject asynchronously so the debounced MutationObserver has live work to do.</p>
  </div>
  <div class="hotkey-chips"><span class="hk">highlighter · auto</span><span class="hk"><kbd>Alt</kbd>+<kbd>T</kbd> transliterate</span></div>
</div>
<div class="grid-2">
  <div class="side-col">
    <div class="card">
      <div class="card-title">Risk briefing</div>
      <p class="briefing-text">The screening engine returned an UNVERIFIED identity with a DATA MISMATCH on the document number. A SANCTIONS FLAG requires ENHANCED DUE DILIGENCE before approval. The account is under PERIODIC REVIEW and currently PENDING MANUAL REVIEW. An ALIAS DETECTED on the beneficial owner triggered a COMPLIANCE QUESTIONNAIRE. The prior biometric check was VERIFIED NOT APPROVED, and SUSPICIOUS ACTIVITY was noted on the login pattern.</p>
    </div>
    <div class="card">
      <div class="card-title">Analyst notes <span class="pill info">live</span></div>
      <div class="sig-controls">
        <label><input type="checkbox" ng-model="ctrl.autoInject"> Auto-inject</label>
        <button class="btn sm" ng-click="ctrl.injectNow()">Inject note now</button>
      </div>
      <div class="signal-note" ng-repeat="n in ctrl.signalNotes"><time>{{n.t}}</time><span>{{n.text}}</span></div>
    </div>
  </div>
  <div class="card">
    <div class="card-title">Transliteration samples</div>
    <p class="lede" style="margin-bottom:12px">Copy a name, press <kbd>Alt</kbd>+<kbd>T</kbd>, and paste it into the prompt. Turkish, Nordic and Polish characters normalize to ASCII for the legacy backend.</p>
    <div class="sample-row"><span class="grow">Şerife Ğündoğdu</span><button class="btn sm ghost" ng-click="ctrl.copyText('Şerife Ğündoğdu')">Copy</button></div>
    <div class="sample-row"><span class="grow">Łukasz Ćwiąkała</span><button class="btn sm ghost" ng-click="ctrl.copyText('Łukasz Ćwiąkała')">Copy</button></div>
    <div class="sample-row"><span class="grow">Ærø Skovgård</span><button class="btn sm ghost" ng-click="ctrl.copyText('Ærø Skovgård')">Copy</button></div>
    <div class="sample-row"><span class="grow">İstanbul Çelik</span><button class="btn sm ghost" ng-click="ctrl.copyText('İstanbul Çelik')">Copy</button></div>
    <div class="sample-row"><span class="grow">Łódź Źródło</span><button class="btn sm ghost" ng-click="ctrl.copyText('Łódź Źródło')">Copy</button></div>
  </div>
</div>`);
}]);