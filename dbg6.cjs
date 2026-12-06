const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1440,height:900}});
  const p = await ctx.newPage();
  p.on('close', () => console.log('[close]'));
  p.on('request', r => console.log('[req]', r.frame() === p.mainFrame() ? 'MAIN' : 'sub', r.method(), r.url().slice(0,130)));
  try {
    await p.goto('http://localhost:8080/demo/portal/index.html?scripts=none#/compliance/profile/900123/notes', {timeout:30000});
    await p.waitForTimeout(4000);
  } catch (e) { console.log('ERR', String(e).slice(0,150)); }
  await b.close();
})().catch(e => { console.log('FATAL', String(e).slice(0,300)); process.exit(1); });
