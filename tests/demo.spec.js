const { test, expect } = require('@playwright/test');

const LOW_HIT =
  'Screening hit review. Customer Test Personsson (900123). Match confidence LOW. ' +
  'Suspected Region: REGION C. ID place of birth listed as REGION C. ' +
  'Please request updated documents from the customer.';

const RAW_NOTE =
  'Which touch is this review: <1st>\n' +
  'Issues found: Customer has Low Sanctions indication\n' +
  'Indication \u2013 <ID Place of birth>\n' +
  'Suspected Region \u2013 REGION C\n' +
  'Documents required \u2013 <Test Personsson> must have approved ID + POR outside of restricted jurisdiction.';

async function bootPortal(page, url) {
  await page.goto(url);
  // Wait for the AngularJS boot to fully finish (overlay hidden) AND a compiled
  // card to be visible, so no spec acts on a half-rendered route on slow runners.
  await page.locator('#bootOverlay').waitFor({ state: 'hidden', timeout: 45000 });
  await page.locator('#portalApp .card:visible').first().waitFor({ timeout: 45000 });
}

test('Sanctions UI extracts within the context window and compiles a template', async ({ page }) => {
  await page.goto('/demo/crm/index.html?scripts=sanctionsui#/case/900126');
  await page.keyboard.press('Alt+g');
  await page.waitForSelector('#sanctions-ui-container', { state: 'visible' });
  await page.fill('#input-string', LOW_HIT);
  await expect(page.locator('#region')).toHaveValue('REGION C');
  await expect(page.locator('#indication')).toHaveValue('ID Place of birth');
  await page.click('#generate-btn');
  await expect(page.locator('#generate-btn')).toHaveText('COPIED TO CLIPBOARD!');
});

test('Sanctions UI ignores a distant keyword (false positive control)', async ({ page }) => {
  await page.goto('/demo/crm/index.html?scripts=sanctionsui#/case/900126');
  await page.keyboard.press('Alt+g');
  await page.waitForSelector('#sanctions-ui-container', { state: 'visible' });
  await page.fill('#input-string',
    'Queue note: REGION B watchlist batch 12 processed overnight. All entries in this batch were ' +
    'auto-cleared by the screening engine and no manual action is required at this stage. ' +
    'Separately, the customer uploaded a new ID for the unrelated name-change task.');
  await expect(page.locator('#region')).toHaveValue('REGION B');
  await expect(page.locator('#indication')).toHaveValue('');
});

test('Compliance Note synthesizes a template with a live DOM-scanned customer ID', async ({ page }) => {
  page.on('dialog', d => d.accept('555123'));
  await page.goto('/demo/crm/index.html?scripts=note#/case/900125');
  await page.keyboard.press('Alt+r');
  await page.fill('#compliance-input-text', RAW_NOTE);
  await page.getByRole('button', { name: 'Synthesize & Copy' }).click();
  await expect(page.locator('#hud-clips')).toContainText('cust_900125');
  await expect(page.locator('#hud-clips')).toContainText('PROCEDURE_C');
});

test('Verified Paste Loop & Save Slam verifies the paste, retries the dropped attempt, then saves', async ({ page }) => {
  page.on('dialog', d => d.accept('555123'));
  await page.goto('/demo/crm/index.html?scripts=macro01#/case/900123');
  await page.waitForSelector('#inputLogIdField');
  await page.keyboard.press('Alt+v');
  await expect(page.locator('#hud-log')).toContainText('DROPPED paste attempt 1');
  await expect(page.locator('#hud-log')).toContainText('Case saved & closed.');
  await expect(page.locator('#hud-clips')).toContainText('PROCEDURE_01');
});

