const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, '_site');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(root, 'demo'), path.join(out, 'demo'), { recursive: true });
for (const f of fs.readdirSync(root)) {
  if (f.endsWith('.js') && f !== 'playwright.config.js') {
    const p = path.join(root, f);
    if (fs.statSync(p).isFile()) fs.copyFileSync(p, path.join(out, f));
  }
}
console.log('Built _site (demo + userscripts)');
