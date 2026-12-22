#!/usr/bin/env python3
"""Visual pass v2: plain light theme, readable topbar, top-right Demo HUD popup
with the full scenario guide. Run once on a clean checkout of main:
    python tools/visual_pass.py
Then: node tools/verify_install.js && npx playwright test
"""
import os, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
def R(p): return (ROOT / p).read_text(encoding='utf-8')
def W(p, c): (ROOT / p).write_text(c, encoding='utf-8')

BASE_CSS = '''/* KYCScripts demo - shared plain theme.
   One palette, one font, 1px borders. No gradients, no animations, no custom
   scrollbars; the only shadow is --shadow on floating layers (dropdowns,
   modals, toasts, HUD). Layout lives in crm/crm.css and portal/portal.css. */
:root{
  color-scheme:light;
  --bg:#f4f5f7; --surface:#fff; --line:#d8dce1; --soft:#e5e7eb;
  --text:#1c1e21; --muted:#697077; --accent:#2f6feb;
  --ok:#1a7f37; --warn:#9a6700; --bad:#cf222e;
  --shadow:0 4px 14px rgba(28,30,33,.14);
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:13px/1.45 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
[ng-cloak],.hidden{display:none!important}
a{color:var(--accent)}
h1{font-size:17px;margin:0 0 4px}
h2{font-size:14px;margin:0 0 6px}
h3{font-size:13px;margin:0 0 6px}
p{margin:4px 0}
small,.sub,.muted,.label,.hint,.lede,.eyebrow,.kind,.nav-label{color:var(--muted)}
.sub,.hint{font-size:12px}
.label{display:block;font-size:11px;margin-bottom:4px}
.hint{margin-top:6px}
kbd{background:var(--soft);border:1px solid var(--line);border-radius:3px;padding:0 4px;font-size:11px}
.row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
.row label{display:flex;gap:6px;align-items:center}
.grow{flex:1;min-width:0}
.block{display:block;margin-top:8px}
.kv{display:flex;gap:10px;margin-bottom:4px}
.kv span:first-child{color:var(--muted);width:90px;flex:none}
.readonly-field{font-family:ui-monospace,Consolas,monospace}
.note-subject{font-weight:600}
.note-meta{color:var(--muted);font-size:11px}
.panel,.card{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:14px;margin-bottom:12px}
.panel-title,.card-title{font-weight:600;margin-bottom:10px}
.card-title{display:flex;justify-content:space-between;align-items:center;gap:10px}
button,.btn{display:inline-block;background:var(--surface);color:var(--text);border:1px solid #b6bdc6;border-radius:4px;padding:6px 12px;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}
button:hover,.btn:hover{border-color:var(--accent);color:var(--accent)}
.btn.primary,.btn-primary,button.primary{background:var(--accent);border-color:var(--accent);color:#fff}
.btn.primary:hover,.btn-primary:hover,button.primary:hover{background:#2558c4;border-color:#2558c4;color:#fff}
.btn.ghost,button.ghost{border-color:var(--line);font-weight:400}
.btn.danger,button.danger{color:var(--bad);border-color:var(--bad)}
.btn.sm,button.sm{padding:3px 9px;font-size:12px}
button:disabled,.btn:disabled{opacity:.5;cursor:not-allowed}
input,textarea,select{background:var(--surface);border:1px solid #b6bdc6;color:var(--text);border-radius:4px;padding:6px 9px;font:inherit}
input:focus,textarea:focus,select:focus{outline:none;border-color:var(--accent)}
textarea{width:100%;resize:vertical}
input[type=checkbox]{width:auto}
.badge,.pill,.tag{display:inline-block;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:1px 9px;font-size:11px;color:var(--muted)}
'''

CRM_CSS = '''/* Mock CRM layout. Tokens + shared primitives: ../base.css */
.topbar{display:flex;gap:6px;align-items:center;padding:8px 16px;background:var(--surface);border-bottom:1px solid var(--line)}
.topbar .brand{font-weight:700;margin-right:8px}
.topbar a{padding:4px 9px;border-radius:4px;text-decoration:none}
.topbar a:hover{background:var(--soft)}
.topbar .badge{margin-left:auto}
#app{max-width:860px;margin:16px auto;padding:0 16px 32px}
body.frame{background:var(--surface);padding:10px}
body.frame #app{max-width:none;margin:0;padding:0}
.chk{color:var(--muted);font-size:12px}
.rich-text-editor{min-height:140px;background:var(--surface);border:1px dashed #b6bdc6;border-radius:4px;padding:10px;white-space:pre-wrap;font-family:ui-monospace,Consolas,monospace;font-size:12px;outline:none}
.rich-text-editor:focus{border-color:var(--accent)}
table.queue{width:100%;border-collapse:collapse;background:var(--surface)}
table.queue th,table.queue td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line)}
table.queue th{color:var(--muted);font-weight:600;font-size:12px}
.open-link{color:var(--accent)}
.custom-select{position:relative;display:flex;align-items:center;gap:6px}
.custom-select label{color:var(--muted);font-size:12px}
.select-choice{cursor:pointer;color:var(--muted);user-select:none}
.custom-select-portal{position:absolute;z-index:6000;list-style:none;margin:0;padding:4px;background:var(--surface);border:1px solid var(--line);border-radius:6px;box-shadow:var(--shadow)}
.custom-select-item{padding:6px 12px;border-radius:4px;cursor:pointer}
.custom-select-item:hover{background:var(--soft)}
.modal-overlay{position:fixed;inset:0;background:rgba(28,30,33,.35);z-index:6500;display:flex;align-items:center;justify-content:center}
.modal-dialog{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:18px;min-width:320px;max-width:420px;box-shadow:var(--shadow)}
.modal-title{font-weight:600;margin-bottom:8px}
.toast{position:fixed;left:16px;bottom:16px;z-index:6600;background:var(--accent);color:#fff;border-radius:4px;padding:8px 14px}
iframe{background:var(--surface);border:1px solid var(--line);border-radius:4px}
@media (min-width:1100px){body.has-hud #app{margin-right:392px}}
'''

