const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ baseURL: 'http://localhost:8080', viewport:{width:1440,height:900}, permissions:['clipboard-read','clipboard-write'] });
  const page = await ctx.newPage();
  await page.goto('/demo/portal/index.html?scripts=scopebridge&form=standard#/compliance/profile/900123/notes');
  await page.waitForTimeout(5000);
  const shot = await page.screenshot({ path: '/tmp/portal-viewport.png' });
  console.log('screenshot ok, bytes=', shot.length);
  process.exit(0);
})();
