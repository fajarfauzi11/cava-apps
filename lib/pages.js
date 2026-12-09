'use strict';
// Halaman legal & statis. Konten Indonesia. Draf, bukan nasihat hukum: minta ditinjau sebelum iklan aktif.
const { esc } = require('./templates');
module.exports = function pages(site) {
  const mail = esc(site.contactEmail);
  const mailLink = `<a href="mailto:${mail}">${mail}</a>`;
  const n = esc(site.name);
  return [
    { slug: 'tentang', title: 'Tentang', desc: `Tentang ${site.name}.`, body: `
<p>${n} adalah katalog kurasi game offline dan aplikasi Android <strong>open source</strong>. Kami tidak menyalin isi toko aplikasi dan tidak memuat game berbayar yang dibajak, versi MOD, atau hasil modifikasi pihak lain.</p>
<p>Setiap app mencantumkan lisensi, tautan kode sumber, dan dasar mengapa boleh didistribusikan. Berkas diunduh dari sumber yang disebutkan di halaman app.</p>
<p>Kontak: ${mailLink}</p>` },
    { slug: 'kebijakan-konten', title: 'Kebijakan Konten', desc: 'Apa yang diterima dan ditolak di katalog.', body: `
<h2>Yang diterima</h2><ul><li>Aplikasi/game open source dengan lisensi yang membolehkan distribusi ulang.</li><li>Freeware dengan lisensi yang membolehkan distribusi ulang.</li><li>Aplikasi yang developernya memberi izin tertulis.</li></ul>
<h2>Yang tidak diterima</h2><ul><li>Aplikasi berbayar yang di-crack atau diaktifkan tanpa lisensi.</li><li>Versi MOD, hack, atau APK yang diubah pihak ketiga.</li><li>Aplikasi yang menyamar sebagai produk atau developer lain.</li><li>Malware atau aplikasi yang menyesatkan.</li></ul>
<h2>Dasar distribusi</h2><p>Setiap app memuat lisensi dan catatan dasar izin di data internal kami. Bila Anda menilai dasar itu keliru, hubungi kami lewat <a href="/dmca">halaman DMCA</a>.</p>` },
    { slug: 'dmca', title: 'Hak Cipta / DMCA', desc: 'Cara melaporkan pelanggaran hak cipta.', body: `
<p>Kami menghormati hak cipta. Bila Anda pemilik hak atau perwakilannya dan menilai suatu halaman melanggar, kirim email ke ${mailLink} berisi:</p>
<ol><li>Identitas Anda dan bukti bahwa Anda pemilik hak atau berwenang mewakilinya.</li><li>URL halaman di situs ini yang dipermasalahkan.</li><li>Penjelasan singkat karya mana yang dilanggar.</li><li>Pernyataan bahwa Anda beritikad baik bahwa pemakaian itu tidak diizinkan.</li></ol>
<p>Kami berusaha menanggapi dalam 3 hari kerja. Halaman yang dipermasalahkan dapat disembunyikan sementara selama ditinjau, dan tautan unduhan dicabut bila laporan terbukti. Untuk laporan lain (tautan rusak, dugaan malware) gunakan <a href="/lapor">halaman laporan</a>.</p>` },
    { slug: 'disclaimer', title: 'Disclaimer', desc: 'Pernyataan penafian.', body: `
<p>Semua nama, logo, dan merek dagang adalah milik pemiliknya masing-masing. ${n} tidak berafiliasi dengan developer atau toko aplikasi mana pun.</p>
<p>Aplikasi disediakan apa adanya, tanpa jaminan. Kami berusaha menautkan ke sumber yang sah, tetapi Anda memasang aplikasi atas tanggung jawab sendiri. Android dapat menampilkan peringatan untuk aplikasi yang dipasang dari luar toko resmi; itu normal untuk pemasangan manual.</p>` },
    { slug: 'kebijakan-privasi', title: 'Kebijakan Privasi', desc: 'Data apa yang diproses dan oleh siapa.', body: `
<p>Kami tidak meminta Anda membuat akun. Data yang mungkin diproses:</p>
<ul><li><strong>Penyimpanan di perangkat Anda</strong> (localStorage), mis. pengaturan tampilan, Favorit, dan Riwayat bila fitur itu tersedia. Data ini tidak dikirim ke kami.</li><li><strong>Cloudflare</strong> melayani situs dan dapat memproses alamat IP dan data permintaan untuk keamanan dan statistik.</li><li><strong>Host file</strong> (sfile.co atau GitHub) memproses permintaan unduhan menurut kebijakan mereka sendiri.</li><li><strong>Layanan pihak ketiga pada gerbang unduhan</strong>, seperti layanan penghubung tautan dan iklan, dapat memasang cookie atau mengakses data perangkat menurut kebijakan mereka. Layanan ini hanya aktif setelah diumumkan di halaman ini.</li></ul>
<p>Pertanyaan atau permintaan terkait data: ${mailLink}.</p>` },
    { slug: 'syarat-ketentuan', title: 'Syarat dan Ketentuan', desc: 'Ketentuan penggunaan situs.', body: `
<ol><li>Situs ini untuk penggunaan pribadi dan non-komersial atas aplikasi yang lisensinya mengizinkan.</li><li>Anda wajib mematuhi lisensi tiap aplikasi (tertera di halaman app).</li><li>Dilarang mengotomatiskan pengambilan massal atau mengganggu layanan.</li><li>Kami dapat mengubah atau menghapus konten kapan saja, termasuk atas laporan hak cipta.</li><li>Ketentuan ini dapat diperbarui; versi terbaru ada di halaman ini.</li></ol>` },
    { slug: 'lapor', title: 'Laporkan', desc: 'Laporkan tautan rusak, pelanggaran, atau malware.', script: true, body: `
<p>Laporkan tautan rusak, dugaan malware, atau pelanggaran. Untuk klaim hak cipta, gunakan <a href="/dmca">halaman DMCA</a>.</p>
<p>App: <strong id="lapor-app">(tidak disebutkan)</strong></p>
<p><a class="btn" id="lapor-mail" href="mailto:${mail}?subject=Laporan%20${encodeURIComponent(site.name)}">Kirim laporan lewat email</a></p>
<p class="muted">Sebutkan jenis masalah (tautan rusak / malware / pelanggaran) dan URL halaman.</p>` },
  ];
};