PORTAL_CSS = '''/* Legacy portal layout. Tokens + shared primitives: ../base.css */
svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.boot-overlay{position:fixed;inset:0;z-index:9000;background:var(--bg);display:flex;flex-direction:column;gap:6px;align-items:center;justify-content:center}
.boot-title{font-size:16px;font-weight:600}
.boot-sub{color:var(--muted);font-size:12px}
.notice{position:fixed;inset:0;z-index:9001;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--bg);padding:24px;text-align:center}
.notice p{max-width:560px;color:var(--muted)}
.notice code{background:var(--soft);border-radius:3px;padding:1px 5px}
.topbar{display:flex;align-items:center;gap:16px;padding:10px 16px;background:var(--surface);border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:8px;font-weight:700}
.brand em{font-style:normal;font-size:11px;color:var(--muted);border:1px solid var(--line);border-radius:10px;padding:1px 8px}
.cust-chip{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:16px;padding:3px 12px 3px 4px}
.avatar{width:24px;height:24px;border-radius:50%;background:var(--soft);display:grid;place-items:center;font-size:10px;font-weight:700}
.cust-name{font-weight:600}
.cust-login{color:var(--muted);font-family:ui-monospace,Consolas,monospace;font-size:12px}
.top-status{margin-left:auto;display:flex;align-items:center;gap:12px;font-size:12px;color:var(--muted)}
.stat span{color:var(--ok);font-weight:600}
.stat.tier{border:1px solid var(--line);border-radius:10px;padding:1px 9px;font-weight:600}
.digest-chip{display:flex;align-items:center;gap:6px}
.digest-chip b{font-family:ui-monospace,Consolas,monospace}
.scripts-chip{font-family:ui-monospace,Consolas,monospace;font-size:11px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.shell{display:grid;grid-template-columns:220px 1fr;align-items:start}
.sidebar{position:sticky;top:0;max-height:100vh;overflow-y:auto;background:var(--surface);border-right:1px solid var(--line);padding:12px;display:flex;flex-direction:column;gap:14px}
.nav{display:flex;flex-direction:column;gap:2px}
.nav-label{font-size:10px;letter-spacing:.08em;text-transform:uppercase;margin:8px 8px 2px}
.nav a{display:block;padding:7px 10px;border-radius:4px;text-decoration:none}
.nav a:hover{background:var(--soft)}
.nav a.active{background:var(--soft);font-weight:600}
.bench{border:1px solid var(--line);border-radius:6px;padding:10px;display:flex;flex-direction:column;gap:8px}
.bench-title{font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);display:flex;justify-content:space-between}
.bench-title span{color:var(--ok)}
.bench-row{display:flex;flex-direction:column;gap:4px}
.bench-row>label{font-size:11px;color:var(--muted)}
.bench-row.check label{display:flex;gap:7px;align-items:center;font-size:12px}
.bench-row.seeds{flex-direction:row;flex-wrap:wrap;gap:5px}
.seg{display:flex;gap:2px;border:1px solid var(--line);border-radius:4px;padding:2px}
.seg button{flex:1;border:0;background:transparent;font-weight:400;padding:4px}
.seg button.on{background:var(--accent);color:#fff;font-weight:600}
.mini{padding:3px 8px;font-size:11px;font-weight:400}
.wide{width:100%}
.main{padding:14px 18px 32px;min-width:0}
.page-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:12px;flex-wrap:wrap}
.eyebrow{font-size:10px;letter-spacing:.1em;text-transform:uppercase;margin-bottom:2px}
.page-head h1{font-size:18px;margin:0 0 2px}
.lede{margin:0;max-width:640px;font-size:12px}
.hotkey-chips{display:flex;gap:6px;flex-wrap:wrap}
.hk{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:3px 10px;font-size:11px;color:var(--muted)}
.grid-2{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:12px;align-items:start}
.grid-3{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;align-items:start}
.grid-2 .card,.grid-3 .card,.side-col .card{margin-bottom:0}
.side-col{display:flex;flex-direction:column;gap:12px}
.field{display:flex;flex-direction:column;gap:4px;margin-bottom:10px}
.field label{font-size:11px;color:var(--muted)}
.field input,.field textarea,.field select{width:100%}
.actions{display:flex;gap:10px;margin-top:6px;flex-wrap:wrap}
textarea{font-family:ui-monospace,Consolas,monospace;font-size:12px}
.search{max-width:220px}
.cascade{display:flex;align-items:center;gap:6px;margin-bottom:12px;flex-wrap:wrap}
.cstep{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--muted);background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:3px 10px}
.cstep i{width:7px;height:7px;border-radius:50%;background:var(--line)}
.cstep.lit{color:var(--text);border-color:var(--accent)}
.cstep.lit i{background:var(--ok)}
.carrow{color:var(--muted)}
.md-row{display:flex;align-items:center;gap:10px;margin:4px 0 12px;color:var(--muted);font-size:12px}
.md-container{width:20px;height:20px;border-radius:4px;border:1px solid #b6bdc6;background:var(--surface);display:grid;place-items:center;cursor:pointer;flex:none}
.md-container svg{width:12px;height:12px;stroke:#fff;stroke-width:3;opacity:0}
.md-container.checked{background:var(--accent);border-color:var(--accent)}
.md-container.checked svg{opacity:1}
.md-ink-ripple{display:none}
.inspector .chips{display:flex;flex-wrap:wrap;gap:6px}
.kv-chip{background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:3px 8px;font-family:ui-monospace,Consolas,monospace;font-size:11px}
.kv-chip b{font-weight:600;margin-right:6px}
.model-strip{background:var(--surface);border:1px dashed var(--line);border-radius:4px;padding:6px 9px;margin:4px 0 10px;font-family:ui-monospace,Consolas,monospace;font-size:11px;color:var(--muted)}
.note-item,.rule-row,.trans-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:4px;border:1px solid transparent}
.note-item:hover,.rule-row:hover,.trans-row:hover{background:var(--soft)}
.note-item .grow,.trans-row .grow{flex:1;min-width:0}
.note-subject{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill.ok{background:#dafbe1;color:var(--ok);border-color:#aceebb}
.pill.warn{background:#fff8c5;color:var(--warn);border-color:#eed888}
.pill.bad{background:#ffebe9;color:var(--bad);border-color:#ffc1bc}
.pill.info{background:#ddf4ff;color:#0969da;border-color:#a8d8ff}
.pill.mag{background:#fbefff;color:#8250df;border-color:#e2c5f5}
.icon-btn{width:26px;height:26px;padding:0;display:grid;place-items:center}
.icon-btn svg{width:13px;height:13px}
.empty{color:var(--muted);font-size:12px;padding:12px;text-align:center;border:1px dashed var(--line);border-radius:4px}
.toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.fchip{border-radius:14px;padding:4px 12px;font-size:12px;font-weight:400}
.fchip.on{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600}
.toolbar select{width:auto}
.req-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:4px;border:1px solid transparent;cursor:pointer}
.req-row:hover{background:var(--soft)}
.req-row.selected-requirement{background:#ddf4ff;border-color:var(--accent)}
.prio{width:8px;height:8px;border-radius:50%;flex:none}
.prio.High{background:var(--bad)}
.prio.Medium{background:var(--warn)}
.prio.Low{background:var(--ok)}
.req-name{flex:1;font-weight:600;min-width:0}
.kind{font-size:10px;letter-spacing:.05em;text-transform:uppercase}
.questionnaire-row{background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:10px;margin-bottom:10px}
.q-label{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:4px}
.answer span{font-size:13px}
.edit-form{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.review-hist{display:flex;flex-direction:column;gap:5px;margin-top:10px}
.review-hist div{font-size:12px;color:var(--muted);display:flex;gap:8px;align-items:center}
.flag-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.flag{background:#ffebe9;color:var(--bad);border:1px solid #ffc1bc;border-radius:4px;padding:2px 8px;font-size:11px;font-weight:600}
.flag.amber{background:#fff8c5;color:var(--warn);border-color:#eed888}
.profile-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.pg-item{background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:8px 10px}
.pg-item b{display:block;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-bottom:2px}
.workflow-chip{display:inline-flex;align-items:center;gap:8px;background:var(--surface);border:1px solid var(--accent);border-radius:4px;padding:6px 12px;cursor:pointer;color:var(--accent);font-weight:600}
.workflow-chip:hover{background:#ddf4ff}
.details{padding:8px 0;border-bottom:1px solid var(--line)}
.details:last-child{border-bottom:0}
h3.section-header{margin:0 0 4px;font-size:13px}
.details a{font-size:12px;cursor:pointer}
.timeline{display:flex;flex-direction:column}
.tl-item{display:flex;gap:10px;padding:6px 0}
.tl-dot{width:8px;height:8px;border-radius:50%;background:var(--accent);margin-top:5px;flex:none}
.tl-item p{margin:0;font-size:12px;color:var(--muted)}
.tl-item time{font-size:10px;color:var(--muted)}
.menu-item{display:flex;align-items:center;gap:9px;background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:8px 10px;cursor:pointer;font-size:12px;margin-bottom:6px}
.menu-item:hover{border-color:var(--accent);color:var(--accent)}
.modal-scrim{position:fixed;inset:0;z-index:800;background:rgba(28,30,33,.35)}
.modal{position:fixed;z-index:810;top:50%;left:50%;transform:translate(-50%,-50%);width:min(480px,92vw);max-height:86vh;overflow-y:auto;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:20px;box-shadow:var(--shadow)}
.modal h2{margin:0 0 4px;font-size:15px}
.modal .sub{color:var(--muted);font-size:12px;margin-bottom:12px}
compliance-rules-modal{display:block}
.cdk-overlay{position:absolute;z-index:820;left:22px;right:22px;background:var(--surface);border:1px solid var(--line);border-radius:4px;box-shadow:var(--shadow);max-height:150px;overflow-y:auto}
mat-option{display:block;padding:7px 12px;font-size:12px;cursor:pointer}
mat-option:hover{background:var(--soft)}
.icon-save{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:4px;background:var(--accent);cursor:pointer;color:#fff}
.icon-save svg{width:16px;height:16px}
.reason-wrap{position:relative}
.mat-input-element{width:100%}
.toasts{position:fixed;left:18px;bottom:18px;z-index:900;display:flex;flex-direction:column;gap:8px}
.toast{display:flex;align-items:center;gap:12px;background:var(--surface);border:1px solid var(--line);border-left:3px solid var(--ok);border-radius:4px;padding:8px 12px;font-size:12px;box-shadow:var(--shadow)}
.toast.warn{border-left-color:var(--warn)}
.toast.bad{border-left-color:var(--bad)}
.toast button{padding:2px 9px;font-size:11px}
.briefing-text{font-size:13px;line-height:1.8;color:var(--muted)}
.signal-note{display:flex;gap:10px;background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:8px 10px;margin-bottom:6px;font-size:12px}
.signal-note time{color:var(--muted);font-size:11px;flex:none;margin-top:1px}
.sample-row{display:flex;align-items:center;gap:10px;background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:7px 10px;margin-bottom:6px}
.sample-row .grow{flex:1;font-family:ui-monospace,Consolas,monospace;font-size:12px}
.sig-controls{display:flex;gap:12px;align-items:center;margin-bottom:10px;flex-wrap:wrap}
.sig-controls label{display:flex;gap:7px;align-items:center;font-size:12px;color:var(--muted)}
.net-chip{display:inline-flex;align-items:center;gap:7px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:3px 11px;font-size:12px;color:var(--muted)}
.net-chip b{font-family:ui-monospace,Consolas,monospace;color:var(--ok)}
.net-chip.busy{border-color:var(--accent);color:var(--accent)}
.net-chip.busy b{color:var(--warn)}
general-panel iframe{width:100%;height:160px}
@media (min-width:1100px){body.has-hud .main{margin-right:392px}}
@media (max-width:1099px){.grid-2{grid-template-columns:1fr}}
@media (max-width:900px){
  .shell{grid-template-columns:1fr}
  .sidebar{position:static;max-height:none;border-right:0;border-bottom:1px solid var(--line)}
  .nav{flex-direction:row;flex-wrap:wrap}
  .nav-label{width:100%;margin:4px 8px}
  .main{padding:12px 12px 32px}
  .top-status .scripts-chip,.cust-login{display:none}
}
'''

