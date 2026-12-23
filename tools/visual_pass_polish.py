#!/usr/bin/env python3
"""Flatten the restriction Shadow DOM option + de-jargon the Demo HUD guide.
Idempotent; safe to re-run after a partial run:
    python tools/visual_pass_polish.py
"""
import os, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
def R(p): return (ROOT / p).read_text(encoding='utf-8')
def W(p, c): (ROOT / p).write_text(c, encoding='utf-8')

# Plain-language guide steps. Counts and action positions are preserved so the
# auto-tick checks (keyed by title + step index) stay aligned.
STEPS = {
 'Case router': [
  'Stay on the queue. Within about a second the script opens the first "Open profile" link for you.',
  'The link it clicked is marked in the page so it will not be clicked twice.',
  'Press the browser Back button. The script skips the link it already used and opens the next fresh one.',
  'New cases appear every few seconds and are picked up automatically.'],
 'Verified Paste Loop & Save Slam': [
  'Click the page once, then press Alt+V to start.',
  'Type a document reference number into the small dialog that appears (for example 555123) and press OK.',
  'Watch the procedure get submitted and a confirmation window appear, then the notes editor opens.',
  'The first paste is deliberately lost. The script checks the editor, sees it is empty, and pastes again.',
  'The confirmation window is closed and the case is saved, returning you to the queue.',
  'The finished note is copied to your clipboard. Read it in the clipboard panel below.'],
 'Cross-Frame Signal Relay': [
  'Keep this main page focused. Press Alt+Q for procedure B, or Alt+A for account cleared.',
  'If you pressed Alt+Q, type a short note into the dialog and press OK.',
  'The key press happens here, but the notes panel lives in the embedded frame below.',
  'The signal is sent into that frame, which fills the note, checks it, closes the confirmation and saves.',
  'The main page shows a saved message and returns to the queue.'],
 'Queue Transfer': [
  'Press Alt+Y for enhanced review, Alt+H for an inactive account, or Alt+U to type your own.',
  'The note is pasted into the editor and checked; if a paste is lost it is retried.',
  'The status list is rendered elsewhere in the page; the script finds the right option and selects it.',
  'The log description is filled in and the queue list is opened, then left open for you.',
  'Your turn: pick a queue from the open list, then click Save & Close.'],
 'Compliance Note': [
  'Press Alt+R to open the note builder.',
  'Click a sample button below to copy it, then paste it into the note builder text box.',
  'Click "Synthesize & Copy" and type a document reference number into the dialog.',
  'The customer ID is read straight from this page, so it is always current.',
  'The finished note is copied to your clipboard. Read it in the clipboard panel below.'],
 'Sanctions Extraction UI': [
  'Press Alt+G to open the extraction panel in the bottom-right corner.',
  'Click a sample below to copy it, then paste it into the "Raw Input String" box.',
  'Watch the region and indication get pulled out of the text as you paste.',
  'Try the false-positive sample: a far-away mention is correctly ignored.',
  'Click "Compile & Copy". The finished template is copied to your clipboard.'],
 'Automated Account Restriction': [
  'Press Alt+V, then type a document type and number into the dialog (for example "Passport 12345678").',
  'The script opens the closure form and fills in the reason, department, category and subject.',
  'The subject choices only appear after a category is picked; the script waits for them.',
  'The review note is filled in inside the embedded frame, and the critical-alert box is ticked.',
  'Close Account is clicked, the success message is dismissed, and the reference number is copied.',
  'The copied reference number is shown in the clipboard panel below.'],
 'Note composer': [
  'Scope Bridge uses the Standard form; Sanctions Autofill uses the Sanctions form. Switch between them in the Demo bench on the left.',
  'For Scope Bridge press Alt+W (or Alt+S to skip the first dialog). Paste the sample into the first dialog, then a reference number into the second.',
  'For Sanctions Autofill, copy a sanctions sample below, press Alt+E, and allow clipboard access when asked.',
  'Dependent choices only appear after the page finishes updating. Raise "Cascade latency" to watch the script wait for them.',
  'The scope inspector and update counter refresh live; the finished note lands in the clipboard panel below.'],
 'Automated Translation': [
  'Press Alt+U for German, or Alt+J for Romanian.',
  'A form opens; the language and "Native Speaker" are chosen and your text is inserted.',
  'The Submit button only becomes available once the page has registered the text; the script then clicks it.',
  'The new translation appears in the document record below.'],
 'Context multi tool': [
  'Click a requirement in the list to select it.',
  'Press Ctrl+Q (use Ctrl, not Cmd, on a Mac).',
  'For questionnaire rows, change the customer answer in the Demo bench: a typo gets approved, a new ID needs no action, "cannot remember" is marked not relevant.',
  'For standard rows the script adds a review, approves it and confirms, all on its own.',
  'The status badges and review history update as it runs.'],
 'Profile overview': [
  'The manual controls here all work: you can edit the compliance tier and open review items yourself.',
  'Auto-Open Reviews and the Compliance level updater automate this same page.'],
 'General info': [
  'Edit and save profile fields, and add or remove compliance rules (with an undo option).',
  'The rules form is what Compliance Tag Automation fills in: add a rule, pick a reason, save.'],
 'Risk signals': [
  'The highlighter reads the text on this page and marks risk phrases.',
  'New analyst notes appear over time and get marked automatically.',
  'Copy an international name below, press Alt+T, and paste it into the dialog to turn it into plain ASCII.'],
 'Auto-Open Reviews': [
  'On load, the first matching review is opened for you automatically.',
  'The page remembers which customer it already opened.',
  'Press the browser Back button to return to the overview: the same review is not opened again.',
  'Reload the page: it still remembers, so there is still no duplicate click.'],
 'Compliance level updater': [
  'This window was opened by the launcher, so the script is allowed to close it when done.',
  'The status is Approved and the tier is not yet Tier-3, so the script raises it to Tier-3 and saves.',
  'The header updates, then the window closes itself. That closing is the script working.',
  'To see the recovery path: reopen this scenario, tick "Simulate post-save reload" on the overview, and run it again.'],
 'Element Auto-Clicker': [
  'The workflow button starts hidden on this page.',
  'After about 2.5 seconds it appears; the script notices and clicks it exactly once.',
  'It then stops watching, so leaving and coming back will not click it again.',
  'Reload the page to reset the demonstration.'],
 'Risk flag highlighter': [
  'The briefing and the starting notes are read and marked about 1.5 seconds after load.',
  'New analyst notes appear every few seconds and get marked as they arrive.',
  'Use the auto-inject toggle or press "Inject note now" to add notes yourself.',
  'Different kinds of flag use different colours (amber, green, red).'],
 'ASCII Transliterator': [
  'Copy one international name from the samples card (select it, then Ctrl+C).',
  'Press Alt+T. A browser dialog opens on top of the page.',
  'Paste the name you copied into that dialog and press OK.',
  'The plain-ASCII version is copied to your clipboard. Read it in the clipboard panel below.'],
}
EXPECTED = {'Case router':4,'Verified Paste Loop & Save Slam':6,'Cross-Frame Signal Relay':5,'Queue Transfer':5,
 'Compliance Note':5,'Sanctions Extraction UI':5,'Automated Account Restriction':6,'Note composer':5,
 'Automated Translation':4,'Context multi tool':5,'Profile overview':2,'General info':2,'Risk signals':3,
 'Auto-Open Reviews':4,'Compliance level updater':4,'Element Auto-Clicker':4,'Risk flag highlighter':4,'ASCII Transliterator':4}
