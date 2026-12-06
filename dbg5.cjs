const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1440,height:900}});
  const p = await ctx.newPage();
  let closed = false;
  p.on('close', () => { closed = true; console.log('[close] page closed at', new Date().toISOString()); });
  try {
    await p.goto('http://localhost:8080/demo/portal/index.html?scripts=none#/compliance/profile/900123/notes', {timeout:30000});
    console.log('goto done');
    for (let i = 0; i < 10 && !closed; i++) {
      await p.waitForTimeout(1000).catch(()=>{});
      if (closed) break;
      const alive = await p.evaluate(() => 1).catch(() => 0);
      console.log('t=' + (i+1) + 's alive=' + alive);
      if (!alive) break;
    }
    if (!closed) console.log('cards:', await p.locator('#portalApp .card').count());
  } catch (e) { console.log('ERR', String(e).slice(0,200)); }
  await b.close();
})().catch(e => { console.log('FATAL', String(e).slice(0,300)); process.exit(1); });
