/* UI klien: tema, menu, Favorit, Riwayat, pencarian pintar. Kunci localStorage: cv_*. Tanpa innerHTML (aman XSS). */
(function () {
  var LS = {
    get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var $ = function (id) { return document.getElementById(id); };
  // Navigasi mobile
  var bg = $('burger'), nv = $('nav');
  if (bg) bg.addEventListener('click', function () { var o = nv.classList.toggle('open'); bg.setAttribute('aria-expanded', o); });
  // Filter kategori: chip (AND), tanpa JS semua kartu tetap tampil
  var chips = $('chips');
  if (chips) {
    var cards = [].slice.call(document.querySelectorAll('#cat-grid .card.app')), info = $('filter-info');
    chips.addEventListener('click', function (e) {
      var c = e.target.closest('[data-filter]'); if (!c) return;
      c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      var on = [].slice.call(chips.querySelectorAll('[aria-pressed=true]')).map(function (x) { return x.getAttribute('data-filter'); }), shown = 0;
      cards.forEach(function (k) { var t = (k.getAttribute('data-tags') || '').split(' '), ok = on.every(function (f) { return t.indexOf(f) >= 0; }); k.hidden = !ok; if (ok) shown++; });
      info.textContent = on.length ? shown + ' dari ' + cards.length + ' app cocok' + (shown ? '' : '. Lepas satu filter.') : '';
    });
  }
  // Tema
  var root = document.documentElement, tt = $('theme-toggle');
  function paint() { if (tt) tt.textContent = root.getAttribute('data-theme') === 'dark' ? 'Mode terang' : 'Mode gelap'; }
  if (tt) tt.addEventListener('click', function () { var n = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; root.setAttribute('data-theme', n); try { localStorage.setItem('cv_theme', n); } catch (e) {} paint(); });
  paint();
  // Menu melayang
  var fab = $('fab'), fb = $('fab-btn');
  if (fb) { fb.addEventListener('click', function () { var o = fab.classList.toggle('open'); fb.setAttribute('aria-expanded', o); }); document.addEventListener('click', function (e) { if (!fab.contains(e.target)) fab.classList.remove('open'); }); }
  // Favorit & riwayat di halaman app
  var mk = $('app-marker'), fav = $('fav-btn');
  function push(key, slug, max) { var l = LS.get(key, []).filter(function (s) { return s !== slug; }); l.unshift(slug); LS.set(key, l.slice(0, max)); }
  if (mk) push('cv_hist', mk.getAttribute('data-slug'), 30);
  if (fav) {
    var slug = fav.getAttribute('data-slug');
    var show = function () { var on = LS.get('cv_fav', []).indexOf(slug) >= 0; fav.textContent = (on ? '♥ ' : '♡ ') + 'Favorit'; };
    fav.addEventListener('click', function () { var l = LS.get('cv_fav', []), i = l.indexOf(slug); if (i >= 0) l.splice(i, 1); else l.unshift(slug); LS.set('cv_fav', l); show(); });
    show();
  }
  // Halaman daftar (cari/favorit/riwayat)
  var list = $('list'); if (!list) return;
  var meta = document.querySelector('meta[name=cv-index]');
  fetch(meta.content).then(function (r) { return r.json(); }).then(run).catch(function () { $('q-info').textContent = 'Gagal memuat data.'; });

  function card(a) {
    var d = document.createElement('article'); d.className = 'card app';
    var hue = 0; for (var i = 0; i < a.slug.length; i++) hue = (hue * 31 + a.slug.charCodeAt(i)) % 360;
    var ic = document.createElement('span'); ic.className = 'ico'; ic.setAttribute('aria-hidden', 'true'); ic.style.background = 'hsl(' + hue + ' 38% 36%)'; ic.textContent = a.name.trim().charAt(0).toUpperCase(); d.appendChild(ic);
    var ci = document.createElement('div'); ci.className = 'ci';
    var h = document.createElement('h3'), l = document.createElement('a'); l.href = '/app/' + a.slug; l.textContent = a.name; h.appendChild(l); ci.appendChild(h);
    var p = document.createElement('p'); p.className = 'tag'; p.textContent = a.tag; ci.appendChild(p);
    var b = document.createElement('div'); b.className = 'meta'; a.badges.slice(0, 2).forEach(function (t) { var s = document.createElement('span'); s.className = 'badge alt'; s.textContent = t; b.appendChild(s); }); ci.appendChild(b);
    d.appendChild(ci); return d;
  }
  function render(arr, empty) { list.textContent = ''; arr.forEach(function (a) { list.appendChild(card(a)); }); $('q-info').textContent = arr.length ? '' : empty; }
  function bySlugs(idx, slugs) { var m = {}; idx.forEach(function (a) { m[a.slug] = a; }); return slugs.map(function (s) { return m[s]; }).filter(Boolean); }

  // Pencarian pintar: normalisasi, awalan kata, toleransi salah ketik (Levenshtein), saran "Maksud Anda"
  var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').trim(); };
  function lev(a, b) { var m = a.length, n = b.length, i, j, p = [], c; for (j = 0; j <= n; j++) p[j] = j; for (i = 1; i <= m; i++) { var prev = p[0]; p[0] = i; for (j = 1; j <= n; j++) { c = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = c; } } return p[n]; }
  function tokenScore(t, a) {
    var name = norm(a.name), words = name.split(' ').concat(a.genres.map(norm), [norm(a.dev)]), rest = norm(a.desc + ' ' + a.catName);
    if (name.indexOf(t) >= 0) return words.some(function (w) { return w.indexOf(t) === 0; }) ? 6 : 5;
    if (words.some(function (w) { return w.indexOf(t) === 0; })) return 4;
    if (rest.indexOf(t) >= 0) return 1;
    var tol = t.length <= 4 ? 0 : t.length <= 7 ? 1 : 2;
    if (tol && words.some(function (w) { return Math.abs(w.length - t.length) <= tol && lev(w, t) <= tol; })) return 2;
    return 0;
  }
  function search(idx, q) {
    var ts = norm(q).split(' ').filter(Boolean); if (!ts.length) return [];
    return idx.map(function (a) { var sc = 0; for (var i = 0; i < ts.length; i++) { var s = tokenScore(ts[i], a); if (!s) return null; sc += s; } return { a: a, s: sc }; })
      .filter(Boolean).sort(function (x, y) { return y.s - x.s || x.a.name.localeCompare(y.a.name); }).map(function (x) { return x.a; });
  }
  function suggest(idx, q) { var t = norm(q), best = null, bd = 99; idx.forEach(function (a) { norm(a.name).split(' ').forEach(function (w) { var d = lev(w, t); if (d < bd) { bd = d; best = a.name; } }); }); return bd <= Math.max(2, Math.floor(t.length / 2)) ? best : null; }

  function run(idx) {
    var mode = list.getAttribute('data-mode');
    if (mode === 'fav') return render(bySlugs(idx, LS.get('cv_fav', [])), 'Belum ada favorit.');
    if (mode === 'hist') {
      render(bySlugs(idx, LS.get('cv_hist', [])), 'Belum ada riwayat.');
      $('clear-hist').addEventListener('click', function () { LS.set('cv_hist', []); render([], 'Belum ada riwayat.'); });
      return;
    }
    var input = $('q'), dl = $('q-hist'), q = (new URLSearchParams(location.search).get('q') || '').slice(0, 80);
    LS.get('cv_q', []).forEach(function (s) { var o = document.createElement('option'); o.value = s; dl.appendChild(o); });
    input.value = q;
    if (!q) return render(idx, '');
    var res = search(idx, q);
    if (res.length) push('cv_q', q, 8);
    render(res, 'Tidak ada hasil untuk "' + q + '".');
    if (!res.length) { var s = suggest(idx, q); if (s) { var info = $('q-info'); info.textContent += ' Maksud Anda: '; var a = document.createElement('a'); a.href = '/cari?q=' + encodeURIComponent(s); a.textContent = s; info.appendChild(a); } }
  }
})();
