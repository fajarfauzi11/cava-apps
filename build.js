#!/usr/bin/env node
'use strict';
// Generator statis CavaApps. Sumber data tunggal: data/apps/<slug>.json
// Build GAGAL (exit 1) bila data rusak atau pagar dist dilanggar.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { validateApp } = require('./lib/validate');
const T = require('./lib/templates');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const fail = (msgs) => { console.error('BUILD GAGAL:\n - ' + [].concat(msgs).join('\n - ')); process.exit(1); };
const FORBIDDEN = [/adsterra/i, /\.apk["'\s<]/i]; // nama jaringan iklan & tautan APK langsung di dist

const site = readJson(path.join(ROOT, 'data/site.json'));
const categories = readJson(path.join(ROOT, 'data/categories.json'));
const dir = path.join(ROOT, 'data/apps');
const errors = [];
const slugs = new Set();
const all = [];
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
  let app;
  try { app = readJson(path.join(dir, f)); } catch (e) { errors.push(`${f}: JSON tidak valid (${e.message})`); continue; }
  errors.push(...validateApp(app, f, categories.map((c) => c.slug), site.allowedDownloadHosts || []));
  if (slugs.has(app.slug)) errors.push(`${f}: slug ganda`);
  slugs.add(app.slug); all.push(app);
}
if (errors.length) fail(errors);
if (process.argv.includes('--validate-only')) { console.log(`OK: ${all.length} app valid`); process.exit(0); }

const apps = all.filter((a) => a.visibility === 'public');
const hash = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
fs.mkdirSync(path.join(DIST, 'app'), { recursive: true });
const css = fs.readFileSync(path.join(ROOT, 'src/style.css'), 'utf8');
const js = fs.readFileSync(path.join(ROOT, 'src/gate.js'), 'utf8');
const assets = { css: `style.${hash(css)}.css`, js: `gate.${hash(js)}.js` };
fs.writeFileSync(path.join(DIST, 'assets', assets.css), css);
fs.writeFileSync(path.join(DIST, 'assets', assets.js), js);
for (const f of fs.readdirSync(path.join(ROOT, 'public'))) fs.copyFileSync(path.join(ROOT, 'public', f), path.join(DIST, f));

const out = (rel, html) => fs.writeFileSync(path.join(DIST, rel), html);
const base = { site, categories, assets, apps };
// cleanUrls: /game-offline <- game-offline.html, /app/<slug> <- app/<slug>.html
out('index.html', T.home({ ...base, hasGate: false }));
for (const c of categories) out(`${c.slug}.html`, T.category({ ...base, hasGate: false }, c, apps.filter((a) => a.category === c.slug)));
for (const a of apps) {
  const cat = categories.find((c) => c.slug === a.category);
  out(`app/${a.slug}.html`, T.appPage({ ...base, hasGate: true }, a, cat).replace('</main>', `</main>${T.gate(base)}`).replace('<body>\n', '<body>\n') );
}
out('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
const urls = ['/', ...categories.map((c) => '/' + c.slug), ...apps.map((a) => '/app/' + a.slug)];
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${site.url}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
out('404.html', T.layout({ ...base, hasGate: false }, { title: 'Halaman tidak ditemukan', path: '/404', body: '<h1>Halaman tidak ditemukan</h1><p><a href="/">Kembali ke beranda</a></p>' }));

// verifyDist: pagar akhir
const bad = [];
(function walk(d) {
  for (const n of fs.readdirSync(d)) {
    const p = path.join(d, n);
    if (fs.statSync(p).isDirectory()) { walk(p); continue; }
    if (/\.(apk|obb|aab)$/i.test(n)) bad.push(`berkas biner terlarang di dist: ${p}`);
    if (/\.(html|js|css|xml|txt)$/.test(n)) { const s = fs.readFileSync(p, 'utf8'); for (const re of FORBIDDEN) if (re.test(s)) bad.push(`pola terlarang ${re} di ${path.relative(DIST, p)}`); }
  }
})(DIST);
for (const a of apps) if (!fs.existsSync(path.join(DIST, 'app', a.slug + '.html'))) bad.push('halaman hilang: ' + a.slug);
if (bad.length) fail(bad);
console.log(`OK: ${apps.length} app publik (${all.length - apps.length} draft), dist siap.`);
