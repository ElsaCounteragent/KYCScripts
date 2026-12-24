#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
apply_hud_fixes.py - KYCScripts demo HUD improvements (no git-apply needed).

Save this file in the repo root (next to package.json) and run:
    python apply_hud_fixes.py

Edits 7 files in place. Safe to re-run: already-applied edits are skipped.
Nothing is written unless every edit matches exactly once. Works with both
LF and CRLF checkouts. Afterwards you can delete this file and the .patch file.
"""
import pathlib
import sys

EDITS = [
  ('demo/hud.js',
   '/* Demo HUD: top-right popup. The guide ticks each step automatically as the\n   human completes it (page click, hotkey, prompt, fixture, clipboard, back, nav).\n   Informational steps render as plain notes. Fixture seeders, clipboard mirror,\n   live event log and reset sit below the guide. */',
   '/* Demo HUD: top-right popup. The guide ticks each step automatically as the\n   human completes it (page click, hotkey, prompt, fixture, clipboard, back, nav).\n   Informational steps render as plain notes. Fixture seeders, clipboard mirror\n   and reset scroll in the guide area; the event log is pinned to the bottom at\n   a fixed, generous height. The active scenario is named in the HUD title bar,\n   a page-top banner and the tab title (shared pages, one live demo per tab). */'),
  ('demo/hud.js',
   '  var checks = [], done = [], lis = [], progressEl = null, actionable = 0;\n',
   '  var checks = [], done = [], lis = [], progressEl = null, actionable = 0;\n  var baseTitle = null;\n'),
  ('demo/hud.js',
   'buf.slice(-60)',
   'buf.slice(-100)'),
  ('demo/hud.js',
   "    'Note composer': [null, K('Alt+W', 'Alt+S'), K('Alt+E'), null, CL],\n",
   "    'Note composer': [null, K('Alt+W', 'Alt+S'), K('Alt+E'), null, CL],\n    'AngularJS Scope Bridge': [K('Alt+W', 'Alt+S'), null, null, CL],\n    'Sanctions Autofill': [K('Alt+E'), F, null, CL],\n"),
  ('demo/hud.js',
   '  function matches(c, e) {',
   "  function triggersFor(title) {\n    if (title === 'Profile overview' || title === 'General info') return ['manual'];\n    var map = CHECKS[title] || [];\n    for (var i = 0; i < map.length; i++) {\n      if (map[i] && map[i].t === 'key') return map[i].k.slice();\n    }\n    return ['auto'];\n  }\n  function matches(c, e) {"),
  ('demo/hud.js',
   "      '.hud-head{display:flex;align-items:center;gap:8px;padding:7px 12px;background:#f4f5f7;',\n      'border-bottom:1px solid #d8dce1;border-radius:6px 6px 0 0;font-weight:600}',\n",
   "      '.hud-head{padding:7px 12px;background:#f4f5f7;border-bottom:1px solid #d8dce1;border-radius:6px 6px 0 0}',\n      '.hud-head-row{display:flex;align-items:center;gap:8px;font-weight:600}',\n      '.hud-scenario{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px}',\n      '.hud-scenario-name{font-weight:700;font-size:12.5px}',\n      '.hud-scenario kbd{background:#fff;border:1px solid #b6c8ef;border-radius:3px;padding:0 5px;font-size:11px}',\n      '.hud-trigger{background:#e8f0fe;border:1px solid #b6c8ef;color:#2f6feb;border-radius:10px;',\n      'padding:0 8px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}',\n"),
  ('demo/hud.js',
   "      '.hud-body{padding:10px 12px;overflow-y:auto}',\n",
   "      '.hud-body{display:flex;flex-direction:column;min-height:0;overflow:hidden}',\n      '.hud-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;padding:10px 12px 6px}',\n      '.hud-scroll .hud-sub:first-child{margin-top:0}',\n      '.hud-logwrap{flex:none;padding:6px 12px 10px;border-top:1px solid #d8dce1}',\n      '.hud-logwrap .hud-sub{margin-top:2px}',\n"),
  ('demo/hud.js',
   "      '.hud-title{font-weight:600;font-size:13px;margin-bottom:2px}',\n",
   None),
  ('demo/hud.js',
   "      '#hud-log{max-height:150px;overflow-y:auto;background:#f4f5f7;border:1px solid #d8dce1;',",
   "      '#hud-log{height:300px;max-height:38vh;overflow-y:auto;background:#f4f5f7;border:1px solid #d8dce1;',"),
  ('demo/hud.js',
   "      '.hud-note{margin-top:8px;color:#697077;font-size:10px}'\n",
   '      \'.hud-note{margin-top:8px;color:#697077;font-size:10px}\',\n      \'#demo-scenario-banner{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 14px;\',\n      \'background:#e8f0fe;border-bottom:1px solid #c7d7f7;color:#1c1e21;\',\n      \'font:12px/1.45 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}\',\n      \'#demo-scenario-banner .banner-kicker{background:#2f6feb;color:#fff;border-radius:3px;padding:1px 7px;\',\n      \'font-size:10px;font-weight:700;letter-spacing:.06em}\',\n      \'#demo-scenario-banner .banner-title{font-size:13px}\',\n      \'#demo-scenario-banner kbd{background:#fff;border:1px solid #b6c8ef;border-radius:3px;padding:0 5px;font-size:11px}\',\n      \'#demo-scenario-banner .banner-tag{background:#fff;border:1px solid #b6c8ef;border-radius:10px;\',\n      \'padding:0 8px;font-size:11px;color:#2f6feb;font-weight:600}\',\n      \'#demo-scenario-banner .banner-note{color:#697077;font-size:11px}\'\n'),
  ('demo/hud.js',
   '  window.__hudInit = function (scenario) {',
   "  function renderBanner(title, triggers) {\n    var old = document.getElementById('demo-scenario-banner');\n    if (old) old.remove();\n    var b = el('div'); b.id = 'demo-scenario-banner';\n    b.appendChild(el('span', 'banner-kicker', 'ACTIVE SCENARIO'));\n    b.appendChild(el('strong', 'banner-title', title));\n    triggers.forEach(function (t) {\n      if (/^(?:Alt|Ctrl|Shift|Meta)\\+/.test(t)) b.appendChild(el('kbd', null, t));\n      else b.appendChild(el('span', 'banner-tag', t));\n    });\n    b.appendChild(el('span', 'banner-note',\n      'Shared demo page: other scenarios reuse this layout, but only the active demo above is loaded on this tab.'));\n    document.body.insertBefore(b, document.body.firstChild);\n  }\n\n  window.__hudInit = function (scenario) {"),
  ('demo/hud.js',
   "    var hud = el('div'); hud.id = 'demo-hud';\n    var head = el('div', 'hud-head');\n    head.appendChild(el('span', null, 'Demo HUD'));\n    progressEl = el('span', 'hud-progress', '');\n    head.appendChild(progressEl);",
   "    var title = String(scenario.title || 'Mock CRM').replace(/\\s*\\[[^\\]]*\\]\\s*$/, '');\n    var triggers = triggersFor(title);\n\n    var hud = el('div'); hud.id = 'demo-hud';\n    var head = el('div', 'hud-head');\n    var headRow = el('div', 'hud-head-row');\n    headRow.appendChild(el('span', null, 'Demo HUD'));\n    progressEl = el('span', 'hud-progress', '');\n    headRow.appendChild(progressEl);"),
  ('demo/hud.js',
   "    head.appendChild(toggle);\n\n    var body = el('div', 'hud-body');\n    var title = String(scenario.title || 'Mock CRM').replace(/\\s*\\[[^\\]]*\\]\\s*$/, '');\n    body.appendChild(el('div', 'hud-title', title));\n    body.appendChild(el('div', 'hud-sub', 'How to test this scenario'));",
   "    headRow.appendChild(toggle);\n    head.appendChild(headRow);\n    var scRow = el('div', 'hud-scenario');\n    scRow.appendChild(el('span', 'hud-scenario-name', title));\n    triggers.forEach(function (t) {\n      if (/^(?:Alt|Ctrl|Shift|Meta)\\+/.test(t)) scRow.appendChild(el('kbd', null, t));\n      else scRow.appendChild(el('span', 'hud-trigger', t));\n    });\n    head.appendChild(scRow);\n\n    var body = el('div', 'hud-body');\n    var scroll = el('div', 'hud-scroll');\n    scroll.appendChild(el('div', 'hud-sub', 'How to test this scenario'));"),
  ('demo/hud.js',
   '    body.appendChild(list);\n    updateProgress();',
   '    scroll.appendChild(list);\n    updateProgress();'),
  ('demo/hud.js',
   "      body.appendChild(el('div', 'hud-sub', 'Seed clipboard (then paste into the target field)'));",
   "      scroll.appendChild(el('div', 'hud-sub', 'Seed clipboard (then paste into the target field)'));"),
  ('demo/hud.js',
   '        body.appendChild(b);',
   '        scroll.appendChild(b);'),
  ('demo/hud.js',
   "    body.appendChild(el('div', 'hud-sub', 'Clipboard mirror (last 3 writes)'));\n    var clipsBox = el('div'); clipsBox.id = 'hud-clips'; body.appendChild(clipsBox);\n    body.appendChild(el('div', 'hud-sub', 'Event log'));\n    var logBox = el('div'); logBox.id = 'hud-log'; body.appendChild(logBox);",
   "    scroll.appendChild(el('div', 'hud-sub', 'Clipboard mirror (last 3 writes)'));\n    var clipsBox = el('div'); clipsBox.id = 'hud-clips'; scroll.appendChild(clipsBox);"),
  ('demo/hud.js',
   '      sessionStorage.clear();\n      location.reload();',
   '      sessionStorage.clear();\n      window.onbeforeunload = null;\n      location.reload();'),
  ('demo/hud.js',
   "    body.appendChild(reset);\n    body.appendChild(el('div', 'hud-note',\n      'Run one scenario tab at a time: GM storage is shared across tabs, exactly like Tampermonkey.'));\n\n    hud.appendChild(head); hud.appendChild(body);\n    document.body.appendChild(hud);\n    window.__hudEmit = tick;\n    renderLog(); renderClips();",
   "    scroll.appendChild(reset);\n    scroll.appendChild(el('div', 'hud-note',\n      'Run one scenario tab at a time: GM storage is shared across tabs, exactly like Tampermonkey.'));\n\n    var logwrap = el('div', 'hud-logwrap');\n    logwrap.appendChild(el('div', 'hud-sub', 'Event log'));\n    var logBox = el('div'); logBox.id = 'hud-log'; logBox.setAttribute('role', 'log');\n    logwrap.appendChild(logBox);\n\n    body.appendChild(scroll); body.appendChild(logwrap);\n    hud.appendChild(head); hud.appendChild(body);\n    document.body.appendChild(hud);\n\n    renderBanner(title, triggers);\n    if (baseTitle === null) baseTitle = document.title;\n    document.title = title + ' \\u2014 ' + baseTitle;\n\n    window.__hudEmit = tick;\n    renderLog(); renderClips();"),
  ('demo/portal/app.js',
   "        fixtures: [{ key: 'bridgeInput', label: 'Bridge input sample' }, { key: 'sanctionsLow', label: 'Sanctions Low' },\n                   { key: 'sanctionsHigh', label: 'Sanctions High' }, { key: 'falsePositive', label: 'False positive' }] },",
   '        fixtures: [{ key: \'bridgeInput\', label: \'Bridge input sample\' }, { key: \'sanctionsLow\', label: \'Sanctions Low\' },\n                   { key: \'sanctionsHigh\', label: \'Sanctions High\' }, { key: \'falsePositive\', label: \'False positive\' }] },\n      scopebridge: { title: \'AngularJS Scope Bridge\', steps: [\n        \'Press Alt+W: paste the bridge sample into the first prompt, then a reference ID (e.g. 555123). Alt+S skips the first prompt.\',\n        \'Four cascading dropdowns are set through the real AngularJS scope ($eval + $apply + ng-change).\',\n        \'Dependent options render only after a genuine digest — raise Cascade latency in the Demo bench to watch the poll loop.\',\n        \'Subject + Description are filled and the generated template lands in the clipboard mirror.\'],\n        fixtures: [{ key: \'bridgeInput\', label: \'Bridge input sample\' }] },\n      sanctionsfill: { title: \'Sanctions Autofill\', steps: [\n        \'Seed a sanctions fixture below (or copy your own text), then press Alt+E and allow the clipboard read.\',\n        \'Region + indication are extracted with the context-window engine — distant keywords are ignored.\',\n        \'The cascading dropdowns bridge through the scope; Subject + Description fill after real digests.\',\n        \'The compiled template is copied — check the clipboard mirror.\'],\n        fixtures: [{ key: \'sanctionsLow\', label: \'Sanctions Low\' }, { key: \'sanctionsHigh\', label: \'Sanctions High\' },\n                   { key: \'falsePositive\', label: \'False positive\' }] },\n      tagautomation: { title: \'Compliance Tag Automation\', steps: [\n        \'Press Alt+C on the overview page.\',\n        \'The script routes itself to General info and waits for true network idle across the page AND its embedded session frame.\',\n        \'The compliance rules modal opens; its own background APIs must settle before the script continues.\',\n        \'The reason option is portaled to <body> and clicked with a full mouse sequence; the rule is saved.\',\n        \'The new "Periodic review" rule appears in the compliance rules list.\'], fixtures: [] },'),
  ('demo/portal/app.js',
   "      var key = params.get('scenario') || TAB_SCENARIO[r.tab] || 'overview';\n      var sc = SCENARIOS[key] || SCENARIOS[TAB_SCENARIO[r.tab]] || SCENARIOS.overview;",
   "      var key = params.get('scenario') || TAB_SCENARIO[r.tab] || 'overview';\n      if (key === 'notes') {\n        // The notes page is shared: name the scenario after the script actually loaded.\n        var firstKey = ctrl.scriptKeys.split(',')[0].trim();\n        key = firstKey === 'sanctionsfill' ? 'sanctionsfill' : 'scopebridge';\n      }\n      var sc = SCENARIOS[key] || SCENARIOS[TAB_SCENARIO[r.tab]] || SCENARIOS.overview;"),
  ('demo/crm/crm.css',
   '@media (min-width:1100px){body.has-hud #app{margin-right:392px}}',
   '/* Reserve HUD space on <body> so #app stays centered in the remaining width.\n   (margin-right on the centered #app let margin-left:auto absorb all slack,\n   pushing the whole page to the right on wide screens.) */\n@media (min-width:1100px){body.has-hud{padding-right:392px}}'),
  ('demo/portal/portal.css',
   '@media (min-width:1100px){body.has-hud .main{margin-right:392px}}',
   '@media (min-width:1100px){body.has-hud .main{margin-right:392px}body.has-hud .topbar{padding-right:392px}}'),
  ('demo/backoffice/index.html',
   '  @media (min-width:1100px){body.has-hud .wrap{margin-right:392px}}',
   '  @media (min-width:1100px){body.has-hud{padding-right:392px}}'),
  ('README.md',
   '- The **HUD** on every page shows numbered steps, a live event log (wrapped `console.*`, every GM signal, every mock-CRM reaction) and a clipboard mirror of the last three writes — the techniques are visible, not invisible.',
   '- The **HUD** on every page shows numbered steps, a live event log (wrapped `console.*`, every GM signal, every mock-CRM reaction) pinned to the bottom of the panel, and a clipboard mirror of the last three writes — the techniques are visible, not invisible.\n- An **Active scenario** banner at the top of each page (plus the HUD title bar and the tab title) names the running demo — several scenarios reuse the same pages, and only the loaded scenario responds on that tab.'),
]

TESTS_BLOCK = "test('HUD banner names the active scenario on a shared CRM page', async ({ page }) => {\n  await page.goto('/demo/crm/index.html?scripts=note#/case/900125');\n  await expect(page.locator('#demo-scenario-banner')).toContainText('Compliance Note');\n  await expect(page.locator('#demo-scenario-banner')).toContainText('Alt+R');\n  await expect(page.locator('#demo-hud .hud-scenario-name')).toHaveText('Compliance Note');\n});\n\ntest('Notes page distinguishes Sanctions Autofill from Scope Bridge', async ({ page }) => {\n  await bootPortal(page, '/demo/portal/index.html?scripts=sanctionsfill&form=sanctions#/compliance/profile/900123/notes');\n  await expect(page.locator('#demo-scenario-banner')).toContainText('Sanctions Autofill');\n  await expect(page.locator('#demo-hud .hud-scenario-name')).toHaveText('Sanctions Autofill');\n});\n"

TESTS_MARKER = "HUD banner names the active scenario"

def load(p):
    raw = p.read_bytes()
    bom = raw.startswith(b"\xef\xbb\xbf")
    text = raw.decode("utf-8-sig")
    crlf = "\r\n" in text
    return text.replace("\r\n", "\n"), crlf, bom

def save(p, work, crlf, bom):
    out = work.replace("\n", "\r\n") if crlf else work
    data = out.encode("utf-8")
    if bom:
        data = b"\xef\xbb\xbf" + data
    p.write_bytes(data)

def main():
    root = pathlib.Path.cwd()
    if not (root / "demo" / "hud.js").is_file():
        print("ERROR: run this from the repo root (the folder containing demo/, tests/, package.json).")
        return 1
    files = []
    for f, o, n in EDITS:
        if f not in files:
            files.append(f)
    errors, plans = [], []
    for f in files + ["tests/demo.spec.js"]:
        p = root / f
        if not p.is_file():
            errors.append(f + ": file not found")
            continue
        work, crlf, bom = load(p)
        before = work
        applied = skipped = 0
        if f == "tests/demo.spec.js":
            if TESTS_MARKER in work:
                skipped = 1
            else:
                if not work.endswith("\n"):
                    work += "\n"
                work += "\n" + TESTS_BLOCK
                applied = 1
        else:
            for i, (ff, o, n) in enumerate([e for e in EDITS if e[0] == f], 1):
                if n is None:
                    if o in work:
                        if work.count(o) != 1:
                            errors.append("%s edit #%d: text found %d times" % (f, i, work.count(o)))
                            continue
                        work = work.replace(o, "", 1)
                        applied += 1
                    else:
                        skipped += 1
                    continue
                if n in work:
                    skipped += 1
                    continue
                c = work.count(o)
                if c == 0:
                    errors.append("%s edit #%d: expected text not found (file differs from current origin/main)" % (f, i))
                    continue
                if c > 1:
                    errors.append("%s edit #%d: expected text found %d times" % (f, i, c))
                    continue
                work = work.replace(o, n, 1)
                applied += 1
        plans.append((p, work, crlf, bom, applied, skipped, before != work))
    if errors:
        print("NOTHING WRITTEN. Problems:")
        for e in errors:
            print("  - " + e)
        print("If you already changed these files locally, send this output plus 'git show --stat HEAD'.")
        return 1
    for p, work, crlf, bom, applied, skipped, changed in plans:
        if changed:
            save(p, work, crlf, bom)
        print("%-16s %s  (%d applied, %d skipped)" % ("updated:" if changed else "already applied:", p.relative_to(root), applied, skipped))
    print("")
    print("Done. Next: npm test, then commit and push.")
    print("Stage only the real changes:  git add demo tests README.md   (leave/delete this script and the .patch file)")
    return 0

if __name__ == "__main__":
    sys.exit(main())