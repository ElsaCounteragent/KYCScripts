const { test, expect } = require('@playwright/test');
const BASE = process.env.DEPLOYED_URL;
test.skip(!BASE, 'set DEPLOYED_URL to run against the deployed site');

test('deployed portal boots AngularJS', async ({ page }, testInfo) => {
  const bad = [], errors = [];
  page.on('requestfailed', r => bad.push(`${r.failure() && r.failure().errorText} ${r.url()}`));
  page.on('response', r => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(`${BASE}/demo/portal/index.html?scripts=scopebridge#/compliance/profile/900123/notes`,
    { waitUntil: 'load', timeout: 60000 });

  const booted = await page.waitForFunction(() => !!window.angular, null, { timeout: 30000 })
    .then(() => true).catch(() => false);

  const notice = await page.locator('#angularNotice').textContent().catch(() => '');
  const report = `URL: ${page.url()}\nbooted: ${booted}\nnotice: ${(notice || '').trim()}\n\nfailed requests:\n${bad.join('\n') || '(none)'}\n\nconsole errors:\n${errors.join('\n') || '(none)'}`;
  await testInfo.attach('deployed-boot-report', { body: report, contentType: 'text/plain' });
  console.log(report);

  expect(bad, 'no failed/4xx requests on the deployed site').toEqual([]);
  expect(booted, 'window.angular must exist on the deployed site').toBe(true);
});