const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ baseURL: 'http://localhost:8080', viewport:{width:1440,height:900}, permissions:['clipboard-read','clipboard-write'] });
  const page = await ctx.newPage();
  await page.goto('/demo/portal/index.html?scripts=scopebridge&form=standard#/compliance/profile/900123/notes');
  await page.waitForTimeout(4000);
  const info = await page.evaluate(() => {
    return [...document.querySelectorAll('#portalApp .card')].map(c => {
      const r = c.getBoundingClientRect();
      const cs = getComputedStyle(c);
      let hiddenAncestor = null, p = c;
      while (p && p !== document.documentElement) {
        const s = getComputedStyle(p);
        if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) { hiddenAncestor = p.id || p.className || p.tagName; break; }
        p = p.parentElement;
      }
      return { text: (c.textContent||'').slice(0,60).replace(/\s+/g,' '), w: r.width, h: r.height, x: r.x, y: r.y, disp: cs.display, vis: cs.visibility, op: cs.opacity, hiddenAncestor };
    });
  });
  console.log(JSON.stringify(info, null, 1));
  await b.close();
  process.exit(0);
})();
