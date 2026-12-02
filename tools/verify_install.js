#!/usr/bin/env node
/* Verifies that the demo environment has been fully and correctly applied to the repo.
 * Usage: node tools/verify_install.js   (exit 0 = complete, 1 = missing/broken) */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let passed = 0, failed = 0, warned = 0;
const ok = m => { passed++; console.log('  \u2713 ' + m); };
const bad = m => { failed++; console.log('  \u2717 ' + m); };
const note = m => { warned++; console.log('  ! ' + m); };
const has = rel => fs.existsSync(path.join(ROOT, rel));
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const section = t => console.log('\n' + t);

const REQUIRED = [
  'Important text highlighter.js',
  'ID extract and redirect.js',
  'README.md',
  'package.json',
  'playwright.config.js',
  '.gitignore',
  '.github/workflows/pages.yml',
  'tools/add_demo_matches.py',
  'tools/serve.js',
  'tools/verify_install.js',
  'tests/demo.spec.js',
  'docs/INTEGRATION.md',
  'docs/STATUS.md',
  'demo/index.html',
  'demo/gm-shim.js',
  'demo/hud.js',
  'demo/fixtures.js',
  'demo/loader.js',
  'demo/sw.js',
  'demo/api/profile.json',
  'demo/api/rules.json',
  'demo/api/rule-options.json',
  'demo/api/session.json',
  'demo/crm/index.html',
  'demo/crm/app.js',
  'demo/crm/crm.css',
  'demo/crm/components.js',
  'demo/crm/logframe.html',
  'demo/crm/restriction.js',
  'demo/crm/reviewframe.html',
  'demo/portal/index.html',
  'demo/portal/app.js',
  'demo/portal/templates.js',
  'demo/portal/portal.css',
  'demo/portal/general.js',
  'demo/portal/generalframe.html',
  'demo/portal/vendor/README.md',
  'demo/backoffice/index.html'
];

section('1. Required files');
const missing = REQUIRED.filter(f => !has(f));
if (missing.length) { missing.forEach(f => bad('missing ' + f)); }
else { ok('all ' + REQUIRED.length + ' required files present'); }

section('2. Loader map resolves to real userscripts');
if (has('demo/loader.js')) {
  const src = read('demo/loader.js');
  const block = src.slice(src.indexOf('var MAP'), src.indexOf('};', src.indexOf('var MAP')));
  const entries = [...block.matchAll(/(\w+):\s*'([^']+)'/g)];
  if (entries.length !== 18) { bad('loader MAP has ' + entries.length + ' keys, expected 18'); }
  else { ok('loader MAP has 18 keys'); }
  let broken = 0;
  entries.forEach(([, key, enc]) => {
    const file = decodeURIComponent(enc);
    if (!has(file)) { bad('key "' + key + '" -> missing script "' + file + '"'); broken++; }
  });
  if (!broken) { ok('every key resolves to an existing repo script'); }
} else { bad('demo/loader.js absent — cannot check map'); }

