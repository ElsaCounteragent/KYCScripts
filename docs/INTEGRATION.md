# Integration checklist — apply procedure & 18-row manual smoke table

This is the file referenced by the demo launcher (`demo/index.html`).‪‪ It contains two things: how to apply / run a
scenario end-to-end, and the **manual smoke table** — one row per userscript,︃︃
with exact steps and an expected result.⁮⁮ The automated Playwright suite covers
12 flows across 11 scripts;⁡⁡ each scenario below should still be walked by hand
once before you call the repo done (and after any change to the script or the
mock environment it exercises).︊︊

## Apply procedure (before walking the table)

1. Serve the **repo root** (not `demo/`): `node tools/serve.js` — then open
   <http://localhost:8080/demo/>.⁢⁢ Port **8080** is what the config and the
   scripts' localhost `@match` lines expect.
2. Use **Chrome or Edge**. The paste macros construct
   `new ClipboardEvent('paste', { clipboardData })`, which Firefox/Safari do not
   honour the same way.
3. Run **one scenario tab at a time**. GM storage is global (exactly like
   Tampermonkey); two macro tabs cross-talk on the shared `macro_signal` channel.
4. **Click the page once** after it opens so hotkeys work and clipboard access
   can be granted. For the clipboard *read* in row 8, accept the permission
   prompt (the original script falls back to `prompt()` if you deny it).
5. Watch the **HUD**: numbered steps, live event log (wrapped `console.*`, every
   GM signal, every mock-CRM reaction) and the clipboard mirror of the last three
   writes. Each scenario's expected result below is stated in terms of something
   visible there or in the mock UI.
6. Rows marked *closes window* are launched via `window.open` from the launcher
   card so `window.close()` is permitted. The harness logs the call, shows a
   plain result panel with a 7 s countdown (**Keep open** to inspect, **Close
   now** to close immediately), then closes the window for real. The launcher
   keeps a per-scenario *last run* record (result + timestamp) afterwards.
7. Optional real-Tampermonkey mode: `npm run patch:matches`, install the
   scripts, then open scenarios with `&scripts=none` to disable the demo's own
   injection (the HUD steps stay visible).

## Manual smoke table

Pass/Fail and Date columns are intentionally empty — fill them in as you walk
each row. "Launcher URL" is relative to `http://localhost:8080/demo/`.

