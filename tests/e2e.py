"""Uji tampilan di Chrome sungguhan. Pakai: python3 tests/e2e.py <folder-keluaran-screenshot>
Butuh: pip install playwright, dan Chrome (CHROME_PATH, default /usr/bin/google-chrome)."""
import os, sys, shutil, subprocess, tempfile, threading, time, http.server, functools, socketserver
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'cava-shots')
os.makedirs(OUT, exist_ok=True)
tmp = tempfile.mkdtemp()
data = os.path.join(tmp, 'data'); shutil.copytree(os.path.join(ROOT, 'data/apps'), data)
for f in os.listdir(os.path.join(ROOT, 'tests/fixtures')): shutil.copy(os.path.join(ROOT, 'tests/fixtures', f), data)
dist = os.path.join(tmp, 'dist')
subprocess.run(['node', 'build.js'], cwd=ROOT, check=True, env={**os.environ, 'CAVA_DATA': data, 'CAVA_OUT': dist}, capture_output=True)

class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, p):
        p = p.split('?')[0].rstrip('/') or '/index'
        for c in (p, p + '.html', p + '/index.html'):
            f = os.path.join(dist, c.lstrip('/'))
            if os.path.isfile(f): return f
        return os.path.join(dist, '404.html')
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
B = f'http://127.0.0.1:{port}'

from playwright.sync_api import sync_playwright
res = []
def check(name, ok, extra=''):
    res.append(ok); print(('PASS ' if ok else 'FAIL ') + name + (' - ' + str(extra) if extra and not ok else ''))

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    for label, vp in (('mobile', {'width': 390, 'height': 844}), ('desktop', {'width': 1280, 'height': 800})):
        ctx = br.new_context(viewport=vp, has_touch=(label == 'mobile'), is_mobile=(label == 'mobile'))
        pg = ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
        for path, shot in (('/', 'home'), ('/game-offline', 'kategori'), ('/app/contoh-uji', 'app'), ('/app/unciv', 'app-unciv'), ('/cari?q=mindustri', 'cari'), ('/dmca', 'dmca')):
            pg.goto(B + path); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}/{label}-{shot}.png', full_page=True)
            check(f'{label} {path}: tanpa overflow horizontal', pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))
        # tema bawaan gelap + tombol
        pg.goto(B + '/')
        check(f'{label}: tema bawaan gelap', pg.get_attribute('html', 'data-theme') == 'dark')
        pg.click('#fab-btn'); pg.click('#theme-toggle')
        check(f'{label}: tombol tema ke terang', pg.get_attribute('html', 'data-theme') == 'light')
        pg.reload(); check(f'{label}: tema terang diingat', pg.get_attribute('html', 'data-theme') == 'light')
        pg.screenshot(path=f'{OUT}/{label}-home-terang.png')
        pg.evaluate("localStorage.removeItem('cv_theme')")
        # beranda: carousel + lihat semua + label status
        pg.goto(B + '/')
        check(f'{label}: ada carousel Pilihan Editor/Terbaru/kategori', pg.locator('.rail').count() >= 3, pg.locator('.rail').count())
        check(f'{label}: tautan Lihat semua (N)', pg.locator('.sec-h a', has_text='Lihat semua').count() >= 2)
        check(f'{label}: label Baru/Update tampil', pg.locator('.st').count() >= 1)
        check(f'{label}: kartu paling banyak 2 badge', all(pg.locator('.card.app').nth(i).locator('.badge').count() <= 2 for i in range(pg.locator('.card.app').count())))
        # target sentuh >= 44px pada kontrol utama
        small = pg.evaluate("""[...document.querySelectorAll('header.site a:not(.search-ico),header.site button,.btn,.chip')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43&&e.getBoundingClientRect().width>0).map(e=>e.className+e.textContent.slice(0,15))""")
        check(f'{label}: target sentuh >=44px', not small, small)
        if label == 'mobile':
            check('mobile: hamburger terlihat, nav tersembunyi', pg.is_visible('#burger') and not pg.is_visible('#nav'))
            pg.click('#burger'); check('mobile: hamburger membuka nav', pg.is_visible('#nav'))
        else:
            check('desktop: kolom cari + nav terlihat', pg.is_visible('.search input') and pg.is_visible('#nav') and not pg.is_visible('#burger'))
        # kategori + filter
        pg.goto(B + '/game-offline'); n0 = pg.locator('#cat-grid .card.app:visible').count()
        pg.click('.chip[data-filter=ringan]'); n1 = pg.locator('#cat-grid .card.app:visible').count()
        check(f'{label}: filter chip mengurangi daftar', n1 == 1 and n0 >= 3, (n0, n1))
        pg.click('.chip[data-filter=ringan]'); check(f'{label}: filter bisa dilepas', pg.locator('#cat-grid .card.app:visible').count() == n0)
        # halaman app: urutan bagian
        pg.goto(B + '/app/contoh-uji')
        heads = pg.eval_on_selector_all('main h1, main h2', 'e=>e.map(x=>x.textContent.trim())')
        exp = ['Contoh Uji', 'Apa yang baru di 2.0.0', 'Deskripsi', 'Informasi dan kepercayaan', 'Versi']
        check(f'{label}: urutan detail', heads == exp, heads)
        check(f'{label}: tepat satu tombol Download utama', pg.locator('.dl .btn.big').count() == 1)
        check(f'{label}: keterangan host file', 'sfile.co' in pg.inner_text('.dl'))
        check(f'{label}: SHA-256 & Disarankan tampil', pg.locator('.vt .badge', has_text='Disarankan').count() == 1 and '0'*64 in pg.inner_text('.tg'))
        check(f'{label}: sticky download {"terlihat" if label=="mobile" else "tersembunyi"}', pg.is_visible('.sticky-dl') == (label == 'mobile'))
        pg.goto(B + '/app/unciv')
        check(f'{label}: data kosong jujur ("Belum dicantumkan")', pg.locator('.tg', has_text='Belum dicantumkan').count() == 1)
        # gerbang 7 detik (dari tombol sticky di mobile, utama di desktop)
        sel = '.sticky-dl .btn' if label == 'mobile' else '.dl .btn.big'
        pg.click(sel); check(f'{label}: gerbang terbuka', pg.is_visible('#gate.open'))
        check(f'{label}: tombol gerbang nonaktif awal', pg.get_attribute('#gate-go', 'aria-disabled') == 'true')
        t0 = time.time(); pg.wait_for_function("document.getElementById('gate-go').getAttribute('aria-disabled')==='false'", timeout=12000); dt = time.time() - t0
        check(f'{label}: countdown ~7 detik', 5.5 <= dt <= 8.5, round(dt, 1))
        check(f'{label}: tombol akhir ke host unduhan', 'github.com' in (pg.get_attribute('#gate-go', 'href') or ''))
        # cari typo
        pg.goto(B + '/cari?q=shatterd'); pg.wait_for_timeout(400)
        check(f'{label}: cari toleran salah ketik', pg.locator('#list .card').count() == 1)
        check(f'{label}: tanpa error konsol', not errs, errs)
        ctx.close()
    br.close()
print(f'\n{sum(res)}/{len(res)} lulus; screenshot di {OUT}')
sys.exit(0 if all(res) else 1)
