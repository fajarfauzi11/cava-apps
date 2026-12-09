'use strict';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const latestSize = (a) => { const v = a.versions.slice().sort((x, y) => y.date.localeCompare(x.date))[0]; return v && v.size; };
// [teks, kelas]; dipakai kartu, halaman app, dan indeks pencarian
function badgesOf(a) {
  const b = [];
  if (a.badge) b.push([a.badge, '']);
  if (a.offline.verified) b.push(['Offline Teruji', 'ok']);
  else if (a.offline.mode === 'penuh') b.push(['Offline', 'alt']);
  if (a.needsObb) b.push(['Butuh OBB', 'warn']);
  const sz = latestSize(a); if (sz && sz < 100 * 1048576) b.push(['Ringan', 'ok']);
  b.push([a.licenseName, 'alt']);
  return b;
}
const badgeHtml = (a) => badgesOf(a).map(([t, c]) => `<span class="badge${c ? ' ' + c : ''}">${esc(t)}</span>`).join('');
const fmtSize = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB');

function breadcrumbLd(ctx, items) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ctx.site.url + p })) };
}
function layout(ctx, { title, desc, path, body, ldjson, noindex }) {
  const { site, assets } = ctx;
  const robots = noindex ? '<meta name="robots" content="noindex">\n' : '';
  const t = title === site.name ? `${site.name} - ${site.tagline}` : `${title} | ${site.name}`;
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(desc || site.description)}">
<link rel="canonical" href="${esc(site.url + path)}">
${robots}<meta name="cv-index" content="/assets/${assets.index}">
<script>try{var t=localStorage.getItem('cv_theme');if(!t)t=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
<link rel="stylesheet" href="/assets/${assets.css}">
<meta property="og:type" content="${path.startsWith('/app/') ? 'article' : 'website'}"><meta property="og:site_name" content="${esc(site.name)}"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(desc || site.description)}"><meta property="og:url" content="${esc(site.url + path)}"><meta property="og:locale" content="id_ID"><meta name="twitter:card" content="summary">
${[].concat(ldjson || []).map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head><body>
<header class="site"><div class="wrap"><a class="brand" href="/">${esc(site.name)}</a>
<nav>${ctx.categories.map((c) => `<a href="/${c.slug}">${esc(c.name)}</a>`).join('')}</nav>
<form class="search" action="/cari" role="search"><input type="search" name="q" placeholder="Cari app..." aria-label="Cari" autocomplete="off"><button class="btn" type="submit">Cari</button></form></div></header>
<main class="wrap">${body}</main>
<footer class="site"><div class="wrap"><p>${esc(site.name)} hanya memuat aplikasi open source/berizin. Merek dagang milik pemiliknya. Tidak berafiliasi.</p><p>${[['tentang','Tentang'],['kebijakan-konten','Kebijakan Konten'],['dmca','DMCA'],['disclaimer','Disclaimer'],['kebijakan-privasi','Privasi'],['syarat-ketentuan','Syarat'],['lapor','Laporkan']].map(([s, n]) => `<a href="/${s}">${n}</a>`).join(' · ')}</p></div></footer>
<div class="fab" id="fab"><button type="button" id="fab-btn" aria-label="Menu" aria-expanded="false">⚙️</button><div class="menu" id="fab-menu">
<button type="button" id="theme-toggle">Mode gelap</button><a href="/favorit">Favorit</a><a href="/riwayat">Riwayat</a><a href="/log-update">Log Update</a><a href="/cari">Cari</a></div></div>
<script src="/assets/${assets.ui}" defer></script>
${ctx.hasReport ? `<script src="/assets/${assets.report}" defer></script>` : ''}
${ctx.hasGate ? `<script src="/assets/${assets.js}" defer></script>` : ''}
</body></html>`;
}

function card(a) {
  const badges = badgeHtml(a);
  return `<div class="card"><h3><a href="/app/${a.slug}">${esc(a.name)}</a></h3><div>${badges}</div><p class="muted">${esc(a.description.slice(0, 110))}${a.description.length > 110 ? '...' : ''}</p></div>`;
}

function home(ctx) {
  const apps = ctx.apps;
  const special = apps.filter((a) => a.badge === 'Special');
  const newest = apps.slice().sort((a, b) => latest(b).localeCompare(latest(a)) || a.name.localeCompare(b.name));
  const sec = (h, list) => (list.length ? `<h2>${h}</h2><div class="grid">${list.map(card).join('')}</div>` : '');
  const ld = { '@context': 'https://schema.org', '@type': 'WebSite', name: ctx.site.name, url: ctx.site.url + '/', inLanguage: 'id', potentialAction: { '@type': 'SearchAction', target: ctx.site.url + '/cari?q={search_term_string}', 'query-input': 'required name=search_term_string' } };
  return layout(ctx, { title: ctx.site.name, path: '/', ldjson: ld, body: `<h1>${esc(ctx.site.name)}</h1><p class="muted">${esc(ctx.site.tagline)}</p>${sec('Pilihan Editor', special)}${sec('Terbaru', newest)}` });
}
const latest = (a) => (a.versions.length ? a.versions.map((v) => v.date).sort().pop() : '0000');

function category(ctx, cat, list) {
  const ld = [breadcrumbLd(ctx, [['Beranda', '/'], [cat.name, '/' + cat.slug]]), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: cat.name, description: cat.description, url: ctx.site.url + '/' + cat.slug, mainEntity: { '@type': 'ItemList', itemListElement: list.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: ctx.site.url + '/app/' + a.slug, name: a.name })) } }];
  return layout(ctx, { title: cat.name, desc: cat.description, path: '/' + cat.slug, ldjson: ld, body: `<p class="crumbs"><a href="/">Beranda</a> › ${esc(cat.name)}</p><h1>${esc(cat.name)}</h1><p class="muted">${esc(cat.description)}</p><div class="grid">${list.map(card).join('') || '<p>Belum ada app.</p>'}</div>` });
}

function appPage(ctx, a, cat) {
  const rows = [
    ['Developer', esc(a.developer)],
    a.package && ['Package', `<code>${esc(a.package)}</code>`],
    ['Lisensi', `<a href="${esc(a.licenseUrl)}" rel="noopener">${esc(a.licenseName)}</a>`],
    ['Kode sumber', `<a href="${esc(a.sourceUrl)}" rel="noopener">${esc(a.sourceUrl)}</a>`],
    ['Mode offline', a.offline.mode + (a.offline.verified ? ` (teruji di ${esc(a.offline.testedOn)})` : ' (belum diuji oleh kami)')],
  ].filter(Boolean).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
  const vers = a.versions.length
    ? `<h2>Versi</h2><table class="spec">${a.versions.map((v) => `<tr><td>${esc(v.versionName)}</td><td>${esc(v.date)}${v.size ? ' · ' + fmtSize(v.size) : ''}${v.sha256 ? `<br><small class="muted">SHA-256: ${v.sha256}</small>` : ''}</td><td>${v.downloadUrl ? `<a class="btn" href="${esc(v.downloadUrl)}" data-gate-url="${esc(v.downloadUrl)}" data-gate-name="${esc(a.name + ' ' + v.versionName + (v.label ? ' (' + v.label + ')' : ''))}" rel="noopener">Download${v.label ? ' ' + esc(v.label) : ''}</a>` : ''}</td></tr>`).join('')}</table>`
    : '';
  const ld = { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: a.name, applicationCategory: cat.slug === 'game-offline' ? 'GameApplication' : 'MobileApplication', operatingSystem: 'Android', description: a.description, license: a.licenseUrl, offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' }, author: { '@type': 'Organization', name: a.developer }, codeRepository: a.sourceUrl, inLanguage: 'id' };
  if (a.package) ld.installUrl = a.downloadUrl;
  const lv = a.versions.slice().sort((x, y) => y.date.localeCompare(x.date))[0];
  if (lv) { ld.softwareVersion = lv.versionName; ld.dateModified = lv.date; if (lv.size) ld.fileSize = fmtSize(lv.size); }
  if (a.added) ld.datePublished = a.added;
  return layout(ctx, {
    title: a.name, desc: a.description, path: '/app/' + a.slug, ldjson: [breadcrumbLd(ctx, [['Beranda', '/'], [cat.name, '/' + cat.slug], [a.name, '/app/' + a.slug]]), ld],
    body: `<p class="crumbs"><a href="/">Beranda</a> › <a href="/${cat.slug}">${esc(cat.name)}</a> › ${esc(a.name)}</p>
<h1>${esc(a.name)}</h1><div>${badgeHtml(a)}</div><p>${esc(a.description)}</p>
<p><button class="btn ghost" type="button" id="fav-btn" data-slug="${a.slug}">♡ Favorit</button></p><div id="app-marker" data-slug="${a.slug}"></div>
<p><a class="btn" href="${esc(a.downloadUrl)}" data-gate-url="${esc(a.downloadUrl)}" data-gate-name="${esc(a.name)}" rel="noopener">Download</a></p>
<table class="spec">${rows}</table>${vers}
<p class="muted"><a href="/lapor?app=${encodeURIComponent(a.slug)}">Laporkan app ini</a></p>`,
  });
}

function gate(ctx) {
  return `<div class="gate" id="gate" data-seconds="${ctx.site.gateSeconds}" role="dialog" aria-modal="true" aria-labelledby="gate-title"><div class="box">
<h2 id="gate-title"></h2><p class="muted">Berkas diunduh dari sumber resmi proyek open source.</p>
<!-- SLOT-MOVE2LINK: skrip Full Page Script Move2Link dipasang di sini/head nanti (daftar include: ${ctx.site.move2link.includeDomains.join(', ')}). Tombol unduh akhir adalah <a href> biasa ke host file, jadi skrip mengubahnya otomatis seperti pola Henz. Belum ada kode nyata. -->
<!-- SLOT-IKLAN: sengaja kosong sampai fase 7 (setelah halaman legal tayang). Gerbang tidak boleh bergantung pada iklan. -->
<div class="slot" id="gate-slot"></div>
<p><a class="btn" id="gate-go" aria-disabled="true" rel="noopener"><span id="gate-label"></span></a> <button class="btn" type="button" style="background:transparent;color:var(--fg);border:1px solid var(--line)" data-gate-close>Tutup</button></p>
</div></div>`;
}
module.exports = { breadcrumbLd, badgesOf, layout, home, category, appPage, gate, esc };