HUD_JS = r'''/* Demo HUD: a top-right popup carrying the full scenario guide, fixture seeders,
   clipboard mirror, live event log and reset. Pages reserve right-hand space via
   body.has-hud so the panel never covers interactive content on desktop widths. */
(function () {
  'use strict';
  var buf = [], clips = [];

  window.__hudLog = function (msg, cls) {
    buf.push({ msg: String(msg), cls: cls || 'log', t: new Date().toLocaleTimeString() });
    if (buf.length > 200) buf.shift();
    renderLog();
  };
  window.__hudClipboard = function (text) {
    clips.unshift(String(text));
    if (clips.length > 3) clips.pop();
    renderClips();
  };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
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
  // Render a guide step, turning hotkey combos such as Alt+V into kbd chips.
  function renderStep(text) {
    var li = el('li');
    String(text).split(/((?:Alt|Ctrl|Shift|Meta)\+[A-Za-z0-9]+)/g).forEach(function (part) {
      if (/^(?:Alt|Ctrl|Shift|Meta)\+[A-Za-z0-9]+$/.test(part)) li.appendChild(el('kbd', null, part));
      else if (part) li.appendChild(document.createTextNode(part));
    });
    return li;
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
      '.hud-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 12px;',
      'background:#f4f5f7;border-bottom:1px solid #d8dce1;border-radius:6px 6px 0 0;font-weight:600}',
      '.hud-collapsed .hud-head{border-bottom:0;border-radius:6px}',
      '.hud-body{padding:10px 12px;overflow-y:auto}',
      '.hud-collapsed .hud-body{display:none}',
      '.hud-title{font-weight:600;font-size:13px;margin-bottom:2px}',
      '.hud-sub{margin:10px 0 4px;color:#697077;text-transform:uppercase;font-size:10px;letter-spacing:.05em}',
      '.hud-steps{margin:0 0 4px 18px;padding:0}',
      '.hud-steps li{margin-bottom:5px}',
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
      '.hud-note{margin-top:8px;color:#697077;font-size:10px}'
    ].join('');
    document.head.appendChild(s);
  }

  window.__hudInit = function (scenario) {
    injectCss();
    var old = document.getElementById('demo-hud');
    if (old) old.remove();
    document.body.classList.add('has-hud');

    var hud = el('div'); hud.id = 'demo-hud';
    var head = el('div', 'hud-head');
    head.appendChild(el('span', null, 'Demo HUD'));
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
    var steps = el('ol', 'hud-steps');
    steps.appendChild(renderStep('Click anywhere on the page once so hotkeys and clipboard access work.'));
    (scenario.steps || []).forEach(function (s) { steps.appendChild(renderStep(s)); });
    body.appendChild(steps);

    if (scenario.fixtures && window.FIXTURES) {
      body.appendChild(el('div', 'hud-sub', 'Seed clipboard (then paste into the target field)'));
      scenario.fixtures.forEach(function (f) {
        var b = el('button', 'hud-btn', f.label);
        b.onclick = function () {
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
    renderLog(); renderClips();
  };
})();
'''