TAG_STEPS = [
  'Start on the overview, then press Alt+C.',
  'The script goes to General info and waits for the page to finish loading.',
  'It clicks Add rule, waits for the form to be ready, then picks the application.',
  'It fills the reason field, picks an option from the list and clicks save.',
  'Raise the API latency to make the waiting easier to see.']
ID_STEPS = [
  'The script reads the case ID out of this messy web address, ignoring the extra tracking bits.',
  'It opens the portal overview in a new window.',
  'This tab then closes itself, which is allowed because the launcher opened it.']

def body(steps, indent):
    return '\n' + ',\n'.join(indent + "'" + s + "'" for s in steps) + '\n' + indent[:-2]

def reword_titled(path):
    c = R(path)
    for t, steps in STEPS.items():
        assert len(steps) == EXPECTED[t], t
        pat = r"(title: '" + re.escape(t) + r"', steps: \[)[\s\S]*?(\]\s*,\s*fixtures)"
        c, n = re.subn(pat, lambda m: m.group(1) + body(steps, '      ') + m.group(2), c, count=1)
    W(path, c)

def reword_single(path, steps):
    c = R(path)
    c, n = re.subn(r"(steps: \[)[\s\S]*?(\]\s*,\s*fixtures)",
                   lambda m: m.group(1) + body(steps, '        ') + m.group(2), c, count=1)
    if n: W(path, c)

