# KYCScripts

[![Playwright tests](https://github.com/ElsaCounteragent/KYCScripts/actions/workflows/test.yml/badge.svg)](https://github.com/ElsaCounteragent/KYCScripts/actions/workflows/test.yml)

**18 sanitized KYC/AML compliance userscripts,​​ each one runnable against a bundled mock CRM,‎‎ a real AngularJS 1.︌︌8 portal and a backoffice app.︆︆ No browser extension,⁯⁯ no real data,‎‎ no employer systems.⁣⁣**

▶ **Live demo:** <https://elsacounteragent.github.io/KYCScripts/demo/>

## What this is

These scripts started life as personal automation for repetitive KYC,﻿﻿ AML and compliance-review work inside a production CRM.‬‬ This repository is the fully sanitized portfolio edition: each proprietary URL,‍‍ internal selector, client identifier and confidential workflow detail has been replaced with generic placeholders and synthetic fixtures.‌‌

The scripts no longer target any real system — their `@match` patterns are placeholders (e.g. `https://internal-crm.company.local/*`) plus the local demo.︊︊ Instead, the repo ships a **self-contained demo harness** (`demo/`) that reproduces the hostile UI quirks the scripts were originally built to defeat,‌‌ and runs each script's automation logic **unmodified**:

- Paste-only editors that revert programmatic writes — and deliberately drop the first paste
- Async success modals and dropdown options portaled to `<body>` by the UI framework
- Same-origin iframes with their own network activity,​​ and controls hidden inside open Shadow DOM
- Real AngularJS 1.﻿﻿8.﻿3 digest cycles that gate cascading dropdowns and submit buttons
- Service-worker-delayed APIs, `ng-hide` elements that un-hide late,‌‌ dirty URLs with query params and fragments

All 18 scripts are wired to a runnable scenario in the launcher.﻿﻿ All 18 of them are covered by a 23-spec Playwright suite that records video of every run.︈︈

## Disclaimer & security posture

- **Human-in-the-loop:** nothing here makes compliance decisions,⁬⁬ approves accounts, or bypasses security controls.‪‪ The scripts reduce manual clicking and copy-pasting;︃︃ Queue Transfer, for example, deliberately stops and leaves the final queue choice to the human.⁠⁠
- **Sanitized code:** no employer URLs,︆︆ internal DOM selectors,︋︋ client data, or real screening logic remain.︅︅
- **Synthetic data only:** `Test Personsson`,⁢⁢ `cust_9001xx`,⁢⁢ `REGION A–F`,⁢⁢ `PROCEDURE_01/A/B/C`.⁢⁢
- **Local execution:** everything runs in the browser against static files.︎︎ No data is stored externally,︌︌ exfiltrated, or sent to third-party servers (AngularJS is vendored at `demo/portal/vendor/angular.min.js`,⁭⁭ so the demo makes no external requests at all).︍︍

## Installation & quick start

There is nothing to install into your browser.︅︅ The demo loads the userscripts as plain `<script>` tags and a small shim supplies the `GM_*` APIs they use — Tampermonkey is **not** required.⁫⁫

### Option A — hosted demo (zero setup)

Open **<https://elsacounteragent.github.io/KYCScripts/demo/>** in **Chrome or Edge** and click any scenario card.︇︇

### Option B — run locally

Requirements: a static file server (Node.⁪js **or** Python — the demo has no build step and no runtime dependencies).‍‍ Node.‌js 18+ is only needed if you also want to run the Playwright tests.⁮⁮

```bash
git clone https://github.com/ElsaCounteragent/KYCScripts.git
cd KYCScripts

node tools/serve.js          # zero-dependency server; or: python -m http.server 8080
# open http://localhost:8080/demo/
```

Two things matter:

- **Serve the repo root,︋︋ not `demo/`** — the loader fetches the userscripts from the root,‍‍ one level above the demo pages.‎‎
- **Use port 8080** — the Playwright config and the scripts' localhost `@match` lines expect it.

### Using the launcher

- Each scenario card loads **only the scripts that scenario needs** (via `?scripts=…`), which avoids the hotkey collisions inherent to the original scripts.
- **Click the page once** after it opens so hotkeys and clipboard access work.
- The **HUD** on every page shows numbered steps, a live event log (wrapped `console.*`, every GM signal, every mock-CRM reaction) and a clipboard mirror of the last three writes — the techniques are visible, not invisible.
- **Run one scenario tab at a time.** GM storage is global, exactly like Tampermonkey; two macro tabs will cross-talk on the shared `macro_signal` channel.
- Two scenarios (Compliance level updater, ID extract & redirect) **close their own window**. The launcher opens them via `window.open`, and the harness makes that close observable: the `window.close()` call is logged to the HUD, a plain result panel shows the concrete outcome (Tier-1 → Tier-3 · header verified / extracted ID · portal overview opened) with a visible 7-second countdown and **Keep open** / **Close now** controls, and only then does the window really close. A plain per-scenario **last run** record (result + timestamp) stays on the launcher, so the outcome is verifiable even after the window is gone. The scripts themselves are untouched — the default is still a genuine self-close.
- The failures are deliberate and labelled: the CRM editor drops the first paste so you can watch the verify-and-retry loop fire, the false-positive sanctions fixture shows the context-window regex *refusing* to match, and latency sliders make the polling/network-idle waits observable.

## The scripts

✅ = covered by the automated Playwright suite

### Mock CRM (paste loops, signaling, portaled dropdowns, encapsulation)

| Script | Trigger | What it demonstrates | Tests |
| --- | --- | --- | --- |
| [Verified Paste Loop & Save Slam.js](Verified%20Paste%20Loop%20%26%20Save%20Slam.js) | `Alt+V` | Builds a review template, submits the procedure, pastes into an editor that rejects programmatic writes (first paste dropped on purpose), verifies, retries, dismisses the async modal, saves & closes | ✅ |
| [Cross-Frame Signal Relay.js](Cross-Frame%20Signal%20Relay.js) | `Alt+Q` / `Alt+A` | Hotkey fires in the top page; `GM_setValue` signals are broadcast into a same-origin iframe, which submits, pastes, verifies and saves on its own | ✅ |
| [Queue Transfer.js](Queue%20Transfer.js) | `Alt+Y` / `Alt+H` / `Alt+U` | Paste-and-verify transfer note, then drives a dropdown whose options are portaled to `<body>` using a global DOM search + full mouse-event sequence — and stops for the human's queue choice | ✅ |
| [Compliance Note.js](Compliance%20Note.js) | `Alt+R` | Injected overlay that parses raw notes into a standardized template; the customer ID is scanned live from the page DOM, not hardcoded | ✅ |
| [Context-Aware Sanctions Extraction & Template Generator.js](Context-Aware%20Sanctions%20Extraction%20%26%20Template%20Generator.js) | `Alt+G` | Terminal-style panel; extraction is restricted to a character window around the detected region, so distant keywords are ignored (false-positive control) | ✅ |
| [Case router.js](Case%20router.js) | automatic | Polls the queue, scrolls fresh links into view and clicks them exactly once (data-attribute dedupe) while new cases arrive asynchronously | ✅ |
| [Automated Account Restriction.js](Automated%20Account%20Restriction.js) | `Alt+V` | 12-step restriction workflow; a recursive deep search reaches notes inside an iframe and a checkbox inside open Shadow DOM; dependent options render only after prerequisites; ends by copying the reference ID | ✅ |

### AngularJS 1.8 portal (real digest cycles, watchers, lifecycle)

| Script | Trigger | What it demonstrates | Tests |
| --- | --- | --- | --- |
| [AngularJS Scope Bridge.js](AngularJS%20Scope%20Bridge.js) | `Alt+W` / `Alt+S` | Sets four cascading dropdowns through the real AngularJS scope (`$eval` + `$apply` + `ng-change`), polling until a genuine digest renders the dependent options | ✅ |
| [Sanctions Autofill.js](Sanctions%20Autofill.js) | `Alt+E` | Reads the clipboard, extracts region/indication with the context-window engine, bridges the dropdowns, fills Subject + Description and copies the template | ✅ |
| [Automated Translation.js](Automated%20Translation.js) | `Alt+U` / `Alt+J` | Opens the modal, selects Native Speaker + language (German / Romanian), inserts the confirmation text and submits — only after Angular registers the model | ✅ |
| [Context multi tool.js](Context%20multi%20tool.js) | `Ctrl+Q` | Context-aware decision tree: reads the selected requirement and answer type, then routes to the correct approval / rejection / no-action path | ✅ |
| [Auto-Open Compliance Reviews.js](Auto-Open%20Compliance%20Reviews.js) | automatic | MutationObserver + `sessionStorage` dedupe opens each review once, surviving back-navigation and reloads (SPA-aware loop prevention) | ✅ |
| [Compliance level updater.js](Compliance%20level%20updater.js) | automatic · closes window | Attribute observer waits for the save button to enable, raises the tier, verifies the header text, then `window.close()` — with a reload recovery path | ✅ |
| [Element Auto-Clicker.js](Element%20Auto-Clicker.js) | automatic | Reproduces the manual first click that used to open a case for review: the case panel is hidden until the `ng-hide` action un-hides (~2.5 s), then the script clicks “Open case for review” exactly once and disconnects | ✅ |
| [Important text highlighter.js](Important%20text%20highlighter.js) | automatic | TreeWalker + debounced MutationObserver highlights risk keywords, including asynchronously injected notes, with proper `\b` word boundaries | ✅ |
| [Transliterator.user.js](Transliterator.user.js) | `Alt+T` | Unicode NFD normalization of Turkish / Nordic / Polish characters to ASCII for legacy-system compatibility | ✅ |
| [Compliance Tag Automation.js](Compliance%20Tag%20Automation.js) | `Alt+C` | fetch/XHR instrumentation waits for true network idle across the page **and** its embedded session frame, then drives the rules modal and a portaled option | ✅ |

### Backoffice (routing)

| Script | Trigger | What it demonstrates | Tests |
| --- | --- | --- | --- |
| [ID extract and redirect.js](ID%20extract%20and%20redirect.js) | automatic · closes window | Regex-extracts the entity ID from a dirty URL (`?track&src#fragment`), opens the portal overview in a sized window, and closes the backoffice tab | ✅ |

## How the demo works

- **`demo/loader.js`** injects the real repo-root userscripts as plain `<script>` tags, in order, selected by the `?scripts=` query parameter. No automation logic is rewritten or simplified for the demo.
- **`demo/gm-shim.js`** (~110 lines) defines only what's missing: `GM_setClipboard`, `GM_setValue`, `GM_getValue`, `GM_addValueChangeListener`, `GM_addStyle`, `unsafeWindow`. The value-change channel is backed by `localStorage` + `storage` events, which propagate across same-origin tabs and frames the same way Tampermonkey's does.
- **`demo/hud.js`** renders the step list, live event log and clipboard mirror on every page. It also wraps `window.close()` (and logs `window.open()`): the two self-closing scenarios show a plain result panel with a countdown and Keep open / Close now controls, send a completion record to the launcher, then run the original close.
- **`demo/fixtures.js`** holds the synthetic customers, regions and procedures; **`demo/sw.js`** is a service worker that adds realistic API latency so network-idle waits are observable.
- The portal runs **real AngularJS 1.8.3**, vendored at `demo/portal/vendor/angular.min.js` — the boot chain loads the local copy first, so the demo works fully offline (the CDN is only a fallback).

## Testing

The Playwright suite drives the real scripts against the mock environment in Chromium, with clipboard permissions granted and **video recorded for every run**.

```bash
npm install
npx playwright install chromium
npm test
```

The test config auto-starts `tools/serve.js` on `:8080` (or reuses a server you already have running), so no separate setup is needed.

| Command | What it does |
| --- | --- |
| `npm run demo` | Start the static demo server on `:8080` |
| `npm test` | Run the Playwright suite (headless) |
| `npm run test:headed` | Run it with a visible browser |
| `npm run record` | Single-worker run for clean video captures |
| `node tools/verify_install.js` | Sanity-check that the tree is complete |

Artifacts: videos land in `test-results/`, the HTML report in `playwright-report/` (`npx playwright show-report`), traces are retained on failure.

Coverage: 23 specs currently automate 18 scripts — the Sanctions UI and the Element Auto-Clicker each have a second control spec, and the two self-closing scenarios have extra specs for the result panel, the countdown / Keep open behavior, the launcher completion record and the reload-recovery path. The manual smoke table in docs/INTEGRATION.md remains as a signed end-to-end checklist.

**CI:** every push to `main` and every pull request runs `node tools/verify_install.js` followed by the full Playwright suite (Chromium) via [`.github/workflows/test.yml`](.github/workflows/test.yml), uploading the HTML report and videos as artifacts.

## Optional: real Tampermonkey mode

Not needed for anything above — but if you want to see the scripts run under a real userscript manager against the local demo: run `npm run patch:matches` once (adds localhost `@match` lines), install the scripts in Tampermonkey, and open scenarios with `&scripts=none` to disable the demo's own injection (the HUD stays visible). Enable only the scripts a scenario needs: `Alt+V` is shared by two scripts and the macros share the `macro_signal` channel.

## Deployment

Pushing to `main` deploys the repo root to GitHub Pages via [`.github/workflows/pages.yml`](.github/workflows/pages.yml), which serves both the demo and the userscripts it loads. First-time setup: **Settings → Pages → Source: GitHub Actions**. The launcher is then available at `https://<user>.github.io/KYCScripts/demo/`.

## Repository structure

```
KYCScripts/
├── *.js / *.user.js            # the 18 sanitized userscripts (repo root = web root)
├── demo/
│   ├── index.html              # scenario launcher (18 cards)
│   ├── base.css                # shared plain theme: tokens + primitives
│   ├── loader.js               # injects the real userscripts as <script> tags
│   ├── gm-shim.js              # GM_* polyfill (localStorage + storage events)
│   ├── hud.js                  # steps, live event log, clipboard mirror
│   ├── fixtures.js             # synthetic customers, regions, procedures
│   ├── sw.js                   # service worker: API latency
│   ├── crm/                    # mock CRM: paste-only editor, modals, iframes, Shadow DOM
│   ├── portal/                 # real AngularJS 1.8.3 app: digests, cascades, watchers
│   ├── backoffice/             # dirty-URL entry app
│   └── api/                    # mock API payloads
├── tests/
│   └── demo.spec.js            # Playwright specs (23 flows, video on)
├── tools/
│   ├── serve.js                # zero-dependency static server (:8080)
│   ├── verify_install.js       # tree integrity check
│   └── add_demo_matches.py     # optional: localhost @match lines for Tampermonkey mode
├── docs/
│   └── INTEGRATION.md          
├── .github/workflows/pages.yml # Pages deployment
├── playwright.config.js
├── package.json
└── LICENSE                     # MIT
```

## Known limitations

- **Chrome / Edge only** for the paste macros: they construct `new ClipboardEvent('paste', { clipboardData })`, which Firefox and Safari don't honour the same way. The AngularJS demos and the highlighter work more broadly.
- **Clipboard reads need a gesture and permission** (e.g. Sanctions Autofill on `Alt+E`): click the page first and accept the prompt; the original script has a `prompt()` fallback if you deny it.
- **AngularJS is vendored** (`demo/portal/vendor/angular.min.js`, 1.8.3) and loaded first, so the demo runs fully offline; the CDN entries in the boot chain are only a fallback.
- **One scenario tab at a time** — GM storage is global, exactly like Tampermonkey.
- **Hotkey collisions are inherent to the original scripts** (`Alt+V`, `Alt+U` are each bound twice). The demo resolves this by loading only the scripts a scenario needs.

## Tech stack

- JavaScript (ES6+) userscripts — no build step, no runtime dependencies
- DOM APIs: MutationObserver, TreeWalker, ClipboardEvent/DataTransfer, sessionStorage, Async Clipboard API, Unicode NFD normalization
- AngularJS 1.8.3 (the demo portal runs real digest cycles)
- GM_* shim over `localStorage` + `storage` events; service worker for network shaping
- Node.js zero-dependency static server; Playwright (Chromium, video + traces)
- GitHub Actions → GitHub Pages; Python helper for the optional Tampermonkey mode

## About me

I am a Compliance Operations Analyst currently based in Bucharest, Romania, focusing on KYC, AML, and Fraud workflows. As an Austrian citizen, I am actively seeking opportunities to relocate to Austria and join a local compliance or technical operations team.

I bridge the gap between daily operational requirements and technical automation by writing practical scripts that reduce manual friction in review queues, and I am always looking to improve how compliance teams interact with their tools.

LinkedIn: <https://www.linkedin.com/in/maxim-kolosov-92b526406/>

## License

[MIT](LICENSE)