CRM_INDEX = '''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Mock CRM - KYCScripts demo</title>
  <link rel="stylesheet" href="../base.css">
  <link rel="stylesheet" href="crm.css">
</head>
<body>
  <div class="topbar">
    <span class="brand">Mock CRM</span>
    <a href="#/queue">Queue</a>
    <a href="#/customer/900127">Customer</a>
    <a href="../index.html">Demo launcher</a>
    <span class="badge" id="scriptBadge"></span>
  </div>
  <div id="app"></div>
  <script src="../fixtures.js"></script>
  <script src="../hud.js"></script>
  <script src="../gm-shim.js"></script>
  <script src="components.js"></script>
  <script src="restriction.js"></script>
  <script src="../loader.js"></script>
  <script src="app.js"></script>
</body>
</html>
'''

LOGFRAME = '''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Log frame - Mock CRM</title>
  <link rel="stylesheet" href="../base.css">
  <link rel="stylesheet" href="crm.css">
</head>
<body class="frame">
  <div id="app"></div>
  <script src="../gm-shim.js"></script>
  <script src="components.js"></script>
  <script src="../loader.js"></script>
  <script>
    var keys = new URLSearchParams(location.search).get('scripts') || 'crossframe';
    window.MockCRM.buildAutologger(document.getElementById('app'), {
      flaky: true,
      onSaved: function () { parent.postMessage({ type: 'mock-case-saved' }, '*'); }
    });
    window.__loadDemoScripts('../../', keys);
  </script>
</body>
</html>
'''