test('Queue Transfer drives a body-portaled dropdown and stops for the human', async ({ page }) => {
  await page.goto('/demo/crm/index.html?scripts=queue#/case/900124');
  await page.waitForSelector('#Case_Status_input');
  await page.keyboard.press('Alt+y');
  await expect(page.locator('#Case_Status_input')).toHaveValue('Transferred');
  await expect(page.locator('#Case_LogDescription_input')).toHaveValue('Transferred to relevant team');
  await expect(page.locator('.custom-select-portal')).toBeVisible();
});

test('Case router auto-opens a queue link exactly once', async ({ page }) => {
  await page.goto('/demo/crm/index.html?scripts=router#/queue');
  await expect(page).toHaveURL(/#\/case\/900123/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/queue/);
  await expect(page).toHaveURL(/#\/case\/900124/, { timeout: 15000 });
});

test('Scope Bridge advances the digest-gated cascade', async ({ page }) => {
  page.on('dialog', d => d.accept('555123'));
  await bootPortal(page, '/demo/portal/index.html?scripts=scopebridge&form=standard#/compliance/profile/900123/notes');
  await page.keyboard.press('Alt+s');
  await expect(page.locator('select[ng-model="ctrl.note.team"]')).toHaveValue('number:11');
  await expect(page.locator('select[ng-model="ctrl.note.category"]')).toHaveValue('number:51');
  await expect(page.locator('select[ng-model="ctrl.note.disposition"]')).toHaveValue('number:61');
  await expect.poll(async () => page.locator('#description-field').inputValue()).toContain('555123');
});

test('Automated Translation submits only after the model registers', async ({ page }) => {
  await bootPortal(page, '/demo/portal/index.html?scripts=translation#/compliance/profile/900123/translation');
  await expect(page.locator('.trans-row')).toHaveCount(1);
  await page.keyboard.press('Alt+u');
  await expect(page.locator('.trans-row')).toHaveCount(2);
  await expect(page.locator('.trans-row').last()).toContainText('Native Speaker');
});

test('Context multi tool approves a standard requirement end to end', async ({ page }) => {
  await bootPortal(page, '/demo/portal/index.html?scripts=multitool#/compliance/profile/900123/requirements');
  // The Element Auto-Clicker case demo is gated to its own scenario.
  await expect(page.locator('#auto-case-demo')).toHaveCount(0);
  await page.locator('.req-row', { hasText: 'Address Verification (POR)' }).click();
  // The multi-tool reads `.selected-requirement` synchronously on Ctrl+Q — wait for
  // the click's digest to mark the row so the hotkey never races the selection.
  await expect(page.locator('.req-row.selected-requirement', { hasText: 'Address Verification (POR)' })).toHaveCount(1);
  await page.keyboard.press('Control+q');
  // The cleanup theme renders the status as `.req-status` (plain text, not a `.pill`).
  await expect(
    page.locator('.req-row', { hasText: 'Address Verification (POR)' }).locator('.req-status')
  ).toHaveText('Approved');
});

test('Highlighter marks the risk flags already on the page (whole-word, no inject UI)', async ({ page }) => {
  await bootPortal(page, '/demo/portal/index.html?scripts=highlighter&scenario=highlighter#/compliance/profile/900123/signals');
  await expect(page.locator('mark.alert-highlighter-mark:visible').first()).toBeVisible();
  const seeded = await page.locator('mark.alert-highlighter-mark').count();
  expect(seeded).toBeGreaterThan(5);
  // The demo is about highlighting existing text: no note-injection controls remain,
  // and the guide asks for no page click (the scenario needs no interaction).
  await expect(page.locator('.sig-controls')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Inject note now' })).toHaveCount(0);
  await expect(page.locator('#demo-hud')).not.toContainText('Click anywhere on the page');
  await expect(page.locator('#demo-hud')).not.toContainText('Inject note');
});

test('Tag Automation waits for cross-frame network idle, then saves a rule', async ({ page }) => {
  await bootPortal(page, '/demo/portal/index.html?scripts=tagautomation&scenario=tagautomation#/profile/900123/overview');
  await page.keyboard.press('Alt+c');
  await expect(page).toHaveURL(/GeneralInfo/);
  await expect(page.locator('.rule-row')).toHaveCount(3, { timeout: 60000 });
  await expect(page.locator('.rule-row').first()).toContainText('Periodic review');
});

test('Account Restriction pierces Shadow DOM and iframe, then copies the reference', async ({ page }) => {
  page.on('dialog', d => d.accept('Passport 12345678'));
  await page.goto('/demo/crm/index.html?scripts=restriction#/customer/900127');
  await page.waitForSelector('[data-action="openRestrictionModal"]');
  await page.keyboard.press('Alt+v');
  await expect(page.locator('#rxAcctState')).toHaveText('Restricted', { timeout: 60000 });
  await expect(page.locator('#hud-clips')).toContainText('12345678');
});

test('Compliance level updater raises the tier in a popup window, then closes it', async ({ page, context }) => {
  // The launcher opens this scenario via window.open so window.close() is permitted.
  // We reproduce that exactly: click the real launcher button (a user gesture).
  await page.goto('/demo/index.html');

  // Arm a same-origin witness on every page in the context (opener + popups). It mirrors
  // to localStorage (shared with the opener tab, which stays alive after the popup closes):
  // whether the portal finished booting, whether the tier modal opened, and the header text
  // whenever it shows Tier-3. This distinguishes "the automation ran and succeeded" from
  // "the popup closed early for some other reason". No userscript or demo code touched.
  await context.addInitScript(() => {
    const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
    window.addEventListener('DOMContentLoaded', () => {
      if (!location.pathname.endsWith('/portal/index.html')) return;
      const record = () => {
        try {
          if (document.querySelector('#edit-compliance-level')) set('tier_booted', 'yes');
          const modal = document.querySelector('[aria-label="Edit compliance level"]');
          if (modal) set('tier_modal_open', 'yes');
          const el = document.querySelector('#header-compliance-level');
          if (el && el.textContent.indexOf('Tier-3') !== -1) set('tier_witness', el.textContent.trim());
        } catch (e) {}
      };
      new MutationObserver(record).observe(document.documentElement, { subtree: true, childList: true, characterData: true });
      record();
    });
  });

  const popupPromise = context.waitForEvent('page');
  await page.locator('div.card', { hasText: 'Compliance level updater' }).locator('button.launch').click();
  const popup = await popupPromise;

  // Success path: after saving Tier-3 the script closes its own window.
  await expect.poll(() => popup.isClosed(), { timeout: 45000 }).toBe(true);

  // The witness must have caught Tier-3 — proves the update happened, not just close-on-error.
  // If it didn't, fail with diagnostic detail (did the modal open? did the script run?).
  const witness = await page.evaluate(() => localStorage.getItem('tier_witness'));
  if (!witness || witness.indexOf('Tier-3') === -1) {
    const diag = await page.evaluate(() => ({
      booted: localStorage.getItem('tier_booted'),
      modalOpen: localStorage.getItem('tier_modal_open')
    }));
    expect(
      { witness, ...diag },
      'popup closed without the witness ever seeing Tier-3'
    ).toEqual(expect.objectContaining({ witness: expect.stringContaining('Tier-3') }));
  }
  expect(witness).toContain('Tier-3');
});

test('Cross-Frame Signal Relay broadcasts GM signals into the iframe, which pastes and saves', async ({ page }) => {
  await page.goto('/demo/crm/index.html?scripts=crossframe#/case/900123/split');
  const frame = page.frameLocator('iframe');
  await frame.locator('#inputLogIdField').waitFor({ state: 'visible', timeout: 30000 });
  // Give the iframe's userscript a moment to register its GM_addValueChangeListener.
  await page.waitForTimeout(750);
  // Alt+A fires on the TOP page; the log panel lives in the iframe.
  await page.keyboard.press('Alt+a');
  // The signal reaches the iframe: it submits, pastes (retrying the dropped first attempt) and saves.
  await expect(frame.locator('.rich-text-editor')).toContainText('Account Cleared', { timeout: 30000 });
  await expect(page.locator('#hud-log')).toContainText('PASTE_VERIFY_SAVE');
  await expect(page.locator('#hud-log')).toContainText('Case saved & closed.');
  // The iframe posts mock-case-saved; the top page returns to the queue.
  await expect(page).toHaveURL(/#\/queue/, { timeout: 30000 });
});

test('Sanctions Autofill reads the clipboard, bridges the cascade and fills Subject + Description', async ({ page }) => {
  page.on('dialog', d => d.accept(LOW_HIT)); // fallback if clipboard read is denied
  await bootPortal(page, '/demo/portal/index.html?scripts=sanctionsfill&form=sanctions#/compliance/profile/900123/notes');
  await page.evaluate(t => navigator.clipboard.writeText(t), LOW_HIT);
  await page.keyboard.press('Alt+e');
  await expect(page.locator('#Subject')).toHaveValue('Sanctions indication - document/s requested', { timeout: 60000 });
  await expect(page.locator('#Description')).toHaveValue(/ID Place of birth/, { timeout: 60000 });
  await expect(page.locator('#Description')).toHaveValue(/REGION C/);
  await expect(page.locator('#Description')).toHaveValue(/PROCEDURE_C/);
  await expect(page.locator('#hud-clips')).toContainText('PROCEDURE_C');
});

test('Transliterator normalizes international characters to ASCII and copies the result', async ({ page }) => {
  page.on('dialog', d => d.accept('İstanbul Çelik Łódź'));
  await bootPortal(page, '/demo/portal/index.html?scripts=transliterator&scenario=transliterator#/compliance/profile/900123/signals');
  await page.keyboard.press('Alt+t');
  await expect(page.locator('#hud-clips')).toContainText('Istanbul Celik Lodz');
});

test('Auto-Open Reviews opens a review once and survives back-navigation via sessionStorage dedupe', async ({ page, context }) => {
  await page.goto('/demo/index.html');
  const card = page.locator('div.card', { hasText: 'Auto-Open Reviews' });
  const [p] = await Promise.all([
    context.waitForEvent('page'),
    card.locator('.launch').click(),
  ]);
  // The first matching review auto-opens -> requirements route.
  await expect(p).toHaveURL(/requirements/, { timeout: 30000 });
  const key = await p.evaluate(() => sessionStorage.getItem('auto_review_opened_900123'));
  expect(key).not.toBeNull();
  // Back to the overview: the dedupe key must prevent a second auto-open.
  await p.goBack();
  await p.waitForTimeout(2500);
  await expect(p).toHaveURL(/overview/);
});

test('Element Auto-Clicker opens the hidden case for review exactly once', async ({ page, context }) => {
  // Witness: count clicks on the workflow chip, mirrored to localStorage.
  await context.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
      const sel = 'span[ng-if*="workflowLinks.length == 1"]';
      const attach = () => {
        const chip = document.querySelector(sel);
        if (chip && !chip.__counted) {
          chip.__counted = true;
          chip.addEventListener('click', () => {
            const n = parseInt(localStorage.getItem('chip_clicks') || '0', 10) + 1;
            localStorage.setItem('chip_clicks', String(n));
          });
        }
      };
      new MutationObserver(attach).observe(document.documentElement, { subtree: true, childList: true });
      attach();
    });
  });
  await page.goto('/demo/index.html');
  const card = page.locator('div.card', { hasText: 'Element Auto-Clicker' });
  const [p] = await Promise.all([
    context.waitForEvent('page'),
    card.locator('.launch').click(),
  ]);
  // Chip un-hides after ~2.5 s and is clicked exactly once.
  await expect.poll(() => p.evaluate(() => localStorage.getItem('chip_clicks')), { timeout: 30000 }).toBe('1');

  // The automated click opens the case and leaves a visible attribution trail.
  await expect(p.locator('#case-review-panel')).toBeVisible();
  await expect(p.locator('#case-review-panel')).toContainText('Test Personsson');
  await expect(p.locator('#case-review-panel')).toContainText('LOW-confidence name match');
  await expect(p.locator('#case-review-locked')).toHaveCount(0);
  // The cleanup theme names the control `.workflow-action` and its state `.wf-state`
  // (formerly `.workflow-chip` / `.wf-auto-badge`). Wait for them before reading text.
  await expect(p.locator('.workflow-action')).toBeVisible();
  await expect(p.locator('.wf-state')).toBeVisible();
  await expect(p.locator('.workflow-action')).toContainText('opened automatically');
  await expect(p.locator('#hud-log')).toContainText('opened automatically');

  // Barebones: the auto-open is communicated statically — no animation, transition or shadow.
  const styleOf = sel => p.locator(sel).evaluate(el => {
    const s = getComputedStyle(el);
    return { animation: s.animationName, transition: s.transitionDuration, shadow: s.boxShadow };
  });
  expect(await styleOf('.workflow-action')).toEqual({ animation: 'none', transition: '0s', shadow: 'none' });
  expect(await styleOf('#case-review-panel')).toEqual({ animation: 'none', transition: '0s', shadow: 'none' });

  await p.waitForTimeout(2500); // prove there is no second click
  expect(await p.evaluate(() => localStorage.getItem('chip_clicks'))).toBe('1');

  // Back/revisit inside the same page load must not click again; the case stays open.
  await p.evaluate(() => { location.hash = '#/compliance/profile/900123/notes'; });
  await expect(p.locator('textarea[ng-model="ctrl.note.description"]')).toBeVisible();
  await p.evaluate(() => { location.hash = '#/compliance/profile/900123/requirements'; });
  await p.waitForTimeout(3500);
  expect(await p.evaluate(() => localStorage.getItem('chip_clicks'))).toBe('1');
  await expect(p.locator('#case-review-panel')).toBeVisible();
  await expect(p.locator('.workflow-action')).toContainText('opened automatically');
});

