'use strict';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fmtSize = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB');
const byDateDesc = (x, y) => y.date.localeCompare(x.date);
const latestVer = (a) => a.versions.slice().sort(byDateDesc)[0];
const latestSize = (a) => { const v = latestVer(a); return v && v.size; };
const eventDate = (a) => [a.added, ...a.versions.map((v) => v.date)].filter(Boolean).sort().pop() || '0000-00-00';
const daysBetween = (d1, d2) => Math.floor((Date.parse(d2) - Date.parse(d1)) / 86400000);
const hostOf = (u) => { try { return new URL(u).hostname; } catch (_) { return ''; } };
const tagline = (a) => a.tagline || (a.description.length > 90 ? a.description.slice(0, 87).replace(/\s+\S*$/, '') + '...' : a.description);

// Label status kecil: Baru (ditambahkan <=30 hari) atau Update (rilis versi <=30 hari)
function statusOf(a, today) {
  if (a.added && daysBetween(a.added, today) <= 30 && daysBetween(a.added, today) >= 0) return 'Baru';
  const v = latestVer(a);
  if (v && daysBetween(v.date, today) <= 30 && daysBetween(v.date, today) >= 0) return 'Update';
  return '';
}

// Semua badge: halaman detail dan indeks pencarian. [teks, kelas]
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
// Kartu: hanya 2 badge (offline + lisensi), sisanya di halaman detail
function cardBadges(a) {
  const off = a.offline.verified ? ['Offline Teruji', 'ok'] : a.offline.mode === 'penuh' ? ['Offline', 'alt'] : null;
  return [off, [a.licenseName, 'alt']].filter(Boolean).map(([t, c]) => `<span class="badge ${c}">${esc(t)}</span>`).join('');
}
function tagsOf(a) {
  const t = [];
  if (a.offline.mode === 'penuh') t.push('offline');
  const sz = latestSize(a); if (sz && sz < 100 * 1048576) t.push('ringan');
  if (a.needsObb) t.push('obb');
  for (const g of a.genres || []) t.push('g-' + slugify(g));
  t.push('l-' + slugify(a.licenseName));
  return t;
}

function avatar(a, big) {
  const cls = 'ico' + (big ? ' big' : '');
  if (a.icon) return `<span class="${cls}"><img src="${esc(a.icon)}" alt="" width="${big ? 72 : 56}" height="${big ? 72 : 56}" loading="lazy"></span>`;
  let h = 0; for (const c of a.slug) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `<span class="${cls}" aria-hidden="true" style="background:hsl(${h} 38% 36%)">${esc(a.name.trim().charAt(0).toUpperCase())}</span>`;
}

function breadcrumbLd(ctx, items) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ctx.site.url + p })) };
}