REVIEWFRAME = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Review note frame - Mock CRM</title>
<link rel="stylesheet" href="../base.css">
<style>body{padding:10px;background:var(--surface)}</style>
</head>
<body>
<div class="add-review-note-params">
  <div class="label">Review notes - embedded iframe</div>
  <textarea rows="3" placeholder="Reached only by a deep DOM search that pierces iframes..."></textarea>
  <div class="hint">This textarea lives in a separate document. Standard querySelector cannot see it.</div>
</div>
</body>
</html>
'''

GENERALFRAME = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Session frame - Legacy Portal</title>
<link rel="stylesheet" href="../base.css">
<style>
  body{padding:10px;background:var(--surface)}
  .title{font-size:11px;color:var(--muted);margin-bottom:6px}
  .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px}
  .kv{display:block;border:1px solid var(--line);border-radius:4px;padding:6px 8px;margin:0}
  .kv b{display:block;font-size:10px;text-transform:uppercase;color:var(--muted)}
  .state{display:flex;align-items:center;gap:8px;font-size:11px;color:var(--muted)}
  .dot{width:8px;height:8px;border-radius:50%;background:var(--warn);flex:none}
  .dot.ok{background:var(--ok)}
</style>
</head>
<body>
<div class="title">Embedded session frame - own network activity</div>
<div class="grid" id="grid"></div>
<div class="state"><span class="dot spin" id="dot"></span><span id="state">bootstrapping - fetching session...</span></div>
<script src="../gm-shim.js"></script>
<script src="../loader.js"></script>
<script>
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var delay = params.get('delay') || '1200';
  // Load the userscript FIRST so its fetch/XHR instrumentation wraps this frame's network calls.
  window.__loadDemoScripts('../../', params.get('scripts') || 'tagautomation', function () {
    fetch('../api/session.json?delay=' + delay)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var grid = document.getElementById('grid');
        grid.innerHTML = '';
        [['Session', data.session], ['Reviewer', data.reviewer], ['Region', data.region]].forEach(function (pair) {
          var d = document.createElement('div');
          d.className = 'kv';
          d.innerHTML = '<b></b><span></span>';
          d.querySelector('b').textContent = pair[0];
          d.querySelector('span').textContent = pair[1];
          grid.appendChild(d);
        });
        document.getElementById('dot').className = 'dot ok';
        document.getElementById('state').textContent = 'session frame settled';
      })
      .catch(function () {
        document.getElementById('state').textContent = 'session fetch failed';
      });
  });
})();
</script>
</body>
</html>
'''

LAUNCH_STYLE = '''<style>
  :root{color-scheme:light;--bg:#f4f5f7;--surface:#fff;--line:#d8dce1;--soft:#e5e7eb;--text:#1c1e21;--muted:#697077;--accent:#2f6feb;}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--text);font:14px/1.45 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
  .wrap{max-width:1060px;margin:0 auto;padding:20px 18px 40px}
  h1{font-size:17px;font-weight:600;margin:0}
  .sub{font-size:12px;color:var(--muted);margin:2px 0 14px}
  section{margin-bottom:16px}
  h2{font-size:11px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;color:var(--muted);margin:0 0 6px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px}
  .card{display:flex;align-items:center;gap:10px;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:9px 12px;cursor:pointer}
  .card:hover{border-color:var(--accent)}
  .card h3{font-size:13px;font-weight:600;margin:0;flex:1;min-width:0}
  .keys{font-size:11px;color:var(--muted);white-space:nowrap}
  kbd{background:var(--soft);border:1px solid var(--line);border-radius:3px;padding:0 4px;font-size:11px}
  .launch{flex:none;background:var(--accent);color:#fff;border:0;border-radius:4px;padding:6px 14px;font-size:12px;font-weight:600;cursor:pointer;text-decoration:none}
  .launch:hover{background:#2558c4}
</style>'''

BO_STYLE = '''<link rel="stylesheet" href="../base.css">
<style>
  .topbar{display:flex;align-items:center;gap:12px;padding:10px 16px;background:var(--surface);border-bottom:1px solid var(--line)}
  .brand{font-weight:700}
  #scriptBadge{margin-left:auto}
  .wrap{max-width:760px;margin:24px auto;padding:0 20px 32px}
  .card{padding:20px}
  .eyebrow{font-size:10px;letter-spacing:.1em;text-transform:uppercase;margin-bottom:4px}
  h1{font-size:18px;margin:0 0 4px}
  .lede{color:var(--muted);margin:0 0 14px;font-size:12px}
  .url{font-family:ui-monospace,Consolas,monospace;font-size:12px;background:var(--bg);border:1px dashed var(--line);border-radius:4px;padding:10px 12px;word-break:break-all;margin-bottom:14px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
  .kv{display:block;background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:8px 10px;margin:0}
  .kv b{display:block;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-bottom:2px}
  .status{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--muted)}
  .dot{width:8px;height:8px;border-radius:50%;background:var(--ok);flex:none}
  .hint{margin-top:14px;font-size:12px;color:var(--muted);border-left:3px solid var(--accent);padding:6px 10px;background:var(--bg)}
  @media (min-width:1100px){body.has-hud .wrap{margin-right:392px}}
</style>'''

