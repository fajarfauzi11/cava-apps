// Membuat tools/app-editor.html (satu berkas, offline) dengan validator, kategori, dan host dari repo.
// Jalankan ulang bila lib/validate.js, categories.json, atau allowedDownloadHosts berubah: node tools/build-editor.js
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const j = (p) => JSON.parse(fs.readFileSync(path.join(R, p), 'utf8'));
const safe = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
let t = fs.readFileSync(path.join(__dirname, 'editor.template.html'), 'utf8');
t = t.replace('/*__VALIDATE__*/', () => fs.readFileSync(path.join(R, 'lib/validate.js'), 'utf8').replace(/<\/script/gi, '<\\/script'))
  .replace('/*__CATS__*/', () => safe(j('data/categories.json')))
  .replace('/*__HOSTS__*/', () => safe(j('data/site.json').allowedDownloadHosts || []));
fs.writeFileSync(path.join(__dirname, 'app-editor.html'), t);
console.log('tools/app-editor.html dibuat');
