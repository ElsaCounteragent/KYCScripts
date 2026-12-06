const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  console.log('launched');
  const p = await b.newPage({viewport:{width:1440,height:900}});
  console.log('page created');
  await p.goto('http://localhost:8080/demo/portal/index.html', {waitUntil:'domcontentloaded'});
  console.log('goto ok, url=', p.url());
  await p.waitForTimeout(3000);
  console.log('title:', await p.title());
  await b.close();
})().catch(e => { console.log('FATAL', String(e).slice(0,500)); process.exit(1); });