test('Element Auto-Clicker case stays closed until the userscript performs the click', async ({ page }) => {
  // Block only the userscript: without it, the same page must never open the case by itself.
  await page.route(
    url => decodeURIComponent(url.pathname).endsWith('/Element Auto-Clicker.js'),
    route => route.abort()
  );
  await page.goto('/demo/portal/index.html?scripts=elementclicker&scenario=elementclicker#/compliance/profile/900123/requirements');
  await page.locator('#bootOverlay').waitFor({ state: 'hidden', timeout: 45000 });
  await expect(page.locator('#case-review-locked')).toBeVisible();
  await expect(page.locator('.workflow-action')).toBeVisible();
  await expect(page.locator('.workflow-action')).toContainText('Open case for review');
  await page.waitForTimeout(4000);
  // The action un-hides after ~2.5 s, but with no userscript nothing clicks it.
  await expect(page.locator('.workflow-action .wf-action')).toBeVisible();
  await expect(page.locator('#case-review-locked')).toBeVisible();
  await expect(page.locator('#case-review-panel')).toHaveCount(0);
  await expect(page.locator('.workflow-action')).not.toContainText('opened automatically');
});

test('ID extract & redirect parses the dirty URL, opens the portal overview and closes the backoffice tab', async ({ page, context }) => {
  await page.goto('/demo/index.html');
  const card = page.locator('div.card', { hasText: 'ID extract & redirect' });
  const [backoffice] = await Promise.all([
    context.waitForEvent('page'),
    card.locator('.launch').click(),
  ]);
  // The backoffice script opens the portal overview in a sized popup...
  const portal = await context.waitForEvent('page', { timeout: 30000 });
  await expect(portal).toHaveURL(/\/portal\/index\.html.*overview/, { timeout: 30000 });
  // ...and closes its own tab.
  await expect.poll(() => backoffice.isClosed(), { timeout: 30000 }).toBe(true);
});