RX_BLOCK = """s.textContent = [
      '.rx-doc{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:4px;background:var(--bg);border:1px solid var(--line);margin-bottom:8px}',
      '.rx-doc .grow{flex:1;min-width:0}',
      '.rx-flag{background:#ffebe9;color:var(--bad);border:1px solid #ffc1bc;border-radius:4px;padding:1px 8px;font-size:11px;font-weight:600}',
      '.btn.danger{color:var(--bad);border-color:var(--bad)}',
      '.btn.danger:hover{background:#ffebe9;color:var(--bad)}',
      '.rx-scrim{position:fixed;inset:0;background:rgba(28,30,33,.35);z-index:6400}',
      '.rx-modal{position:fixed;z-index:6500;top:50%;left:50%;transform:translate(-50%,-50%);width:min(620px,94vw);max-height:88vh;overflow-y:auto;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:20px;box-shadow:var(--shadow)}',
      '.rx-modal h2{margin:0 0 4px;font-size:15px}',
      '.rx-sub{color:var(--muted);font-size:12px;margin-bottom:14px}',
      '.rx-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px;margin-bottom:12px}',
      '.rx-grid label{display:flex;flex-direction:column;gap:4px;font-size:11px;color:var(--muted)}',
      '.rx-modal select,.rx-modal textarea{width:100%}',
      '.rx-block{margin-bottom:12px}',
      '.rx-editable{min-height:62px;background:var(--surface);border:1px dashed #b6bdc6;border-radius:4px;padding:9px;white-space:pre-wrap;font:12px/1.5 ui-monospace,Consolas,monospace}',
      '.rx-editable:focus{outline:none;border-color:var(--accent)}',
      '.rx-check{display:flex;align-items:center;gap:9px;padding:8px 10px;background:var(--bg);border:1px solid var(--line);border-radius:4px;margin-bottom:10px;font-size:12px;cursor:pointer}',
      '.rx-check input{width:auto}',
      '.rx-modal iframe{width:100%;height:132px;margin-bottom:11px}',
      '.rx-actions{display:flex;gap:10px;align-items:center;margin-top:6px}',
      '.rx-success{position:fixed;z-index:6700;top:50%;left:50%;transform:translate(-50%,-50%);background:var(--surface);border:1px solid var(--ok);border-radius:6px;padding:22px;min-width:300px;text-align:center;box-shadow:var(--shadow)}',
      '.rx-success p{margin:0 0 14px;color:var(--ok);font-weight:600}',
      '.rx-note{font-size:11px;color:var(--muted);margin-top:10px}'
    """

# ---- replacement tail: idempotent main() + userscript flattening ----
import os, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
def R(p): return (ROOT / p).read_text(encoding='utf-8')
def W(p, c): (ROOT / p).write_text(c, encoding='utf-8')

# Backoffice style only; the base.css link is inserted conditionally in main().
BO_STYLE = '''<style>
  .topbar{display:flex;align-items:center;gap:12px;padding:10px 16px;background:var(--surface);border-bottom:1px solid var(--line)}
  .brand{font-weight:700}
  #scriptBadge{margin-left:auto}
  .wrap{max-width:760px;margin:24px auto;padding:0 20px 32px}
  .card{padding:20px}
  .eyebrow{font-size:10px;letter-spacing:.1em;text-transform:uppercase;margin-bottom:4px}
  h1{font-size:18px;margin:0 0 4px}
  .lede{color:var(--muted);margin:0 0 14px;font-size:12px}
  .url{font-family:ui-monospace,Consolas,monospace;font-size:12px;background:var(--bg);border:1px dashed var(--line);border-radius:4px;padding:10px 12px;word-break:break-all;margin-bottom:14px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
  .kv{display:block;background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:8px 10px;margin:0}
  .kv b{display:block;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-bottom:2px}
  .status{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--muted)}
  .dot{width:8px;height:8px;border-radius:50%;background:var(--ok);flex:none}
  .hint{margin-top:14px;font-size:12px;color:var(--muted);border-left:3px solid var(--accent);padding:6px 10px;background:var(--bg)}
  @media (min-width:1100px){body.has-hud .wrap{margin-right:392px}}
</style>'''

DELEGATION = '''<script>
// Whole card is a click target; the Open button/link inside still works on its own.
document.addEventListener('click', function (e) {
  var card = e.target.closest('.card');
  if (!card || e.target.closest('.launch')) return;
  var launch = card.querySelector('.launch');
  if (launch) launch.click();
});
</script>'''

SANCTION_NEW = '''GM_addStyle(`
        #sanctions-ui-container {
            position: fixed; bottom: 20px; right: 20px; width: 420px;
            background: #fff; border: 1px solid #d8dce1;
            border-radius: 6px; color: #1c1e21;
            font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            z-index: 999999; box-shadow: 0 4px 14px rgba(28,30,33,.14);
            display: none; flex-direction: column; font-size: 13px;
        }
        #sanctions-ui-header {
            background: #f4f5f7; padding: 10px; border-bottom: 1px solid #d8dce1;
            border-radius: 6px 6px 0 0; display: flex; justify-content: space-between;
            align-items: center; font-weight: 600;
        }
        #sanctions-ui-body { padding: 15px; display: flex; flex-direction: column; gap: 10px; max-height: 75vh; overflow-y: auto; }
        .form-group { display: flex; flex-direction: column; }
        .form-group label { margin-bottom: 3px; font-size: 11px; text-transform: uppercase; color: #697077; }
        .input-field {
            background: #fff; border: 1px solid #b6bdc6; color: #1c1e21;
            padding: 6px 9px; border-radius: 4px; outline: none; font-family: ui-monospace, Consolas, monospace;
        }
        .input-field:focus { border-color: #2f6feb; }
        .btn-primary {
            background: #2f6feb; color: #fff; border: 1px solid #2f6feb;
            padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: 600;
        }
        .btn-primary:hover { background: #2558c4; border-color: #2558c4; color: #fff; }
    `)'''