function layout(ctx, { title, desc, path, body, ldjson, noindex, bodyClass }) {
  const { site, assets } = ctx;
  const robots = noindex ? '<meta name="robots" content="noindex">\n' : '';
  const t = title === site.name ? `${site.name} - ${site.tagline}` : `${title} | ${site.name}`;
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>${esc(t)}</title>
<meta name="description" content="${esc(desc || site.description)}">
<link rel="canonical" href="${esc(site.url + path)}">
${robots}<meta name="cv-index" content="/assets/${assets.index}">
<script>try{var t=localStorage.getItem('cv_theme')||'dark';document.documentElement.setAttribute('data-theme',t)}catch(e){document.documentElement.setAttribute('data-theme','dark')}</script>
<link rel="stylesheet" href="/assets/${assets.css}">
<meta property="og:type" content="${path.startsWith('/app/') ? 'article' : 'website'}"><meta property="og:site_name" content="${esc(site.name)}"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(desc || site.description)}"><meta property="og:url" content="${esc(site.url + path)}"><meta property="og:locale" content="id_ID"><meta name="twitter:card" content="summary">
${[].concat(ldjson || []).map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head><body${bodyClass ? ` class="${bodyClass}"` : ''}>
<a class="skip" href="#main">Lewati ke konten utama</a>
<header class="site"><div class="wrap"><button class="burger" type="button" id="burger" aria-label="Buka navigasi" aria-expanded="false" aria-controls="nav">☰</button><a class="brand" href="/">${esc(site.name)}</a>
<form class="search" action="/cari" role="search"><input type="search" name="q" placeholder="Cari app..." aria-label="Cari" autocomplete="off"><button class="btn" type="submit">Cari</button></form>
<a class="search-ico" href="/cari" aria-label="Cari">🔍</a>
<nav id="nav">${ctx.categories.map((c) => `<a href="/${c.slug}">${esc(c.name)}</a>`).join('')}<a href="/log-update">Log Update</a></nav></div></header>
<main class="wrap" id="main">${body}</main>
<footer class="site"><div class="wrap"><p>${esc(site.name)} hanya memuat aplikasi open source/berizin. Merek dagang milik pemiliknya. Tidak berafiliasi.</p><p>${[['tentang','Tentang'],['kebijakan-konten','Kebijakan Konten'],['dmca','DMCA'],['disclaimer','Disclaimer'],['kebijakan-privasi','Privasi'],['syarat-ketentuan','Syarat'],['lapor','Laporkan']].map(([s, n]) => `<a href="/${s}">${n}</a>`).join(' · ')}</p></div></footer>
<div class="fab" id="fab"><button type="button" id="fab-btn" aria-label="Menu" aria-expanded="false">⚙️</button><div class="menu" id="fab-menu">
<button type="button" id="theme-toggle">Mode terang</button><a href="/favorit">Favorit</a><a href="/riwayat">Riwayat</a><a href="/log-update">Log Update</a><a href="/cari">Cari</a></div></div>
<script src="/assets/${assets.ui}" defer></script>
${ctx.hasReport ? `<script src="/assets/${assets.report}" defer></script>` : ''}
${ctx.hasGate ? `<script src="/assets/${assets.js}" defer></script>` : ''}
</body></html>`;
}

function card(a, ctx) {
  const st = statusOf(a, ctx.today);
  const sz = latestSize(a);
  return `<article class="card app" data-tags="${esc(tagsOf(a).join(' '))}">
<a class="ico-link" href="/app/${a.slug}" tabindex="-1" aria-hidden="true">${avatar(a)}</a>
<div class="ci"><h3><a href="/app/${a.slug}">${esc(a.name)}</a>${st ? ` <span class="st">${st}</span>` : ''}</h3>
<p class="tag">${esc(tagline(a))}</p><div class="meta">${cardBadges(a)}${sz ? `<span class="size">${fmtSize(sz)}</span>` : ''}</div></div></article>`;
}

function rail(title, list, ctx, more) {
  if (!list.length) return '';
  return `<section class="sec"><div class="sec-h"><h2>${esc(title)}</h2>${more ? `<a href="${more[0]}">Lihat semua (${more[1]})</a>` : ''}</div><div class="rail">${list.map((a) => card(a, ctx)).join('')}</div></section>`;
}

function home(ctx) {
  const { apps, categories } = ctx;
  const special = apps.filter((a) => a.badge === 'Special');
  const newest = apps.slice().sort((a, b) => eventDate(b).localeCompare(eventDate(a)) || a.name.localeCompare(b.name));
  const cats = categories.map((c) => { const l = newest.filter((a) => a.category === c.slug); return rail(c.name, l.slice(0, 10), ctx, [`/${c.slug}`, l.length]); }).join('');
  const ld = { '@context': 'https://schema.org', '@type': 'WebSite', name: ctx.site.name, url: ctx.site.url + '/', inLanguage: 'id', potentialAction: { '@type': 'SearchAction', target: ctx.site.url + '/cari?q={search_term_string}', 'query-input': 'required name=search_term_string' } };
  return layout(ctx, { title: ctx.site.name, path: '/', ldjson: ld, body: `<section class="hero"><h1>${esc(ctx.site.name)}</h1><p>${esc(ctx.site.tagline)}</p></section>${rail('Pilihan Editor', special.slice(0, 10), ctx)}${rail('Terbaru', newest.slice(0, 10), ctx, ['/log-update', newest.length])}${cats}` });
}

function category(ctx, cat, list) {
  const ld = [breadcrumbLd(ctx, [['Beranda', '/'], [cat.name, '/' + cat.slug]]), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: cat.name, description: cat.description, url: ctx.site.url + '/' + cat.slug, mainEntity: { '@type': 'ItemList', itemListElement: list.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: ctx.site.url + '/app/' + a.slug, name: a.name })) } }];
  // chip filter: hanya tag yang dimiliki >=1 app; label dari data
  const count = {};
  for (const a of list) for (const t of tagsOf(a)) count[t] = (count[t] || 0) + 1;
  const label = (t) => t === 'offline' ? 'Offline' : t === 'ringan' ? 'Ringan (<100 MB)' : t === 'obb' ? 'Butuh OBB'
    : t.startsWith('g-') ? ((list.flatMap((a) => a.genres || []).find((g) => 'g-' + slugify(g) === t)) || t)
    : (list.map((a) => a.licenseName).find((n) => 'l-' + slugify(n) === t) || t);
  const order = ['offline', 'ringan', 'obb'];
  const chips = Object.keys(count).sort((x, y) => (order.indexOf(x) < 0 ? 9 : order.indexOf(x)) - (order.indexOf(y) < 0 ? 9 : order.indexOf(y)) || x.localeCompare(y));
  const filter = chips.length > 1 ? `<div class="chips" id="chips" role="group" aria-label="Filter">${chips.map((t) => `<button type="button" class="chip" data-filter="${esc(t)}" aria-pressed="false">${esc(label(t))} <span class="n">${count[t]}</span></button>`).join('')}</div><p class="muted hint" id="filter-info" aria-live="polite"></p>` : '';
  return layout(ctx, { title: cat.name, desc: cat.description, path: '/' + cat.slug, ldjson: ld, body: `<p class="crumbs"><a href="/">Beranda</a> › ${esc(cat.name)}</p><h1>${esc(cat.name)}</h1><p class="muted">${esc(cat.description)}</p>${filter}<div class="grid" id="cat-grid">${list.map((a) => card(a, ctx)).join('') || '<p>Belum ada app.</p>'}</div>` });
}

function appPage(ctx, a, cat) {
  const lv = latestVer(a);
  const host = hostOf(a.downloadUrl);
  const official = host === 'github.com' && /\/releases\b/.test(a.downloadUrl);
  const caption = `File dari <strong>${esc(host)}</strong>${official ? ' (halaman rilis resmi proyek)' : ''}. Ada hitung mundur ${ctx.site.gateSeconds} detik sebelum unduhan.`;
  const dlBtn = (cls) => `<a class="btn ${cls || ''}" href="${esc(a.downloadUrl)}" data-gate-url="${esc(a.downloadUrl)}" data-gate-name="${esc(a.name)}" rel="noopener">Download</a>`;
  const unknown = '<span class="muted">Belum dicantumkan</span>';
  const trust = [
    ['Lisensi', `<a href="${esc(a.licenseUrl)}" rel="noopener">${esc(a.licenseName)}</a>${a.license === 'open-source' ? ' <span class="badge ok">Open source</span>' : ''}`],
    ['Kode sumber', `<a href="${esc(a.sourceUrl)}" rel="noopener">${esc(a.sourceUrl.replace(/^https:\/\//, ''))}</a>`],
    ['Developer', esc(a.developer)],
    a.package && ['Package', `<code>${esc(a.package)}</code>`],
    ['Rilis terbaru', lv ? `${esc(lv.versionName)} · ${esc(lv.date)}` : unknown],
    ['Ukuran', lv && lv.size ? fmtSize(lv.size) : unknown],
    ['Android minimum', lv && lv.minAndroid ? esc(lv.minAndroid) : unknown],
    ['SHA-256', lv && lv.sha256 ? `<code class="hash">${lv.sha256}</code>` : unknown],
    ['Mode offline', esc(a.offline.mode) + (a.offline.verified ? ` (teruji di ${esc(a.offline.testedOn)})` : ' (belum kami uji)')],
  ].filter(Boolean).map(([k, v]) => `<div class="t"><dt>${k}</dt><dd>${v}</dd></div>`).join('');

  const sorted = a.versions.slice().sort(byDateDesc);
  const vers = sorted.length
    ? `<section class="sec"><h2>Versi</h2><div class="tbl"><table class="vt"><thead><tr><th>Versi</th><th>Tanggal</th><th>Ukuran</th><th>Arsitektur</th><th>Android min.</th><th></th></tr></thead><tbody>${sorted.map((v, i) => `<tr><td>${esc(v.versionName)}${i === 0 ? ' <span class="badge ok">Disarankan</span>' : ''}${v.sha256 ? `<br><small class="muted hash">SHA-256: ${v.sha256}</small>` : ''}</td><td>${esc(v.date)}</td><td>${v.size ? fmtSize(v.size) : '-'}</td><td>${esc(v.abis ? v.abis.join(', ') : v.label || '-')}</td><td>${v.minAndroid ? esc(v.minAndroid) : '-'}</td><td>${v.downloadUrl ? `<a class="btn ghost" href="${esc(v.downloadUrl)}" data-gate-url="${esc(v.downloadUrl)}" data-gate-name="${esc(a.name + ' ' + v.versionName + (v.label ? ' (' + v.label + ')' : ''))}" rel="noopener">Unduh</a>` : ''}</td></tr>`).join('')}</tbody></table></div></section>`
    : `<section class="sec"><h2>Versi</h2><p class="muted">Daftar versi belum dicantumkan. Gunakan tombol Download di atas untuk menuju halaman rilis.</p></section>`;
  const whats = lv && lv.whatsNew ? `<section class="sec"><h2>Apa yang baru di ${esc(lv.versionName)}</h2><p>${esc(lv.whatsNew)}</p></section>` : '';
  const shots = a.screenshots && a.screenshots.length ? `<section class="sec"><h2>Tangkapan layar</h2><div class="rail shots">${a.screenshots.map((u, i) => `<img src="${esc(u)}" alt="Tangkapan layar ${i + 1} ${esc(a.name)}" loading="lazy">`).join('')}</div></section>` : '';

  const ld = { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: a.name, applicationCategory: cat.slug === 'game-offline' ? 'GameApplication' : 'MobileApplication', operatingSystem: 'Android', description: a.description, license: a.licenseUrl, offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' }, author: { '@type': 'Organization', name: a.developer }, codeRepository: a.sourceUrl, inLanguage: 'id' };
  if (a.package) ld.installUrl = a.downloadUrl;
  if (a.icon) ld.image = a.icon;
  if (a.screenshots && a.screenshots.length) ld.screenshot = a.screenshots;
  if (lv) { ld.softwareVersion = lv.versionName; ld.dateModified = lv.date; if (lv.size) ld.fileSize = fmtSize(lv.size); }
  if (a.added) ld.datePublished = a.added;

  return layout(ctx, {
    title: a.name, desc: a.description, path: '/app/' + a.slug, bodyClass: 'has-sticky',
    ldjson: [breadcrumbLd(ctx, [['Beranda', '/'], [cat.name, '/' + cat.slug], [a.name, '/app/' + a.slug]]), ld],
    body: `<p class="crumbs"><a href="/">Beranda</a> › <a href="/${cat.slug}">${esc(cat.name)}</a> › ${esc(a.name)}</p>
<header class="app-h">${avatar(a, true)}<div><h1>${esc(a.name)}</h1><p class="tag">${esc(tagline(a))}</p><div class="meta">${badgeHtml(a)}</div></div></header>
<div class="dl"><div>${dlBtn('big')} <button class="btn ghost" type="button" id="fav-btn" data-slug="${a.slug}">♡ Favorit</button></div><p class="muted hint">${caption}</p></div>
<div id="app-marker" data-slug="${a.slug}"></div>
${whats}
<section class="sec"><h2>Deskripsi</h2><p>${esc(a.description)}</p></section>
${shots}
<section class="sec trust"><h2>Informasi dan kepercayaan</h2><dl class="tg">${trust}</dl></section>
${vers}
<p class="muted"><a href="/lapor?app=${encodeURIComponent(a.slug)}">Laporkan app ini</a></p>
<div class="sticky-dl"><span class="sn">${esc(a.name)}</span>${dlBtn('')}</div>`,
  });
}

function gate(ctx) {
  return `<div class="gate" id="gate" data-seconds="${ctx.site.gateSeconds}" role="dialog" aria-modal="true" aria-labelledby="gate-title"><div class="box">
<h2 id="gate-title"></h2><p class="muted">Berkas diunduh dari <strong id="gate-src"></strong>.</p>
<!-- SLOT-MOVE2LINK: skrip Full Page Script Move2Link dipasang di sini/head nanti (daftar include: ${ctx.site.move2link.includeDomains.join(', ')}). Tombol unduh akhir adalah <a href> biasa ke host file, jadi skrip mengubahnya otomatis seperti pola Henz. Belum ada kode nyata. -->
<!-- SLOT-IKLAN: sengaja kosong sampai fase 7 (setelah halaman legal tayang). Gerbang tidak boleh bergantung pada iklan, dan slot hanya di dalam popup, jauh dari tombol unduh. -->
<div class="slot" id="gate-slot"></div>
<p><a class="btn" id="gate-go" aria-disabled="true" rel="noopener"><span id="gate-label"></span></a> <button class="btn ghost" type="button" data-gate-close>Tutup</button></p>
</div></div>`;
}
module.exports = { tagline, breadcrumbLd, badgesOf, layout, home, category, appPage, gate, esc };