test('Compliance level updater shows the result panel and countdown; Keep open holds the window, Close now closes it', async ({ page, context }) => {
  await page.goto('/demo/index.html');
  const popupPromise = context.waitForEvent('page');
  await page.locator('div.card', { hasText: 'Compliance level updater' }).locator('button.launch').click();
  const popup = await popupPromise;

  // Before any close: a plain result panel with the concrete outcome and the
  // explicit statement that the script called window.close().
  const panel = popup.locator('#demo-close-notice');
  await expect(panel).toBeVisible({ timeout: 30000 });
  await expect(panel.locator('.close-count')).toContainText(/closes in \d+ s/);
  // The countdown is visible: the number actually ticks down.
  const firstCount = await panel.locator('.close-count').textContent();
  await expect(panel.locator('.close-count')).not.toHaveText(firstCount, { timeout: 3000 });

  // Keep open cancels the countdown — the window survives past the default delay.
  await panel.getByRole('button', { name: 'Keep open' }).click();
  await expect(panel.locator('.close-count')).toContainText('stays open');
  await expect(panel.locator('.close-title')).toContainText('window.close() called');
  await expect(panel.locator('.close-result')).toContainText('Tier-1 -> Tier-3');
  await expect(panel.locator('.close-result')).toContainText('header verified');
  await expect(popup.locator('#hud-log')).toContainText('window.close() called by the script');
  await popup.waitForTimeout(8000); // default countdown is 7 s — it must NOT close now
  expect(popup.isClosed()).toBe(false);
  // The script's own about:blank fallback must not wipe the inspectable page.
  await expect(popup.locator('#header-compliance-level')).toContainText('Tier-3');

  // The completion record reached the launcher before the close.
  const runLine = page.locator('#last-run-levelupdater');
  await expect(runLine).toContainText('Compliance level updater');
  await expect(runLine).toContainText('Tier-1 -> Tier-3');
  await expect(runLine).toContainText('header verified');

  // Close now performs the real, original close.
  await panel.getByRole('button', { name: 'Close now' }).click();
  await expect.poll(() => popup.isClosed(), { timeout: 15000 }).toBe(true);
});