NOTE_PAIRS = [
 ("backgroundColor: 'rgba(10, 15, 20, 0.8)', backdropFilter: 'blur(5px)',", "backgroundColor: 'rgba(28, 30, 33, 0.35)', backdropFilter: 'none',"),
 ("backgroundColor: '#1e2227', color: '#abb2bf', padding: '24px', borderRadius: '12px',", "backgroundColor: '#fff', color: '#1c1e21', padding: '24px', borderRadius: '6px', border: '1px solid #d8dce1',"),
 ("width: '600px', maxWidth: '90%', boxShadow: '0 10px 30px rgba(0,0,0,0.5)',", "width: '600px', maxWidth: '90%', boxShadow: '0 4px 14px rgba(28,30,33,.14)',"),
 ("Object.assign(title.style, { margin: '0', color: '#61afef', fontSize: '18px', fontWeight: '600' });", "Object.assign(title.style, { margin: '0', color: '#1c1e21', fontSize: '18px', fontWeight: '600' });"),
 ("width: '100%', height: '220px', backgroundColor: '#282c34', color: '#e5c07b',", "width: '100%', height: '220px', backgroundColor: '#fff', color: '#1c1e21',"),
 ("border: '1px solid #3e4451', borderRadius: '6px', padding: '12px', boxSizing: 'border-box',", "border: '1px solid #b6bdc6', borderRadius: '4px', padding: '12px', boxSizing: 'border-box',"),
 ('fontFamily: \'"Fira Code", monospace\', fontSize: \'13px\', resize: \'vertical\', outline: \'none\'', "fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '13px', resize: 'vertical', outline: 'none'"),
 ("padding: '8px 16px', cursor: 'pointer', backgroundColor: bg, color: color,\n            border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: 'bold', transition: 'opacity 0.2s'", "padding: '6px 12px', cursor: 'pointer', backgroundColor: bg, color: color,\n            border: '1px solid #b6bdc6', borderRadius: '4px', fontSize: '13px', fontWeight: '600', transition: 'opacity 0.2s'"),
 ("const closeBtn = createButton('Close', '#4b5263', '#fff');", "const closeBtn = createButton('Close', '#fff', '#1c1e21');"),
 ("const copyBtn = createButton('Synthesize & Copy', '#98c379', '#282c34');", "const copyBtn = createButton('Synthesize & Copy', '#2f6feb', '#fff');\n        copyBtn.style.borderColor = '#2f6feb';"),
 ("btn.style.backgroundColor = '#61afef';", "btn.style.backgroundColor = '#1a7f37';"),
]

HL_PAIRS = [
 ("const defaultStyle = 'background-color: #ff0000 !important; color: #ffffff !important; font-weight: 900 !important; padding: 2px 6px !important; border-radius: 4px !important; box-shadow: 0 0 8px rgba(255,0,0,0.8) !important; text-transform: uppercase;';",
  "const defaultStyle = 'background-color: #ffebe9 !important; color: #cf222e !important; font-weight: 600 !important; padding: 1px 5px !important; border: 1px solid #ffc1bc !important; border-radius: 3px !important;';"),
 ("'PENDING MANUAL REVIEW': 'background-color: #ffcc00 !important; color: #000000 !important; font-weight: 900 !important; padding: 2px 6px !important; border-radius: 4px !important; box-shadow: 0 0 8px rgba(255,204,0,0.8) !important; text-transform: uppercase;',",
  "'PENDING MANUAL REVIEW': 'background-color: #fff8c5 !important; color: #9a6700 !important; font-weight: 600 !important; padding: 1px 5px !important; border: 1px solid #eed888 !important; border-radius: 3px !important;',"),
 ("'VERIFIED NOT APPROVED': 'background-color: #00e676 !important; color: #000000 !important; font-weight: 900 !important; padding: 2px 6px !important; border-radius: 4px !important; box-shadow: 0 0 8px rgba(0,230,118,0.8) !important; text-transform: uppercase;'",
  "'VERIFIED NOT APPROVED': 'background-color: #dafbe1 !important; color: #1a7f37 !important; font-weight: 600 !important; padding: 1px 5px !important; border: 1px solid #aceebb !important; border-radius: 3px !important;'"),
]

def flatten_userscripts():
    sp = 'Context-Aware Sanctions Extraction & Template Generator.js'
    c = R(sp)
    c = re.sub(r'GM_addStyle\(`[\s\S]*?`\)', lambda m: SANCTION_NEW, c, count=1)
    c = c.replace('style="cursor:pointer;color:#ff3366;"', 'style="cursor:pointer;color:#697077;"')
    c = c.replace('Terminal :: Sanctions Autologger v2', 'Sanctions Autologger')
    W(sp, c)
    c = R('Compliance Note.js')
    for a, b in NOTE_PAIRS: c = c.replace(a, b)
    W('Compliance Note.js', c)
    c = R('Important text highlighter.js')
    for a, b in HL_PAIRS: c = c.replace(a, b)
    W('Important text highlighter.js', c)
    W('Context multi tool.js', R('Context multi tool.js').replace(
        "selectedReq.style.backgroundColor = '#d4edda';", "selectedReq.style.backgroundColor = '#dafbe1';"))

