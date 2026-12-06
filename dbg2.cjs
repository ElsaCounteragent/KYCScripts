const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1440,height:900}});
  const p = await ctx.newPage();
  p.on('console', m => console.log('[console]', m.type(), m.text().slice(0,300)));
  p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0,500)));
  p.on('requestfailed', r => console.log('[reqfail]', r.url().slice(0,120), r.failure() && r.failure().errorText));
  try {
    await p.goto('http://localhost:8080/demo/portal/index.html?scripts=scopebridge&form=standard#/compliance/profile/900123/notes', {timeout:30000});
    await p.waitForTimeout(8000);
    console.log('cards:', await p.locator('#portalApp .card').count());
    console.log('angular:', await p.evaluate(() => typeof window.angular));
    console.log('notice visible?', await p.evaluate(() => { const n=document.getElementById('angularNotice'); return n ? !n.classList.contains('hidden') : 'no-el'; }));
    console.log('body snippet:', await p.evaluate(() => document.body.innerText.slice(0,300)));
  } catch (e) { console.log('ERR', String(e).slice(0,300)); }
  await b.close();
})().catch(e => { console.log('FATAL', String(e).slice(0,500)); process.exit(1); });
