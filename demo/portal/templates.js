/* View templates, registered in $templateCache (no network fetches). */
angular.module('portalApp').run(['$templateCache', function ($templateCache) {
  'use strict';

  $templateCache.put('tpl-notes', `
<h1>Note composer</h1>
<div class="grid-2">
  <div class="card">
    <div class="card-title">New internal note</div>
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
      <div class="card-title">Scope inspector</div>
      <div class="kv"><span>dept</span><span>{{ctrl.nameOf(ctrl.depts, ctrl.note.dept)}}</span></div>
      <div class="kv"><span>team</span><span>{{ctrl.nameOf(ctrl.teams, ctrl.note.team)}}</span></div>
      <div class="kv"><span>type</span><span>{{ctrl.nameOf(ctrl.types, ctrl.note.type)}}</span></div>
      <div class="kv"><span>category</span><span>{{ctrl.nameOf(ctrl.categories, ctrl.note.category)}}</span></div>
      <div class="kv"><span>disposition</span><span>{{ctrl.nameOf(ctrl.dispositions, ctrl.note.disposition)}}</span></div>
      <div class="kv"><span>subject</span><span>{{ctrl.note.subjectText || '—'}}</span></div>
      <div class="kv"><span>description</span><span>{{ctrl.note.description.length || 0}} chars</span></div>
      <div class="kv"><span>notified</span><span>{{ctrl.note.notified}}</span></div>
    </div>
    <div class="card">
      <div class="card-title">Saved notes <input class="search" ng-model="ctrl.noteSearch" placeholder="Search notes…"></div>
      <div class="note-item" ng-repeat="n in ctrl.notes | filter:ctrl.noteSearch">
        <div class="grow"><div class="note-subject">{{n.subject}}</div><div class="note-meta">{{n.id}} · {{n.ts}}</div></div>
        <span class="sub">{{n.disposition}}</span>
        <button class="icon-btn" title="Delete note" ng-click="ctrl.deleteNote(n)"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg></button>
      </div>
      <div class="empty" ng-if="!(ctrl.notes | filter:ctrl.noteSearch).length">No notes.</div>
    </div>
  </div>
</div>`);

  $templateCache.put('tpl-translation', `
<h1>Document translation review</h1>
<div class="card">
  <div class="card-title">Documents <button id="doc-add-translation" class="btn primary sm" ng-click="ctrl.openTranslation()">Add translation</button></div>
  <div class="req-row" ng-repeat="d in ctrl.documents" ng-class="{'selected-requirement': ctrl.activeDoc === d}" ng-click="ctrl.selectDoc(d)">
    <span class="req-name">{{d.name}}</span>
    <span class="kind">{{d.id}}</span>
    <span class="sub">{{d.lang}}</span>
    <span class="sub">{{d.translations.length}} {{d.translations.length === 1 ? 'translation' : 'translations'}}</span>
  </div>
</div>
<div class="card" style="margin-top:16px">
  <div class="card-title">Translations — {{ctrl.activeDoc.name}}</div>
  <div class="trans-row" ng-repeat="t in ctrl.activeDoc.translations">
    <div class="grow"><div class="note-subject">{{t.text}}</div><div class="note-meta">{{t.source}} · {{t.lang}}</div></div>
    <button class="icon-btn" title="Remove translation" ng-click="ctrl.deleteTranslation(ctrl.activeDoc, t)"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>
  </div>
  <div class="empty" ng-if="!ctrl.activeDoc.translations.length">No translations.</div>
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
    <div class="model-strip">status: {{ctrl.review.status || '—'}} · language: {{ctrl.selectedLanguageId || '—'}} · chars: {{ctrl.review.text.length || 0}}</div>
    <div class="actions">
      <button class="btn ghost" ng-click="ctrl.closeTranslation()">Cancel</button>
      <button id="review-submit-btn" class="btn primary" ng-click="ctrl.submitTranslation()"
              ng-disabled="!ctrl.review.status || !ctrl.selectedLanguageId || !ctrl.review.text">Submit</button>
    </div>
  </div>
</div>`);

  $templateCache.put('tpl-requirements', `
<h1>Requirements &amp; questionnaires</h1>
<div class="auto-case" id="auto-case-demo" ng-if="(ctrl.scriptKeys || '').indexOf('elementclicker') !== -1">
  <div class="case-control-row">
    <span ng-if="ctrl.workflowLinks.length == 1" class="workflow-action"
          ng-class="{'opened': ctrl.caseReview.opened}"
          ng-click="ctrl.openCaseForReview($event)">
      <span ng-show="!ctrl.workflowObj.openAction && !ctrl.caseReview.opened" class="wf-action">{{ctrl.workflowLinks[0].label}}</span>
      <span ng-if="ctrl.workflowObj.openAction" class="wf-waiting">waiting for the case action…</span>
      <span ng-if="ctrl.caseReview.opened" class="wf-state">{{ctrl.caseReview.openedBy === 'auto' ? 'opened automatically' : 'opened manually'}}</span>
    </span>
  </div>
  <div class="case-locked" id="case-review-locked" ng-if="!ctrl.caseReview.opened">
    <div><b>Case review closed</b></div>
  </div>
  <div class="case-panel" id="case-review-panel" ng-if="ctrl.caseReview.opened">
    <div class="case-panel-head">
      <h2>{{ctrl.caseReview.caseId}} — {{ctrl.profile.name}}</h2>
    </div>
    <div class="case-profile-grid">
      <div class="pg-item"><b>Customer ID</b>{{ctrl.profile.id}}</div>
      <div class="pg-item"><b>Login</b>{{ctrl.profile.login}}</div>
      <div class="pg-item"><b>Country</b>{{ctrl.profile.country}}</div>
      <div class="pg-item"><b>Tier</b>{{ctrl.profile.tier}}</div>
    </div>
    <div class="case-note">
      <div class="q-label">Review note</div>
      <p>Screening returned a LOW-confidence name match. Confirm the customer's ID place of birth and request an updated proof of residence before recording a disposition.</p>
    </div>
  </div>
</div>
<div class="toolbar">
  <input class="search" ng-model="ctrl.reqSearch" placeholder="Search requirements…">
  <button class="btn sm" ng-class="{primary: ctrl.reqFilter==='All'}" ng-click="ctrl.reqFilter='All'">All</button>
  <button class="btn sm" ng-class="{primary: ctrl.reqFilter==='Open'}" ng-click="ctrl.reqFilter='Open'">Open</button>
  <button class="btn sm" ng-class="{primary: ctrl.reqFilter==='Approved'}" ng-click="ctrl.reqFilter='Approved'">Approved</button>
  <button class="btn sm" ng-class="{primary: ctrl.reqFilter==='NotRelevant'}" ng-click="ctrl.reqFilter='NotRelevant'">Not relevant</button>
  <select ng-model="ctrl.sortField"><option value="priorityRank">Priority</option><option value="name">Name</option><option value="status">Status</option></select>
</div>
<div class="grid-2">
  <div class="card">
    <div class="card-title">Requirement queue</div>
    <div class="req-row" ng-repeat="r in ctrl.requirements | filter:ctrl.reqSearch | filter:ctrl.statusFilter | orderBy:ctrl.sortField"
         ng-class="{'selected-requirement': ctrl.selectedReq === r}" ng-click="ctrl.selectReq(r)">
      <span class="req-name">{{r.name}}</span>
      <span class="kind">{{r.kind}}</span>
      <span class="req-status">{{r.status}}</span>
    </div>
    <div class="empty" ng-if="!(ctrl.requirements | filter:ctrl.reqSearch | filter:ctrl.statusFilter).length">No requirements.</div>
  </div>
  <div class="card">
    <div class="card-title">Detail <span ng-if="ctrl.selectedReq" class="sub">{{ctrl.selectedReq.id}}</span></div>
    <div class="empty" ng-if="!ctrl.selectedReq">Select a requirement.</div>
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
        <div ng-repeat="h in ctrl.selectedReq.reviews"><span class="sub">{{h.status}}</span><time>{{h.ts}}</time></div>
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
<h1>{{ctrl.profile.name}}</h1>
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
    <button id="edit-compliance-level" class="btn" ng-click="ctrl.openTier()">Edit compliance level</button>
    <label style="display:flex;gap:7px;align-items:center;margin-top:14px;font-size:12px;color:var(--muted)">
      <input type="checkbox" ng-model="ctrl.bench.reloadSave"> Simulate reload after save
    </label>
  </div>
  <div class="card">
    <div class="card-title">Quick menu</div>
    <div class="menu-item" id="menuPaymentMethods" ng-click="ctrl.paymentMethods()">Payment methods</div>
    <div class="menu-item" ng-click="ctrl.openReview({tab:'notes'})">Note composer</div>
    <div class="menu-item" ng-click="ctrl.openReview({tab:'requirements'})">Requirements</div>
  </div>
  <div class="card">
    <div class="card-title">Open review items</div>
    <div class="details" ng-repeat="item in ctrl.reviewItems">
      <h3 class="section-header">{{item.ctx}}</h3>
      <a ng-click="ctrl.openReview(item)">Open review</a>
    </div>
  </div>
  <div class="card">
    <div class="card-title">Activity</div>
    <div class="timeline">
      <div class="tl-item" ng-repeat="a in ctrl.activity | limitTo:8"><div><p>{{a.msg}}</p><time>{{a.t}}</time></div></div>
    </div>
  </div>
</div>
<div ng-if="ctrl.tierModal.open">
  <div class="modal-scrim" ng-click="ctrl.closeTier()"></div>
  <div class="modal" role="dialog" aria-label="Edit compliance level">
    <h2>Compliance level</h2>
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

  // The general tab is rendered by general.js's self-contained <general-panel>
  // directive, which registers the 'tpl-general' template key at load.

  $templateCache.put('tpl-signals', `
<h1>Risk signals &amp; case text</h1>
<div class="grid-2" ng-class="{'single-col': (ctrl.scriptKeys || '').indexOf('transliterator') === -1}">
  <div class="side-col">
    <div class="card">
      <div class="card-title">Risk briefing</div>
      <p class="briefing-text">The screening engine returned an UNVERIFIED identity with a DATA MISMATCH on the document number. A SANCTIONS FLAG requires ENHANCED DUE DILIGENCE before approval. The account is under PERIODIC REVIEW and currently PENDING MANUAL REVIEW. An ALIAS DETECTED on the beneficial owner triggered a COMPLIANCE QUESTIONNAIRE. The prior biometric check was VERIFIED NOT APPROVED, and SUSPICIOUS ACTIVITY was noted on the login pattern.</p>
    </div>
    <div class="card">
      <div class="card-title">Analyst notes</div>
      <div class="sig-controls" ng-if="(ctrl.scriptKeys || '').indexOf('highlighter') !== -1">
        <label><input type="checkbox" ng-model="ctrl.autoInject"> Auto-inject</label>
        <button class="btn sm" ng-click="ctrl.injectNow()">Inject note now</button>
      </div>
      <div class="signal-note" ng-repeat="n in ctrl.signalNotes"><time>{{n.t}}</time><span>{{n.text}}</span></div>
    </div>
  </div>
  <div class="card" ng-if="(ctrl.scriptKeys || '').indexOf('transliterator') !== -1">
    <div class="card-title">Transliteration samples</div>
    <div class="sample-row"><span class="grow">Şerife Ğündoğdu</span><button class="btn sm ghost" ng-click="ctrl.copyText('Şerife Ğündoğdu')">Copy</button></div>
    <div class="sample-row"><span class="grow">Łukasz Ćwiąkała</span><button class="btn sm ghost" ng-click="ctrl.copyText('Łukasz Ćwiąkała')">Copy</button></div>
    <div class="sample-row"><span class="grow">Ærø Skovgård</span><button class="btn sm ghost" ng-click="ctrl.copyText('Ærø Skovgård')">Copy</button></div>
    <div class="sample-row"><span class="grow">İstanbul Çelik</span><button class="btn sm ghost" ng-click="ctrl.copyText('İstanbul Çelik')">Copy</button></div>
    <div class="sample-row"><span class="grow">Łódź Źródło</span><button class="btn sm ghost" ng-click="ctrl.copyText('Łódź Źródło')">Copy</button></div>
  </div>
</div>`);
}]);
