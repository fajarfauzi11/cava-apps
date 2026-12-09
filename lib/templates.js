'use strict';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtSize = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB');

function layout(ctx, { title, desc, path, body, ldjson }) {
  const { site, assets } = ctx;
  const t = title === site.name ? `${site.name} - ${site.tagline}` : `${title} | ${site.name}`;
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(desc || site.description)}">
<link rel="canonical" href="${esc(site.url + path)}">
<link rel="stylesheet" href="/assets/${assets.css}">
${ldjson ? `<script type="application/ld+json">${JSON.stringify(ldjson).replace(/</g, '\\u003c')}</script>` : ''}
</head><body>
<header class="site"><div class="wrap"><a class="brand" href="/">${esc(site.name)}</a>
<nav>${ctx.categories.map((c) => `<a href="/${c.slug}">${esc(c.name)}</a>`).join('')}</nav></div></header>
<main class="wrap">${body}</main>
<footer class="site"><div class="wrap">${esc(site.name)} hanya memuat aplikasi open source/berizin. Merek dagang milik pemiliknya. Tidak berafiliasi.</div></footer>
${ctx.hasGate ? `<script src="/assets/${assets.js}" defer></script>` : ''}
</body></html>`;
}

function card(a) {
  const badges = [a.badge && `<span class="badge">${esc(a.badge)}</span>`, a.offline.mode === 'penuh' && `<span class="badge alt">Offline</span>`, `<span class="badge alt">${esc(a.licenseName)}</span>`].filter(Boolean).join('');
  return `<div class="card"><h3><a href="/app/${a.slug}">${esc(a.name)}</a></h3><div>${badges}</div><p class="muted">${esc(a.description.slice(0, 110))}${a.description.length > 110 ? '...' : ''}</p></div>`;
}

function home(ctx) {
  const apps = ctx.apps;
  const special = apps.filter((a) => a.badge === 'Special');
  const newest = apps.slice().sort((a, b) => latest(b).localeCompare(latest(a)) || a.name.localeCompare(b.name));
  const sec = (h, list) => (list.length ? `<h2>${h}</h2><div class="grid">${list.map(card).join('')}</div>` : '');
  return layout(ctx, { title: ctx.site.name, path: '/', body: `<h1>${esc(ctx.site.name)}</h1><p class="muted">${esc(ctx.site.tagline)}</p>${sec('Pilihan Editor', special)}${sec('Terbaru', newest)}` });
}
const latest = (a) => (a.versions.length ? a.versions.map((v) => v.date).sort().pop() : '0000');

function category(ctx, cat, list) {
  return layout(ctx, { title: cat.name, desc: cat.description, path: '/' + cat.slug, body: `<p class="crumbs"><a href="/">Beranda</a> › ${esc(cat.name)}</p><h1>${esc(cat.name)}</h1><p class="muted">${esc(cat.description)}</p><div class="grid">${list.map(card).join('') || '<p>Belum ada app.</p>'}</div>` });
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
  const ld = { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: a.name, applicationCategory: cat.slug === 'game-offline' ? 'GameApplication' : 'MobileApplication', operatingSystem: 'Android', description: a.description, license: a.licenseUrl, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } };
  return layout(ctx, {
    title: a.name, desc: a.description, path: '/app/' + a.slug, ldjson: ld,
    body: `<p class="crumbs"><a href="/">Beranda</a> › <a href="/${cat.slug}">${esc(cat.name)}</a> › ${esc(a.name)}</p>
<h1>${esc(a.name)}</h1><p>${esc(a.description)}</p>
<p><a class="btn" href="${esc(a.downloadUrl)}" data-gate-url="${esc(a.downloadUrl)}" data-gate-name="${esc(a.name)}" rel="noopener">Download</a></p>
<table class="spec">${rows}</table>${vers}
<p class="muted"><a href="/lapor?app=${a.slug}">Laporkan app ini</a> (halaman laporan menyusul di fase legal).</p>`,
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
module.exports = { layout, home, category, appPage, gate, esc };
