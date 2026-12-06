const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1440,height:900}});
  const p = await ctx.newPage();
  p.on('close', () => console.log('[close]'));
  await p.goto('http://localhost:8080/demo/portal/index.html?scripts=none#/compliance/profile/900123/notes', {timeout:30000});
  for (let i = 0; i < 5; i++) {
    await new Promise(r => setTimeout(r, 700));
    try {
      const info = await p.evaluate(() => ({
        url: location.href,
        ready: document.readyState,
        scripts: Array.from(document.scripts).map(s => s.src.split('/').pop()).join(','),
        hasAngular: typeof window.angular,
        portalAppChildren: document.getElementById('portalApp') ? document.getElementById('portalApp').children.length : -1,
        bodyLen: document.body.innerHTML.length
      }));
      console.log('poll'+i, JSON.stringify(info).slice(0,400));
    } catch (e) { console.log('poll'+i, 'gone:', String(e).slice(0,80)); break; }
  }
  await b.close();
})().catch(e => { console.log('FATAL', String(e).slice(0,300)); process.exit(1); });