def light_css(css):
    css = re.sub(r'(background-image\s*:\s*)[^;}]+', r'\g<1>none', css)
    css = re.sub(r'(background(?:-color)?\s*:\s*)[^;}]+', r'\g<1>#fff', css)
    css = re.sub(r'(?<![-\w])(color\s*:\s*)[^;}]+', r'\g<1>#1c1e21', css)
    css = re.sub(r'(border-color\s*:\s*)[^;}]+', r'\g<1>#d8dce1', css)
    css = re.sub(r'(border\s*:\s*)[^;}]+', r'\g<1>1px solid #d8dce1', css)
    css = re.sub(r'(box-shadow\s*:\s*)[^;}]+', r'\g<1>none', css)
    css = re.sub(r'(text-shadow\s*:\s*)[^;}]+', r'\g<1>none', css)
    css = re.sub(r'(accent-color\s*:\s*)[^;}]+', r'\g<1>#2f6feb', css)
    return css

SHADOW_LIGHT = '''<script>
// rx-shadow-light: flatten the restriction modal's Shadow DOM option to the plain theme.
(function () {
  var LIGHT = `:host{display:block;font:13px/1.45 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1c1e21}
*{box-sizing:border-box;background:#fff !important;color:#1c1e21 !important;border-color:#d8dce1 !important;box-shadow:none !important;text-shadow:none !important}
label,[class*=option],[class*=check],.rx-check,.card{display:flex;align-items:center;gap:9px;padding:8px 10px;background:#f4f5f7 !important;border:1px solid #d8dce1 !important;border-radius:4px;margin-bottom:10px;font-size:12px;cursor:pointer}
input[type=checkbox]{width:16px !important;height:16px !important;accent-color:#2f6feb;flex:none}
small,.hint,.sub{color:#697077 !important}`;
  function dress(host) {
    var sr = host.shadowRoot;
    if (!sr || sr.getElementById('rx-light')) return;
    var s = document.createElement('style');
    s.id = 'rx-light'; s.textContent = LIGHT; sr.appendChild(s);
  }
  function scan() { document.querySelectorAll('#rxShadowHost').forEach(dress); }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
</script>
'''

HUD_LABELS = [
 ('Click anywhere on the page once so hotkeys and clipboard access work.',
  'Click anywhere on the page once so the keyboard shortcuts and clipboard work.'),
 ('Seed clipboard (then paste into the target field)', 'Copy a sample (then paste it into the field)'),
 ('Clipboard mirror (last 3 writes)', 'Clipboard (last 3 copies)'),
 ('Event log', 'Activity log'),
 ('Reset demo state (GM storage + session + reload)', 'Reset demo (clear saved state and reload)'),
 ('Run one scenario tab at a time: GM storage is shared across tabs, exactly like Tampermonkey.',
  'Run one scenario at a time: saved state is shared between open tabs.'),
]

def main():
    os.chdir(ROOT)
    assert (ROOT / 'demo' / 'hud.js').exists(), 'run from the KYCScripts repo'

    reword_titled('demo/crm/app.js')
    reword_titled('demo/portal/app.js')
    reword_single('demo/portal/general.js', TAG_STEPS)
    reword_single('demo/backoffice/index.html', ID_STEPS)

    c = R('demo/hud.js')
    for a, b in HUD_LABELS: c = c.replace(a, b)
    W('demo/hud.js', c)

    c = R('demo/crm/restriction.js')
    c = re.sub(r'(<style>)([\s\S]*?)(</style>)',
               lambda m: m.group(1) + light_css(m.group(2)) + m.group(3), c)
    W('demo/crm/restriction.js', c)

    c = R('demo/crm/index.html')
    if 'rx-shadow-light' not in c:
        W('demo/crm/index.html', c.replace('</body>', SHADOW_LIGHT + '</body>'))

    assert R('demo/crm/restriction.js').count('{') == R('demo/crm/restriction.js').count('}')
    assert 'attachShadow' in R('demo/crm/restriction.js') and 'reviewframe.html' in R('demo/crm/restriction.js')
    assert 'tpl-signals' in R('demo/portal/templates.js') and 'SCENARIOS' in R('demo/portal/app.js')
    emoji = re.compile('[\U0001F000-\U0001FAFF\U00002600-\U000027BF\U0000FE00-\U0000FE0F]')
    for p in ('demo/hud.js', 'demo/crm/app.js', 'demo/portal/app.js', 'demo/portal/general.js',
              'demo/backoffice/index.html', 'demo/crm/restriction.js', 'demo/crm/index.html'):
        assert not emoji.search(R(p)), 'emoji in ' + p
    print('Shadow option flattened + guide reworded. Run: node tools/verify_install.js && npx playwright test')

if __name__ == '__main__':
    main()