| # | Scenario (script · surface) | Exact steps | Expected result | Pass/Fail | Date |
| --- | --- | --- | --- | --- | --- |
| 1 | Verified Paste Loop & Save Slam · Mock CRM | Open `crm/index.html?scripts=macro01,note,sanctionsui#/case/900123`, click the page, press `Alt+V`. | Template is built and PROCEDURE_01 submitted; the deliberately-dropped first paste is detected, verified and retried; the async success modal is dismissed; note saved. HUD log shows verify → retry → save in order. | | |
| 2 | Cross-Frame Signal Relay · Mock CRM (iframe) | Open `crm/index.html?scripts=crossframe#/case/900123/split`, click the page, press `Alt+Q` (then `Alt+A` per HUD step). | Hotkey fires in the top page; the `GM_setValue` signal is relayed into the same-origin log iframe, which submits, pastes, verifies and saves on its own. Log panel inside the iframe records the actions. | | |
| 3 | Queue Transfer · Mock CRM (portaled dropdown) | Open `crm/index.html?scripts=queue,note,sanctionsui#/case/900124`, click the page, press `Alt+Y`, then `Alt+H`, then `Alt+U`. | Transfer note pasted and verified; status set via full mouse-event sequence; description filled against a dropdown whose options are portaled to `<body>`; flow **stops with the queue dropdown open** awaiting your choice (human-in-the-loop preserved). | | |
| 4 | Compliance Note · Mock CRM (overlay + DOM scan) | Open `crm/index.html?scripts=note,sanctionsui#/case/900125`, click the page, press `Alt+R`. | Injected overlay parses the raw notes into the standardized template; the customer ID shown is scanned live from the page DOM (matches case 900125), not hardcoded. | | |
| 5 | Sanctions Extraction UI · Mock CRM (context regex) | Open `crm/index.html?scripts=sanctionsui#/case/900126`, click the page, press `Alt+G`; seed the false-positive fixture from the bench. | Terminal-style panel toggles; extraction matches only within the character window around the detected region — the distant keyword in the false-positive fixture is **ignored**. | | |
| 6 | Case router · Mock CRM (polling queue) | Open `crm/index.html?scripts=router#/queue` and wait for a new case to arrive (~every 6 s). No hotkey. | A fresh "Open profile" link is scrolled into view and clicked automatically exactly once; the clicked link carries the dedupe data attribute and is never clicked again. | | |
| 7 | AngularJS Scope Bridge · Portal (digest cycles) | Open `portal/index.html?scripts=scopebridge&form=standard#/compliance/profile/900123/notes`, click the page, raise the cascade-latency slider, press `Alt+W` then `Alt+S`. | All four cascading dropdowns advance through the real scope (`$eval` + `$apply` + `ng-change`); dependent options render only after a genuine digest; the scope inspector updates and the digest counter increments while the script polls. | | |
| 8 | Sanctions Autofill · Portal (clipboard + bridge) | Open `portal/index.html?scripts=sanctionsfill&form=sanctions#/compliance/profile/900123/notes`, copy a seeded Low (then High POR) fixture to the clipboard, click the page, grant clipboard-read, press `Alt+E`. | Region/indication extracted via the context-window engine; four dropdowns bridged; Subject + Description filled; template copied to the clipboard mirror. High POR produces the restriction variant. | | |
| 9 | Automated Translation · Portal (synthetic events) | Open `portal/index.html?scripts=translation#/compliance/profile/900123/translation`, click the page, press `Alt+U` (German) or `Alt+J` (Romanian). | Modal opens, Native Speaker + language selected, confirmation text inserted; submit fires **only after** Angular registers the model (button enables post-digest) and the submission appears in the list. | | |
| 10 | Context multi tool · Portal (decision tree) | Open `portal/index.html?scripts=multitool&scenario=requirements#/compliance/profile/900123/requirements`, click the page, switch the answer scenario live in the Demo bench, press `Ctrl+Q` per branch. | Routing follows the selected requirement: typo → Approved; new ID → no action; can't remember → NotRelevant + Invalid answer; standard → Add review → Approved → OK. Wrong-branch actions are not taken. | | |
| 11 | Auto-Open Reviews · Portal (observer + dedupe) | Open `portal/index.html?scripts=autoopen&scenario=autoopen#/profile/900123/overview`. No hotkey. Then navigate back and reload. | First matching review item opens automatically once; the `sessionStorage` key suppresses re-opening after back-navigation and after reload (SPA-aware loop prevention). | | |
| 12 | Compliance level updater · Portal (attribute observer, closes window) | From the launcher card (opens via `window.open`): `portal/index.html?scripts=levelupdater&scenario=levelupdater#/profile/900123/overview`. | Status Approved + tier below Tier-3 triggers the edit to Tier-3; save button enables via the attribute observer, header text updates, then the script calls window.close(): a result panel shows Tier-1 -> Tier-3 · header verified with a countdown, and the window closes itself (Keep open holds it for inspection). The launcher shows a last-run record afterwards. Ticking the reload option shows the recovery path first. | | |
| 13 | Element Auto-Clicker · Portal (auto-open a case for review) | Open `portal/index.html?scripts=elementclicker&scenario=elementclicker#/compliance/profile/900123/requirements`. No hotkey, no manual input. | The case review panel is closed on load (the “Open case for review” action carries `ng-hide`). After ~2.5 s the action un-hides and the sibling `ng-if` leaves the DOM — a real childList mutation — so the script clicks the control exactly once: it turns green, keeps a static “opened automatically” badge, and the case panel appears instantly with the synthetic customer header + review note (no animation). The HUD event log records the auto-open. Back/forward within the load does not click again (observer disconnected); reload re-arms the demo. | | |
| 14 | ID extract & redirect · Backoffice (dirty URL, closes window) | From the launcher card (opens via `window.open`): `backoffice/index.html?scripts=idredirect#/compliance/review/900123?track=utm-77&src=queue`. | Entity ID is regex-extracted from the dirty URL despite query params and fragment; portal overview for that ID opens in a sized window; the backoffice tab then shows a result panel (extracted ID · portal overview opened) with a countdown and closes itself. The launcher shows a last-run record afterwards. | | |
| 15 | Important text highlighter · Portal (TreeWalker + observer) | Open `portal/index.html?scripts=highlighter&scenario=highlighter#/compliance/profile/900123/signals`. No hotkey. | Risk flags in the briefing and seeded notes get highlighted; the asynchronously injected analyst notes are picked up by the debounced observer; only whole-word matches highlight (`\b` boundaries — no substring false hits). | | |
| 16 | Transliterator · Portal (Unicode NFD) | Open `portal/index.html?scripts=transliterator&scenario=transliterator#/compliance/profile/900123/signals`, copy a sample string, click the page, press `Alt+T`, paste into the prompt. | Turkish / Nordic / Polish characters normalize to ASCII in the output (e.g. İ→I, ø→o, ł→l); non-mapped characters pass through unchanged. | | |
| 17 | Compliance Tag Automation · Portal (fetch/XHR instrumentation) | Open `portal/index.html?scripts=tagautomation&scenario=tagautomation#/profile/900123/overview`, raise API latency in the bench, click the page, press `Alt+C`. | Waits for true network idle across the page **and** the embedded session frame; then routes to General info, opens the rules modal, waits for its init API, sets the application, picks the portaled mat-option and saves — in that order in the HUD log. | | |
| 18 | Automated Account Restriction · CRM restriction modal (Shadow DOM + iframe) | Open `crm/index.html?scripts=restriction#/customer/900127`, click the page, press `Alt+V`. | The 12-step closure workflow completes: recursive deep search reaches the review notes in the iframe and the critical-alert checkbox inside open Shadow DOM; subject options render only after the category prerequisite; reference ID ends up in the clipboard mirror. | | |

## After walking the table

Record results here (or in your own copy)
if any row fails — CI (`node tools/verify_install.js` + `npm test`) must stay
green alongside. All fixtures and identifiers in this document are synthetic;
never add real employer names, URLs, selectors or client data to this checklist.