def main():
    os.chdir(ROOT)
    assert (ROOT / 'demo' / 'loader.js').exists(), 'run from the KYCScripts repo (tools/visual_pass.py)'

    # 1. Shared theme + layout stylesheets + redesigned HUD + plain pages (always overwrite)
    W('demo/base.css', BASE_CSS)
    W('demo/crm/crm.css', CRM_CSS)
    W('demo/portal/portal.css', PORTAL_CSS)
    W('demo/hud.js', HUD_JS)
    W('demo/crm/index.html', CRM_INDEX)
    W('demo/crm/logframe.html', LOGFRAME)
    W('demo/crm/reviewframe.html', REVIEWFRAME)
    W('demo/portal/generalframe.html', GENERALFRAME)

    # 2. Delete the conflicting override layers (if still present)
    for p in ('demo/theme.css', 'demo/simple.css', 'demo/theme.js'):
        (ROOT / p).unlink(missing_ok=True)

    # 3. Loader: strip the theme-injection IIFE only if it is still there.
    #    The real loader IIFE is the one that opens with 'use strict'; find it directly
    #    instead of counting parentheses, so this works on any prior state.
    c = R('demo/loader.js')
    i = c.find("(function () {\n  'use strict';")
    if i > 0: c = c[i:]
    W('demo/loader.js', c)

    # 4. CRM app: drop the hardcoded dark iframe border (no-op if already gone)
    W('demo/crm/app.js', re.sub(r"\n\s*f\.style\.border = '1px solid #22304a';", '', R('demo/crm/app.js')))

    # 5. Template <style> blocks live in portal.css now (no-op if already removed)
    for p in ('demo/portal/templates.js', 'demo/portal/general.js'):
        W(p, re.sub(r'<style>[\s\S]*?</style>\n?', '', R(p)))

    # 6. No emojis: strip menu pictographs + workflow triangle, ASCII arrows
    c = R('demo/portal/templates.js')
    for a, b in [('\U0001F4B3 Payment methods', 'Payment methods'),
                 ('\U0001F4DD Note composer', 'Note composer'),
                 ('\u2705 Requirements', 'Requirements')]:
        c = c.replace(a, b)
    c = c.replace('\u25b6 ', '').replace('\u2192', '->')
    W('demo/portal/templates.js', c)
    c = R('demo/portal/app.js').replace('\u2192', '->')
    for old in ['The rules modal is the Compliance Tag Automation target \u2014 network-idle instrumentation arrives in pass 4.',
                'The rules modal is the Compliance Tag Automation target - network-idle instrumentation arrives in pass 4.']:
        c = c.replace(old, 'The rules modal is the Compliance Tag Automation target: Add rule, pick a reason, save.')
    W('demo/portal/app.js', c)

    # 7. Restriction modal: plain light styles (markers are stable across states)
    c = R('demo/crm/restriction.js')
    s = c.index("s.textContent = ["); e = c.index("].join('');", s)
    W('demo/crm/restriction.js', c[:s] + RX_BLOCK + c[e:])

    # 8. Portal shell: strip decoration, ensure base.css is linked (idempotent)
    c = R('demo/portal/index.html')
    c = c.replace('<link rel="stylesheet" href="portal.css">\n<link rel="stylesheet" href="../theme.css">',
                  '<link rel="stylesheet" href="../base.css">\n<link rel="stylesheet" href="portal.css">')
    c = c.replace('<link rel="stylesheet" href="../theme.css">\n', '')
    if 'href="../base.css"' not in c:
        c = c.replace('<link rel="stylesheet" href="portal.css">',
                      '<link rel="stylesheet" href="../base.css">\n<link rel="stylesheet" href="portal.css">')
    c = c.replace('<div class="aurora" aria-hidden="true"></div>\n', '').replace('<div class="grain" aria-hidden="true"></div>\n', '')
    c = re.sub(r'  <div class="boot-mark">[\s\S]*?</div>\n', '', c)
    c = re.sub(r'  <div class="boot-bar"><span></span></div>\n', '', c)
    c = re.sub(r'\s*<svg[\s\S]*?</svg>', '', c)
    assert "'app.js', 'templates.js', 'general.js'" in c, 'boot chain must stay intact'
    W('demo/portal/index.html', c)

    # 9. Launcher: normal flow, full titles, whole-card click target (insert once)
    c = R('demo/index.html')
    c = re.sub(r'<style>[\s\S]*?</style>', LAUNCH_STYLE, c, count=1)
    c = re.sub(r'[\ufe00-\ufe0f]', '', c).replace('<div class="groups">', '<div>')
    if 'Whole card is a click target' not in c:
        c = c.replace('</body>', DELEGATION + '\n</body>')
    assert c.count('class="launch') == 18, '18 launch targets must survive'
    W('demo/index.html', c)

    # 10. Backoffice: plain card, base.css linked once (idempotent)
    c = R('demo/backoffice/index.html')
    c = re.sub(r'<style>[\s\S]*?</style>', BO_STYLE, c, count=1)
    c = c.replace('<link rel="stylesheet" href="../theme.css">\n', '').replace('<div class="aurora" aria-hidden="true"></div>\n', '')
    if 'href="../base.css"' not in c:
        c = c.replace('<style>', '<link rel="stylesheet" href="../base.css">\n<style>', 1)
    W('demo/backoffice/index.html', c)

    # 11. Flatten the userscript-injected panels to the same palette
    flatten_userscripts()

    # 12. Housekeeping
    gi = R('.gitignore')
    if '_site' not in gi: W('.gitignore', gi.rstrip('\n') + '\n_site/\n')
    r = R('README.md')
    line = '\u2502   \u251c\u2500\u2500 index.html              # scenario launcher (18 cards)'
    if line in r and 'base.css' not in r:
        W('README.md', r.replace(line, line + '\n\u2502   \u251c\u2500\u2500 base.css                # shared plain theme: tokens + primitives'))

    # 13. Sanity checks
    for p in ('demo/base.css', 'demo/crm/crm.css', 'demo/portal/portal.css'):
        c = R(p); assert c.count('{') == c.count('}'), 'unbalanced braces: ' + p
    emoji = re.compile('[\U0001F000-\U0001FAFF\U00002600-\U000027BF\U0000FE00-\U0000FE0F\U000025A0-\U000025FF]')
    for root, dirs, files in os.walk(ROOT / 'demo'):
        dirs[:] = [d for d in dirs if d != 'vendor']
        for f in files:
            if f.endswith(('.html', '.js', '.css')):
                c = (Path(root) / f).read_text(encoding='utf-8')
                assert not re.search(r'theme\.css|theme\.js|simple\.css|simple\.js', c), 'dangling reference in ' + f
                assert not emoji.search(c), 'emoji codepoint in ' + f
    print('Visual pass applied (idempotent). Next: node tools/verify_install.js && npx playwright test')

if __name__ == '__main__':
    main()