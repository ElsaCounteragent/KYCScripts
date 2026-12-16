
### `docs/STATUS.md`
```markdown
# Status: what works, what to expect, what remains

## Coverage

All 18 userscripts are wired to a runnable scenario. No script's automation logic was rewritten or
simplified to make it demoable.

| Surface | Scripts | Environment reproduced |
| --- | --- | --- |
| Mock CRM | 6 | paste-only editor that reverts programmatic writes and can drop the first paste; async success modal; dropdown options portaled to `<body>`; log panel in a same-origin iframe; queue with async arrivals |
| AngularJS 1.8 portal | 8 | real digest cycles; dependent options that only render inside `ng-change`; submit gated on the model; delayed `ng-hide` un-hide; sessionStorage dedupe; async-injected text nodes |
| General info panel | 1 | real `fetch` delayed by a service worker, plus an embedded frame with its own instrumented network activity |
| CRM restriction modal | 1 | control inside an open Shadow DOM, another inside a same-origin iframe, options that appear only after a prerequisite is set |
| Backoffice | 1 | dirty URL carrying query parameters and a fragment |

## What to expect when you run it

**Zero-install mode is the default.** The demo pages load the repo's userscripts as plain
`<script>` tags and a ~110-line shim supplies `GM_setClipboard`, `GM_setValue`,
`GM_getValue`, `GM_addValueChangeListener`, `GM_addStyle` and `unsafeWindow`. The value-change
channel is backed by `localStorage` + `storage` events, which propagate across same-origin tabs and
frames the same way Tampermonkey's does. Nothing needs to be installed.

**Every page carries a HUD** with numbered steps, a live event log (wrapped `console.*`, every GM
signal, every mock-CRM reaction) and a clipboard mirror showing the last three writes. This is the
part that makes the techniques visible rather than invisible.

**The failures are deliberate and labelled.** The CRM editor drops the first paste so you can watch
Verified Paste Loop & Save Slam's verify-and-retry loop actually fire. The false-positive sanctions fixture exists so you
can watch the context-window regex *refuse* to match. The portal's cascade latency slider lets you
slow dependent-option rendering until the Scope Bridge's polling becomes observable.

**Two scenarios close their own window** (Compliance level updater, ID extract & redirect). The
launcher opens those via `window.open` so `window.close()` is permitted. They flash and disappear —
that is the script succeeding, not a popup failing.

**Human-in-the-loop is preserved.** Queue Transfer deliberately stops with the queue dropdown open
and waits for you. Nothing in the demo approves an account without a human-visible step.

**All data is synthetic.** `Test Personsson`, `cust_9001xx`, `REGION A–F`, `PROCEDURE_01/A/B/C`. No
employer identifiers, no client data, no real screening logic.

## Known limitations

- **Chrome / Edge only.** The macros construct `new ClipboardEvent('paste', { clipboardData })`.
  Firefox and Safari do not honour that constructor the same way, so the paste-verify macros will
  not complete there. The portal's AngularJS demos and the highlighter work more broadly.
- **Clipboard read needs a gesture and permission.** Sanctions Autofill reads the clipboard on
  Alt+E. Click the page first and accept the permission prompt. There is a `prompt()` fallback in
  the original script if you deny it.
- **AngularJS is vendored** (`demo/portal/vendor/angular.min.js`, 1.8.3) and loaded first, so the
  demo runs fully offline; the CDN entries in the boot chain are only a fallback.
- **One scenario tab at a time.** GM storage is global, exactly like Tampermonkey. Two macro tabs
  will cross-talk on `macro_signal`.
- **Hotkey collisions are inherent to the original scripts.** Alt+V is bound by both Verified Paste Loop & Save Slam and
  Automated Account Restriction; Alt+U by both Automated Translation and Queue Transfer. The demo
  resolves this by loading only the scripts a scenario needs. Real Tampermonkey users must do the
  same manually.
- **The suite is green in CI.** `.github/workflows/test.yml` runs `verify_install.js` and the full
  Playwright suite on every push and pull request; the latest run (Dec 13) passed. If a spec ever
  fails locally, raise `expect.timeout` in `playwright.config.js` before changing assertions —
  CI machines are slower than a laptop.


## What remains

### Done since the last status pass
- **CI exists and is green.** `.github/workflows/test.yml` runs `node tools/verify_install.js` and the full Playwright suite on every push to `main` and every pull request; the tests ran green in CI on Dec 13, with the HTML report and videos uploaded as artifacts.
- **GitHub Pages is enabled** (Source: GitHub Actions) and the site deploys via `.github/workflows/pages.yml`.
- **AngularJS is vendored** at `demo/portal/vendor/angular.min.js` (1.8.3); the boot chain loads the local copy first, so the demo works fully offline and the Pages build has no third-party runtime dependency.
- **Dead controller code removed** from `demo/portal/app.js` (`ctrl.general`, `ctrl.rules`, `openRules`/`saveRule`/`removeRule`) and the orphaned `tpl-general` deleted from `templates.js`. Note: the tier-modal helpers were reclassified as live — the earlier "dead code" list was wrong; `tpl-overview` renders them and the Compliance level updater scenario depends on them, so they stay.

### Should do soon
1. **Walk the 18-row smoke table by hand.** The checklist lives in [docs/INTEGRATION.md](INTEGRATION.md) — apply procedure plus one row per scenario with exact steps, expected result and empty pass/fail + date columns. The automated suite covers 12 flows across 11 scripts; the other 7 scenarios (Cross-Frame Signal Relay, Sanctions Autofill, Auto-Open Reviews, Compliance level updater, Element Auto-Clicker, ID extract & redirect, Transliterator) are manual-only for now.
2. **Extend the suite to all 18.** The seven manual-only scenarios need specs. Auto-Open and the level updater need popup handling (`context.waitForEvent('page')`); Cross-Frame needs frame locators; Transliterator needs a dialog handler plus a clipboard read assertion.
3. **Record demo clips.** `npm test` already writes WebM to `test-results/` (also attached to each CI run). Convert the good takes to GIF or MP4 into `docs/media/` and embed one per script in the README table. This is the single highest-value remaining item for a portfolio repo — a recruiter should see the technique in two seconds without running anything.

### Nice to have
5. **Shared-library refactor.** `querySelectorAllDeep`, the legacy event bridge, the paste-verify loop and the portaled-dropdown handler are duplicated across several scripts. Extracting them into `src/lib/` with a build step that inlines them into standalone `dist/*.user.js` would show structural engineering skill — but it changes the scripts, so it should be a separate, clearly-labelled branch, not part of this demo work.
6. **A `?scripts=none` guard in the launcher UI** — a toggle that flips every card into Tampermonkey mode instead of requiring a hand-edited query string.
7. **Firefox support** would require a paste-path fallback in the mock editor that accepts `execCommand('insertText')` when `clipboardData` is unavailable. That changes the mock, not the scripts, so it is safe — but it weakens the "restrictive editor" story, so it should be an explicit opt-in flag.

## Definition of done

The repo is done when a stranger can open the Pages URL, click any of the 18 cards, and watch the
corresponding technique execute against a realistic hostile interface — with no extension, no
setup, and no real data — and when `npm test` is green in CI.