test('ID extract & redirect shows the extracted-ID panel, closes by default and records on the launcher', async ({ page, context }) => {
  await page.goto('/demo/index.html');
  const card = page.locator('div.card', { hasText: 'ID extract & redirect' });
  const [backoffice] = await Promise.all([
    context.waitForEvent('page'),
    card.locator('.launch').click(),
  ]);
  const portal = await context.waitForEvent('page', { timeout: 30000 });
  await expect(portal).toHaveURL(/\/portal\/index\.html.*overview/, { timeout: 30000 });

  // Result panel: concrete outcome + the window.close() statement + countdown.
  const panel = backoffice.locator('#demo-close-notice');
  await expect(panel).toBeVisible({ timeout: 15000 });
  await expect(panel.locator('.close-title')).toContainText('window.close() called');
  await expect(panel.locator('.close-result')).toContainText('Extracted ID 900123');
  await expect(panel.locator('.close-result')).toContainText('opened portal overview');
  await expect(panel.locator('.close-count')).toContainText(/closes in \d+ s/);
  await expect(backoffice.locator('#hud-log')).toContainText('window.open() called by the script');
  await expect(backoffice.locator('#hud-log')).toContainText('window.close() called by the script');

  // Default is still authentic: the tab closes on its own, well inside 30 s.
  await expect.poll(() => backoffice.isClosed(), { timeout: 30000 }).toBe(true);

  // The launcher keeps a plain completion record after the tab is gone...
  const runLine = page.locator('#last-run-idredirect');
  await expect(runLine).toContainText('ID extract & redirect');
  await expect(runLine).toContainText('Extracted ID 900123');
  await expect(runLine).toContainText('opened portal overview');
  // ...and it persists across a launcher reload (localStorage fallback).
  await page.reload();
  await expect(page.locator('#last-run-idredirect')).toContainText('Extracted ID 900123');
});

