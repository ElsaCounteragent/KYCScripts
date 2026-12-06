# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: demo.spec.js >> Scope Bridge advances the digest-gated cascade
- Location: tests/demo.spec.js:80:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('#description-field')
Expected substring: "555123"
Received string:    ""
Timeout: 30000ms

Call log:
  - Expect "toContainText" locator('#description-field') with timeout 30000ms
  - waiting for locator('#description-field')
    3 × locator resolved to <textarea rows="9" id="description-field" ng-model="ctrl.note.description" class="ng-pristine ng-untouched ng-valid ng-empty"></textarea>
      - unexpected value ""
    60 × locator resolved to <textarea rows="9" id="description-field" ng-model="ctrl.note.description" class="ng-untouched ng-valid ng-not-empty ng-dirty ng-valid-parse"></textarea>
       - unexpected value ""

```

```yaml
- textbox: "900123 Review context: < STANDARD ACCOUNT REVIEW > Review Touch: < 2nd > Issues Found: None Actions Taken: approved documents (Ref: 555123). Data Comparison validated. Review outcome: Approved."
```

# Test source

```ts
  1   | const { test, expect } = require('@playwright/test');
  2   | 
  3   | const LOW_HIT =
  4   |   'Screening hit review. Customer Test Personsson (900123). Match confidence LOW. ' +
  5   |   'Suspected Region: REGION C. ID place of birth listed as REGION C. ' +
  6   |   'Please request updated documents from the customer.';
  7   | 
  8   | const RAW_NOTE =
  9   |   'Which touch is this review: <1st>\n' +
  10  |   'Issues found: Customer has Low Sanctions indication\n' +
  11  |   'Indication \u2013 <ID Place of birth>\n' +
  12  |   'Suspected Region \u2013 REGION C\n' +
  13  |   'Documents required \u2013 <Test Personsson> must have approved ID + POR outside of restricted jurisdiction.';
  14  | 
  15  | async function bootPortal(page, url) {
  16  |   await page.goto(url);
  17  |   await page.waitForSelector('#portalApp .card', { timeout: 45000 });
  18  | }
  19  | 
  20  | test('Sanctions UI extracts within the context window and compiles a template', async ({ page }) => {
  21  |   await page.goto('/demo/crm/index.html?scripts=sanctionsui#/case/900126');
  22  |   await page.keyboard.press('Alt+g');
  23  |   await page.waitForSelector('#sanctions-ui-container', { state: 'visible' });
  24  |   await page.fill('#input-string', LOW_HIT);
  25  |   await expect(page.locator('#region')).toHaveValue('REGION C');
  26  |   await expect(page.locator('#indication')).toHaveValue('ID Place of birth');
  27  |   await page.click('#generate-btn');
  28  |   await expect(page.locator('#generate-btn')).toHaveText('COPIED TO CLIPBOARD!');
  29  | });
  30  | 
  31  | test('Sanctions UI ignores a distant keyword (false positive control)', async ({ page }) => {
  32  |   await page.goto('/demo/crm/index.html?scripts=sanctionsui#/case/900126');
  33  |   await page.keyboard.press('Alt+g');
  34  |   await page.waitForSelector('#sanctions-ui-container', { state: 'visible' });
  35  |   await page.fill('#input-string',
  36  |     'Queue note: REGION B watchlist batch 12 processed overnight. All entries in this batch were ' +
  37  |     'auto-cleared by the screening engine and no manual action is required at this stage. ' +
  38  |     'Separately, the customer uploaded a new ID for the unrelated name-change task.');
  39  |   await expect(page.locator('#region')).toHaveValue('REGION B');
  40  |   await expect(page.locator('#indication')).toHaveValue('');
  41  | });
  42  | 
  43  | test('Compliance Note synthesizes a template with a live DOM-scanned customer ID', async ({ page }) => {
  44  |   page.on('dialog', d => d.accept('555123'));
  45  |   await page.goto('/demo/crm/index.html?scripts=note#/case/900125');
  46  |   await page.keyboard.press('Alt+r');
  47  |   await page.fill('#compliance-input-text', RAW_NOTE);
  48  |   await page.getByRole('button', { name: 'Synthesize & Copy' }).click();
  49  |   await expect(page.locator('#hud-clips')).toContainText('cust_900125');
  50  |   await expect(page.locator('#hud-clips')).toContainText('PROCEDURE_C');
  51  | });
  52  | 
  53  | test('Verified Paste Loop & Save Slam verifies the paste, retries the dropped attempt, then saves', async ({ page }) => {
  54  |   page.on('dialog', d => d.accept('555123'));
  55  |   await page.goto('/demo/crm/index.html?scripts=macro01#/case/900123');
  56  |   await page.waitForSelector('#inputLogIdField');
  57  |   await page.keyboard.press('Alt+v');
  58  |   await expect(page.locator('#hud-log')).toContainText('DROPPED paste attempt 1');
  59  |   await expect(page.locator('#hud-log')).toContainText('Case saved & closed.');
  60  |   await expect(page.locator('#hud-clips')).toContainText('PROCEDURE_01');
  61  | });
  62  | 
  63  | test('Queue Transfer drives a body-portaled dropdown and stops for the human', async ({ page }) => {
  64  |   await page.goto('/demo/crm/index.html?scripts=queue#/case/900124');
  65  |   await page.waitForSelector('#Case_Status_input');
  66  |   await page.keyboard.press('Alt+y');
  67  |   await expect(page.locator('#Case_Status_input')).toHaveValue('Transferred');
  68  |   await expect(page.locator('#Case_LogDescription_input')).toHaveValue('Transferred to relevant team');
  69  |   await expect(page.locator('.custom-select-portal')).toBeVisible();
  70  | });
  71  | 
  72  | test('Case router auto-opens a queue link exactly once', async ({ page }) => {
  73  |   await page.goto('/demo/crm/index.html?scripts=router#/queue');
  74  |   await expect(page).toHaveURL(/#\/case\/900123/);
  75  |   await page.goBack();
  76  |   await expect(page).toHaveURL(/#\/queue/);
  77  |   await expect(page).toHaveURL(/#\/case\/900124/, { timeout: 15000 });
  78  | });
  79  | 
  80  | test('Scope Bridge advances the digest-gated cascade', async ({ page }) => {
  81  |   page.on('dialog', d => d.accept('555123'));
  82  |   await bootPortal(page, '/demo/portal/index.html?scripts=scopebridge&form=standard#/compliance/profile/900123/notes');
  83  |   await page.keyboard.press('Alt+s');
  84  |   await expect(page.locator('select[ng-model="ctrl.note.team"]')).toHaveValue('number:11');
  85  |   await expect(page.locator('select[ng-model="ctrl.note.category"]')).toHaveValue('number:51');
  86  |   await expect(page.locator('select[ng-model="ctrl.note.disposition"]')).toHaveValue('number:61');
> 87  |   await expect(page.locator('#description-field')).toContainText('555123');
      |                                                    ^ Error: expect(locator).toContainText(expected) failed
  88  | });
  89  | 
  90  | test('Automated Translation submits only after the model registers', async ({ page }) => {
  91  |   await bootPortal(page, '/demo/portal/index.html?scripts=translation#/compliance/profile/900123/translation');
  92  |   await expect(page.locator('.trans-row')).toHaveCount(1);
  93  |   await page.keyboard.press('Alt+u');
  94  |   await expect(page.locator('.trans-row')).toHaveCount(2);
  95  |   await expect(page.locator('.trans-row').last()).toContainText('Native Speaker');
  96  | });
  97  | 
  98  | test('Context multi tool approves a standard requirement end to end', async ({ page }) => {
  99  |   await bootPortal(page, '/demo/portal/index.html?scripts=multitool#/compliance/profile/900123/requirements');
  100 |   await page.locator('.req-row', { hasText: 'Address Verification (POR)' }).click();
  101 |   await page.keyboard.press('Control+q');
  102 |   await expect(
  103 |     page.locator('.req-row', { hasText: 'Address Verification (POR)' }).locator('.pill')
  104 |   ).toHaveText('Approved');
  105 | });
  106 | 
  107 | test('Highlighter marks seeded and asynchronously injected risk flags', async ({ page }) => {
  108 |   await bootPortal(page, '/demo/portal/index.html?scripts=highlighter&scenario=highlighter#/compliance/profile/900123/signals');
  109 |   await expect(page.locator('mark.alert-highlighter-mark').first()).toBeVisible();
  110 |   const seeded = await page.locator('mark.alert-highlighter-mark').count();
  111 |   expect(seeded).toBeGreaterThan(5);
  112 |   await page.getByRole('button', { name: 'Inject note now' }).click();
  113 |   await expect.poll(async () => page.locator('mark.alert-highlighter-mark').count()).toBeGreaterThan(seeded);
  114 | });
  115 | 
  116 | test('Tag Automation waits for cross-frame network idle, then saves a rule', async ({ page }) => {
  117 |   await bootPortal(page, '/demo/portal/index.html?scripts=tagautomation&scenario=tagautomation#/profile/900123/overview');
  118 |   await page.keyboard.press('Alt+c');
  119 |   await expect(page).toHaveURL(/GeneralInfo/);
  120 |   await expect(page.locator('.rule-row')).toHaveCount(3, { timeout: 60000 });
  121 |   await expect(page.locator('.rule-row').first()).toContainText('Periodic review');
  122 | });
  123 | 
  124 | test('Account Restriction pierces Shadow DOM and iframe, then copies the reference', async ({ page }) => {
  125 |   page.on('dialog', d => d.accept('Passport 12345678'));
  126 |   await page.goto('/demo/crm/index.html?scripts=restriction#/customer/900127');
  127 |   await page.waitForSelector('[data-action="openRestrictionModal"]');
  128 |   await page.keyboard.press('Alt+v');
  129 |   await expect(page.locator('#rxAcctState')).toHaveText('Restricted', { timeout: 60000 });
  130 |   await expect(page.locator('#hud-clips')).toContainText('12345678');
  131 | });
```