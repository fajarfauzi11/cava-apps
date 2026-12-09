# CavaApps

Situs statis katalog game offline dan aplikasi Android open source. Cloudflare Pages dari repo GitHub.

## Perintah
- `node build.js` : validasi data + hasilkan `dist/` (gagal bila data rusak)
- `node build.js --validate-only` : hanya validasi
- `node serve.js 8080` : server lokal untuk `dist/`
- `node tools/build-editor.js` : buat ulang `tools/app-editor.html` (jalankan bila validator, kategori, atau `allowedDownloadHosts` berubah)

Cloudflare Pages: build command `node build.js`, output directory `dist`.

## Menambah app
1. Buka `tools/app-editor.html` di browser (offline, satu berkas).
2. Isi form sampai pesan hijau "Valid", lalu Unduh JSON.
3. Simpan ke `data/apps/<slug>.json`, jalankan `node build.js`, commit, push.

Wajib: `license`, `licenseName`, `licenseUrl`, `permissionProof` (dasar mengapa boleh didistribusikan), `sourceUrl`, `downloadUrl`. Satu URL file per versi/varian (`versions[].downloadUrl`) di host dalam `allowedDownloadHosts` (`data/site.json`). APK tidak pernah masuk repo.

## Takedown cepat
Ubah `visibility` app menjadi `draft`, build ulang: halaman, indeks pencarian, dan sitemap langsung hilang.

## Belum ada (sengaja)
Kode iklan dan skrip Move2Link: hanya slot kosong di gerbang download (`lib/templates.js`). Pasang setelah halaman legal tayang dan `contactEmail` di `data/site.json` diisi.

## Uji tampilan
`python3 tests/e2e.py <folder-screenshot>` membangun situs dari `data/apps` + `tests/fixtures` (data FIKTIF, tidak ikut dipublikasikan) lalu menjalankan 59 pemeriksaan di Chrome sungguhan (butuh `pip install playwright` dan Chrome; path lewat `CHROME_PATH`). Variabel `CAVA_DATA` dan `CAVA_OUT` mengubah folder data dan keluaran build.