section('3. Launcher links target real pages');
if (has('demo/index.html')) {
  const src = read('demo/index.html');
  const targets = new Set();
  [...src.matchAll(/href="([^"#?]+)[^"]*"/g)].forEach(m => targets.add(m[1]));
  [...src.matchAll(/openScenario\('([^'#?]+)[^']*'/g)].forEach(m => targets.add(m[1]));
  let broken = 0;
  targets.forEach(t => {
    if (/^https?:/.test(t)) { return; }
    const rel = path.join('demo', t);
    if (!has(rel)) { bad('launcher link -> missing ' + rel); broken++; }
  });
  if (!broken) { ok('all ' + targets.size + ' launcher targets exist'); }
  const cards = (src.match(/class="launch/g) || []).length;
  if (cards !== 18) { bad('launcher has ' + cards + ' scenario cards, expected 18'); }
  else { ok('launcher exposes 18 scenario cards'); }
  if (/Coming next/.test(src)) { bad('launcher still contains the obsolete "Coming next" section'); }
  else { ok('no stale "Coming next" section'); }
} else { bad('demo/index.html absent'); }

section('4. Userscript fixes applied');
if (has('Important text highlighter.js')) {
  const s = read('Important text highlighter.js');
  if (s.indexOf("'\\\\b('") !== -1) { ok('highlighter: word boundaries restored'); }
  else { bad('highlighter: \\b boundaries still missing'); }
  if (/regex\.lastIndex = 0;\s*\n\s*if \(regex\.test/.test(s)) { ok('highlighter: lastIndex reset before test'); }
  else { note('highlighter: lastIndex reset not found — matches may be skipped across nodes'); }
}
if (has('ID extract and redirect.js')) {
  const s = read('ID extract and redirect.js');
  if (s.indexOf('../portal/index.html') !== -1) { ok('redirector: portal base URL points at the demo'); }
  else { bad('redirector: still points at internal-portal.company.local'); }
}

section('5. Boot chains and wiring');
function contains(rel, needle, label) {
  if (!has(rel)) { bad(rel + ' absent'); return; }
  if (read(rel).indexOf(needle) !== -1) { ok(label); } else { bad(label + ' — NOT wired'); }
}
contains('demo/portal/index.html', "'app.js', 'templates.js', 'general.js'", 'portal boot chain loads app -> templates -> general');
contains('demo/portal/general.js', "$templateCache.put('tpl-general'", 'general.js overrides the general template');
contains('demo/portal/general.js', "register('../sw.js'", 'general.js registers the latency service worker');
contains('demo/portal/app.js', 'signals', 'portal app defines the risk-signals surface');
contains('demo/portal/templates.js', 'tpl-signals', 'portal templates include the signals view');
contains('demo/crm/index.html', 'restriction.js', 'CRM page loads restriction.js');
contains('demo/crm/app.js', 'MockRestriction.build', 'CRM router builds the customer/restriction route');
contains('demo/crm/restriction.js', 'attachShadow', 'restriction modal uses an open Shadow DOM');
contains('demo/crm/restriction.js', 'reviewframe.html', 'restriction modal embeds the review iframe');
contains('demo/sw.js', "indexOf('/api/')", 'service worker intercepts /api/ requests');

section('6. API fixtures parse');
['profile', 'rules', 'rule-options', 'session'].forEach(n => {
  const rel = 'demo/api/' + n + '.json';
  if (!has(rel)) { bad(rel + ' absent'); return; }
  try { JSON.parse(read(rel)); ok(rel + ' valid'); }
  catch (e) { bad(rel + ' invalid JSON: ' + e.message); }
});

section('7. Tampermonkey @match patch state');
const scripts = fs.readdirSync(ROOT).filter(f => f.endsWith('.js') && f !== 'playwright.config.js');
const userscripts = scripts.filter(f => read(f).indexOf('==UserScript==') !== -1);
const patched = userscripts.filter(f => read(f).indexOf('*://localhost:8080/*') !== -1);
if (userscripts.length !== 18) { note('found ' + userscripts.length + ' userscripts at repo root, expected 18'); }
if (patched.length === userscripts.length && userscripts.length > 0) {
  ok('all ' + patched.length + ' userscripts carry localhost @match lines');
} else {
  note((userscripts.length - patched.length) + ' userscript(s) unpatched — run: python tools/add_demo_matches.py');
  note('(only required for real Tampermonkey mode; the zero-install demo ignores @match)');
}

section('8. Optional assets');
if (has('demo/portal/vendor/angular.min.js')) { ok('AngularJS vendored — portal works offline'); }
else { note('AngularJS not vendored — portal needs CDN on first load (see demo/portal/vendor/README.md)'); }
if (has('docs/media')) { ok('docs/media present'); }
else { note('no docs/media — record clips from test-results/ and embed them in the README'); }
if (has('node_modules')) { ok('dependencies installed'); }
else { note('dependencies not installed — run: npm install && npx playwright install chromium'); }
if (has('.gitignore')) {
  const gi = read('.gitignore');
  ['node_modules', 'test-results', 'playwright-report'].forEach(p => {
    if (gi.indexOf(p) !== -1) { ok('.gitignore excludes ' + p); }
    else { bad('.gitignore does not exclude ' + p); }
  });
}

console.log('\n' + '-'.repeat(52));
console.log('  ' + passed + ' passed   ' + failed + ' failed   ' + warned + ' optional');
if (failed) {
  console.log('\n  Integration incomplete. Resolve every \u2717 above, then re-run.');
  process.exit(1);
}
console.log('\n  Tree is complete. Next: node tools/serve.js  ->  http://localhost:8080/demo/');
process.exit(0);