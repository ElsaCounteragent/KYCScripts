#!/usr/bin/env node
/* Builds _site for GitHub Pages: landing page + demo + the userscripts it loads. */
'use strict';
const fs = require('fs');
const path = require('path');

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

const landing = path.join(root, 'index.html');
if (fs.existsSync(landing)) fs.copyFileSync(landing, path.join(out, 'index.html'));

const media = path.join(root, 'docs', 'media');
if (fs.existsSync(media)) fs.cpSync(media, path.join(out, 'docs', 'media'), { recursive: true });

fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('Built _site (landing page + demo + userscripts)');