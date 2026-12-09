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
const DIST = process.env.CAVA_OUT ? path.resolve(process.env.CAVA_OUT) : path.join(ROOT, 'dist');
const DATA_APPS = process.env.CAVA_DATA ? path.resolve(process.env.CAVA_DATA) : path.join(ROOT, 'data/apps');
const TODAY = process.env.CAVA_TODAY || new Date().toISOString().slice(0, 10);
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const fail = (msgs) => { console.error('BUILD GAGAL:\n - ' + [].concat(msgs).join('\n - ')); process.exit(1); };
const FORBIDDEN = [/adsterra/i, /\.apk["'\s<]/i]; // nama jaringan iklan & tautan APK langsung di dist

const site = readJson(path.join(ROOT, 'data/site.json'));
const categories = readJson(path.join(ROOT, 'data/categories.json'));
const dir = DATA_APPS;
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
const ujs = fs.readFileSync(path.join(ROOT, 'src/ui.js'), 'utf8');
const rjs = fs.readFileSync(path.join(ROOT, 'src/report.js'), 'utf8');
const assets = { css: `style.${hash(css)}.css`, js: `gate.${hash(js)}.js`, report: `report.${hash(rjs)}.js`, ui: `ui.${hash(ujs)}.js` };
const indexJson = JSON.stringify(apps.map((a) => ({ slug: a.slug, name: a.name, dev: a.developer, desc: a.description, tag: T.tagline(a), cat: a.category, catName: categories.find((c) => c.slug === a.category).name, genres: a.genres || [], badges: T.badgesOf(a).map((b) => b[0]) })));
assets.index = `apps-index.${hash(indexJson)}.json`;
fs.writeFileSync(path.join(DIST, 'assets', assets.index), indexJson);
fs.writeFileSync(path.join(DIST, 'assets', assets.css), css);
fs.writeFileSync(path.join(DIST, 'assets', assets.js), js);
fs.writeFileSync(path.join(DIST, 'assets', assets.report), rjs);
fs.writeFileSync(path.join(DIST, 'assets', assets.ui), ujs);
for (const f of fs.readdirSync(path.join(ROOT, 'public'))) fs.copyFileSync(path.join(ROOT, 'public', f), path.join(DIST, f));

const out = (rel, html) => fs.writeFileSync(path.join(DIST, rel), html);
const base = { site, categories, assets, apps, today: TODAY };
// cleanUrls: /game-offline <- game-offline.html, /app/<slug> <- app/<slug>.html
out('index.html', T.home({ ...base, hasGate: false }));
for (const c of categories) out(`${c.slug}.html`, T.category({ ...base, hasGate: false }, c, apps.filter((a) => a.category === c.slug)));
for (const a of apps) {
  const cat = categories.find((c) => c.slug === a.category);
  out(`app/${a.slug}.html`, T.appPage({ ...base, hasGate: true }, a, cat).replace('</main>', `</main>${T.gate(base)}`).replace('<body>\n', '<body>\n') );
}
out('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
const legalSlugs = require('./lib/pages')(site).filter((p) => p.slug !== 'lapor').map((p) => '/' + p.slug);
const urls = ['/', ...categories.filter((c) => apps.some((a) => a.category === c.slug)).map((c) => '/' + c.slug), ...apps.map((a) => '/app/' + a.slug), ...legalSlugs, '/log-update'];
const lastmodOf = (a) => [a.added, ...a.versions.map((v) => v.date)].filter(Boolean).sort().pop();
const lm = {};
for (const a of apps) lm['/app/' + a.slug] = lastmodOf(a);
for (const c of categories) lm['/' + c.slug] = apps.filter((a) => a.category === c.slug).map(lastmodOf).filter(Boolean).sort().pop();
lm['/'] = Object.values(lm).filter(Boolean).sort().pop();
lm['/log-update'] = lm['/'];
const entry = (u) => `<url><loc>${site.url}${u}</loc>${lm[u] ? `<lastmod>${lm[u]}</lastmod>` : ''}</url>`;
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(entry).join('\n')}\n</urlset>\n`);
const dyn = (slug, title, body, noindex) => out(`${slug}.html`, T.layout({ ...base, hasGate: false }, { title, path: '/' + slug, noindex, body: `<p class="crumbs"><a href="/">Beranda</a> › ${T.esc(title)}</p><h1>${T.esc(title)}</h1>${body}` }));
dyn('cari', 'Cari', '<form action="/cari"><input type="search" name="q" id="q" class="hint" list="q-hist" autocomplete="off" style="width:100%;padding:8px"><datalist id="q-hist"></datalist></form><p id="q-info" class="muted hint"></p><div class="grid" id="list" data-mode="search"></div>', true);
dyn('favorit', 'Favorit', '<p class="muted hint">Disimpan di perangkat ini saja.</p><div class="grid" id="list" data-mode="fav"></div><p id="q-info" class="muted"></p>', true);
dyn('riwayat', 'Riwayat', '<p class="muted hint">App yang terakhir Anda buka, disimpan di perangkat ini saja. <button class="btn ghost" type="button" id="clear-hist">Hapus riwayat</button></p><div class="grid" id="list" data-mode="hist"></div><p id="q-info" class="muted"></p>', true);
const events = [];
for (const a of apps) { if (a.added) events.push([a.added, `<a href="/app/${a.slug}">${T.esc(a.name)}</a> ditambahkan`]); for (const v of a.versions) events.push([v.date, `<a href="/app/${a.slug}">${T.esc(a.name)}</a> versi ${T.esc(v.versionName)}`]); }
events.sort((x, y) => y[0].localeCompare(x[0]));
dyn('log-update', 'Log Update', events.length ? `<ul class="log">${events.map(([d, t]) => `<li><span class="muted">${d}</span> · ${t}</li>`).join('')}</ul>` : '<p>Belum ada pembaruan.</p>');
const legal = require('./lib/pages')(site);
for (const pg of legal) out(`${pg.slug}.html`, T.layout({ ...base, hasGate: false, hasReport: !!pg.script }, { title: pg.title, desc: pg.desc, path: '/' + pg.slug, body: `<p class="crumbs"><a href="/">Beranda</a> › ${T.esc(pg.title)}</p><h1>${T.esc(pg.title)}</h1>${pg.body}` }));
if (/^TODO/.test(site.contactEmail)) console.warn('PERINGATAN: data/site.json contactEmail masih placeholder; halaman legal menampilkan teks itu. Isi sebelum iklan/publikasi.');
out('404.html', T.layout({ ...base, hasGate: false }, { title: 'Halaman tidak ditemukan', path: '/404', noindex: true, body: '<h1>Halaman tidak ditemukan</h1><p><a href="/">Kembali ke beranda</a></p>' }));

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
const seo = (rel) => {
  const h = fs.readFileSync(path.join(DIST, rel), 'utf8');
  const noidx = /name="robots" content="noindex"/.test(h);
  if (!/<title>[^<]{3,}<\/title>/.test(h)) bad.push(`${rel}: title kosong`);
  if (!/<meta name="description" content="[^"]{20,}"/.test(h)) bad.push(`${rel}: meta description kurang dari 20 karakter`);
  if (!/<link rel="canonical" href="https:\/\/[^"]+"/.test(h)) bad.push(`${rel}: canonical hilang`);
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch (e) { bad.push(`${rel}: JSON-LD tidak valid`); } }
  return noidx;
};
for (const f of ['index.html', ...categories.map((c) => c.slug + '.html'), ...apps.map((a) => `app/${a.slug}.html`)]) if (seo(f)) bad.push(`${f}: tidak boleh noindex`);
for (const a of apps) if (!fs.existsSync(path.join(DIST, 'app', a.slug + '.html'))) bad.push('halaman hilang: ' + a.slug);
if (bad.length) fail(bad);
console.log(`OK: ${apps.length} app publik (${all.length - apps.length} draft), dist siap.`);
