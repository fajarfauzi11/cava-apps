'use strict';
// Validator skema app. Mengembalikan daftar pesan error (kosong = valid).
const LICENSES = ['open-source', 'freeware', 'izin-developer'];
const VIS = ['public', 'draft'];
const OFFLINE = ['penuh', 'sebagian', 'tidak'];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HTTPS = /^https:\/\/[^\s]+$/;
const SHA = /^[a-f0-9]{64}$/;
const PKG = /^[a-zA-Z][\w]*(\.[a-zA-Z][\w]*)+$/;
const isStr = (v) => typeof v === 'string' && v.trim() !== '';

function validateApp(app, file, categorySlugs, allowedHosts = []) {
  const e = [];
  const hostOk = (u) => { try { const h = new URL(u).hostname; return allowedHosts.some((a) => h === a || h.endsWith('.' + a)); } catch (_) { return false; } };
  const err = (m) => e.push(`${file}: ${m}`);
  if (!app || typeof app !== 'object' || Array.isArray(app)) return [`${file}: bukan objek JSON`];
  const allowed = new Set(['slug','name','developer','package','category','genres','license','licenseName','licenseUrl','permissionProof','sourceUrl','downloadUrl','offline','description','icon','screenshots','visibility','badge','versions','added','needsObb','tagline']);
  for (const k of Object.keys(app)) if (!allowed.has(k)) err(`field tidak dikenal "${k}"`);
  if (!isStr(app.slug) || !SLUG.test(app.slug)) err('slug wajib, huruf kecil/angka/tanda hubung');
  else if (file.replace(/\.json$/, '') !== app.slug) err(`slug "${app.slug}" harus sama dengan nama berkas`);
  if (!isStr(app.name)) err('name wajib');
  if (!isStr(app.developer)) err('developer wajib');
  if (app.package !== undefined && !PKG.test(app.package)) err('package tidak valid');
  if (!categorySlugs.includes(app.category)) err(`category "${app.category}" tidak ada di categories.json`);
  if (app.genres !== undefined && !(Array.isArray(app.genres) && app.genres.every(isStr))) err('genres harus array string');
  if (!LICENSES.includes(app.license)) err(`license wajib salah satu: ${LICENSES.join(', ')}`);
  if (!isStr(app.licenseName)) err('licenseName wajib (mis. GPL-3.0)');
  if (!isStr(app.licenseUrl) || !HTTPS.test(app.licenseUrl)) err('licenseUrl wajib, https');
  if (!isStr(app.permissionProof) || app.permissionProof.trim().length < 20) err('permissionProof wajib (min 20 karakter): dasar mengapa boleh didistribusikan');
  if (!isStr(app.sourceUrl) || !HTTPS.test(app.sourceUrl)) err('sourceUrl wajib, https');
  if (!isStr(app.downloadUrl) || !HTTPS.test(app.downloadUrl)) err('downloadUrl wajib, https');
  else if (allowedHosts.length && !hostOk(app.downloadUrl)) err(`downloadUrl harus di host yang diizinkan (${allowedHosts.join(', ')}); ubah allowedDownloadHosts di site.json bila host berganti`);
  if (!isStr(app.description) || app.description.length < 30) err('description wajib (min 30 karakter)');
  if (!VIS.includes(app.visibility)) err(`visibility wajib: ${VIS.join(' | ')}`);
  if (app.added !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(app.added)) err('added harus YYYY-MM-DD');
  if (app.needsObb !== undefined && typeof app.needsObb !== 'boolean') err('needsObb harus boolean');
  if (app.tagline !== undefined && (!isStr(app.tagline) || app.tagline.length > 100)) err('tagline harus string 1-100 karakter');
  if (app.icon !== undefined && !(isStr(app.icon) && HTTPS.test(app.icon))) err('icon harus URL https');
  if (app.screenshots !== undefined && !(Array.isArray(app.screenshots) && app.screenshots.length <= 8 && app.screenshots.every((u) => isStr(u) && HTTPS.test(u)))) err('screenshots harus array URL https (maks 8)');
  if (app.badge !== undefined && !isStr(app.badge)) err('badge harus string');
  const o = app.offline;
  if (!o || typeof o !== 'object' || !OFFLINE.includes(o.mode) || typeof o.verified !== 'boolean') err('offline wajib: {mode: penuh|sebagian|tidak, verified: boolean}');
  else if (o.verified && !isStr(o.testedOn)) err('offline.verified=true butuh testedOn');
  if (!Array.isArray(app.versions)) err('versions wajib (boleh array kosong)');
  else app.versions.forEach((v, i) => {
    const p = `versions[${i}]`;
    if (!isStr(v.versionName)) err(`${p}.versionName wajib`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date || '')) err(`${p}.date harus YYYY-MM-DD`);
    if (v.sha256 !== undefined && !SHA.test(v.sha256)) err(`${p}.sha256 harus 64 hex huruf kecil`);
    if (v.size !== undefined && !(Number.isInteger(v.size) && v.size > 0)) err(`${p}.size harus bilangan bulat > 0`);
    if (v.downloadUrl !== undefined) {
      if (!HTTPS.test(v.downloadUrl)) err(`${p}.downloadUrl harus https`);
      else if (allowedHosts.length && !hostOk(v.downloadUrl)) err(`${p}.downloadUrl host tidak diizinkan (${allowedHosts.join(', ')})`);
    }
    if (v.whatsNew !== undefined && !isStr(v.whatsNew)) err(`${p}.whatsNew harus string`);
    if (v.minAndroid !== undefined && !/^\d+(\.\d+)?$/.test(String(v.minAndroid))) err(`${p}.minAndroid harus seperti "7.0"`);
    if (v.abis !== undefined && !(Array.isArray(v.abis) && v.abis.every(isStr))) err(`${p}.abis harus array string`);
    if (v.label !== undefined && !isStr(v.label)) err(`${p}.label harus string (mis. "arm64-v8a")`);
  });
  return e;
}
if (typeof module !== "undefined") module.exports = { validateApp }; else window.validateApp = validateApp;
