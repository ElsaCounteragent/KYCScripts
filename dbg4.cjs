const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1440,height:900}});
  const p = await ctx.newPage();
  p.on('crash', () => console.log('[CRASH] page crashed'));
  p.on('close', () => console.log('[close] page closed'));
  p.on('request', r => { if (r.url().indexOf('/api/') !== -1) console.log('[req]', r.method(), r.url().slice(0,140)); });
  p.on('response', r => { if (r.url().indexOf('/api/') !== -1) console.log('[res]', r.status(), r.url().slice(0,140)); });
  try {
    await p.goto('http://localhost:8080/demo/portal/index.html?scripts=none#/compliance/profile/900123/notes', {timeout:30000});
    console.log('goto done');
    await p.waitForTimeout(5000);
    console.log('cards:', await p.locator('#portalApp .card').count());
  } catch (e) { console.log('ERR', String(e).slice(0,200)); }
  await b.close();
})().catch(e => { console.log('FATAL', String(e).slice(0,300)); process.exit(1); });