test('Compliance level updater reload-recovery path stays observable and still closes', async ({ page, context }) => {
  // Delay the userscript so the bench toggle can be ticked before it saves.
  await context.route(
    url => decodeURIComponent(url.pathname).endsWith('/Compliance level updater.js'),
    async route => { await new Promise(r => setTimeout(r, 4000)); await route.continue(); }
  );
  await page.goto('/demo/index.html');
  const popupPromise = context.waitForEvent('page');
  await page.locator('div.card', { hasText: 'Compliance level updater' }).locator('button.launch').click();
  const popup = await popupPromise;

  // Tick "Simulate post-save reload" before the (delayed) script runs its save.
  await popup.locator('#edit-compliance-level').waitFor({ state: 'visible', timeout: 30000 });
  await popup.locator('input[ng-model="ctrl.bench.reloadSave"]').check();

  // The script saves Tier-3, the page reloads, and the recovery path calls
  // window.close() immediately on load — the harness panel must explain it.
  const panel = popup.locator('#demo-close-notice');
  await expect(panel).toBeVisible({ timeout: 45000 });
  await expect(panel.locator('.close-result')).toContainText('Post-save reload detected');
  await expect(panel.locator('.close-title')).toContainText('window.close() called');
  // Default close still happens on the recovery path too.
  await expect.poll(() => popup.isClosed(), { timeout: 30000 }).toBe(true);
});

