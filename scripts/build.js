/* Maakt dist/incognito.html: één bestand dat zonder server of internet werkt. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const map = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(map, p));
const hash = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;

const css = lees('style.css').toString().replace(/url\((fonts\/[^)]+)\)/g, (_, p) => `url(data:font/woff2;base64,${lees(p).toString('base64')})`);
const scripts = [];
const html = lees('index.html').toString()
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, p) => {
    const code = lees(p).toString();
    if (/<\/script/i.test(code)) throw new Error(`${p} bevat </script>`);
    scripts.push(hash(code));
    return `<script>${code}</script>`;
  })
  .replace("script-src 'self'", () => `script-src ${scripts.join(' ')}`)
  .replace("style-src 'self'", () => `style-src ${hash(css)}`)
  .replace("font-src 'self'", 'font-src data:');
fs.mkdirSync(path.join(map, 'dist'), { recursive: true });
fs.writeFileSync(path.join(map, 'dist/incognito.html'), html);
console.log(`dist/incognito.html, ${Math.round(html.length / 1024)} kB`);