test('Case router shows an observable completion notice and launcher record', async ({ page, context }) => {
  await page.goto('/demo/index.html');
  const card = page.locator('div.card', { hasText: 'Case router' });
  const [p] = await Promise.all([
    context.waitForEvent('page'),
    card.locator('a.launch').click(),
  ]);
  await expect(p).toHaveURL(/#\/case\/900123/, { timeout: 15000 });
  // The auto-open is too fast to watch live, so the harness surfaces it: a plain
  // result panel with a countdown, Keep open / Dismiss controls, and a HUD log.
  const notice = p.locator('#demo-close-notice');
  await expect(notice).toContainText('case opened automatically');
  await expect(notice.locator('.close-result')).toContainText('Case router opened case 900123');
  await expect(notice.locator('.close-count')).toContainText('dismisses in');
  await expect(p.locator('#hud-log')).toContainText('Case router auto-opened case 900123');
  await notice.getByRole('button', { name: 'Keep open' }).click();
  await expect(notice.locator('.close-count')).toContainText('kept open');
  // The launcher record arrives via the localStorage storage event (noopener tab).
  await expect(page.locator('#last-run-router')).toContainText('Case router opened case 900123');
  await p.close();
});

test('Auto-Open Reviews shows an observable completion notice and launcher record', async ({ page, context }) => {
  await page.goto('/demo/index.html');
  const card = page.locator('div.card', { hasText: 'Auto-Open Reviews' });
  const [p] = await Promise.all([
    context.waitForEvent('page'),
    card.locator('a.launch').click(),
  ]);
  await expect(p).toHaveURL(/requirements/, { timeout: 30000 });
  const notice = p.locator('#demo-close-notice');
  await expect(notice).toContainText('review opened automatically');
  await expect(notice.locator('.close-result')).toContainText('Auto-opened review');
  await expect(p.locator('#hud-log')).toContainText('Auto-Open Reviews opened');
  await notice.getByRole('button', { name: 'Keep open' }).click();
  await expect(notice.locator('.close-count')).toContainText('kept open');
  await expect(page.locator('#last-run-autoopen')).toContainText('Auto-opened review');
  await p.close();
});