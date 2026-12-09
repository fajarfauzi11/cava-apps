/* Gerbang download: popup + countdown. Menunda, tidak mengunci:
   bila slot iklan kosong/gagal, countdown tetap berjalan. Tanpa kode iklan di sini. */
(function () {
  var gate = document.getElementById('gate');
  if (!gate) return;
  var seconds = parseInt(gate.getAttribute('data-seconds'), 10) || 7;
  var btn = document.getElementById('gate-go');
  var label = document.getElementById('gate-label');
  var title = document.getElementById('gate-title');
  var src = document.getElementById('gate-src');
  var timer = null;
  var target = '';
  function reset() { clearInterval(timer); timer = null; btn.setAttribute('aria-disabled', 'true'); btn.removeAttribute('href'); }
  function open(url, name) {
    target = url; title.textContent = name; try { src.textContent = new URL(url).hostname; } catch (e) { src.textContent = ''; } reset(); gate.classList.add('open');
    var left = seconds; label.textContent = 'Tunggu ' + left + ' detik...';
    timer = setInterval(function () {
      left--;
      if (left > 0) { label.textContent = 'Tunggu ' + left + ' detik...'; return; }
      clearInterval(timer); timer = null;
      label.textContent = 'Unduh sekarang';
      btn.setAttribute('aria-disabled', 'false'); btn.href = target;
    }, 1000);
  }
  function close() { reset(); gate.classList.remove('open'); }
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest && ev.target.closest('[data-gate-url]');
    if (t) { ev.preventDefault(); open(t.getAttribute('data-gate-url'), t.getAttribute('data-gate-name') || ''); return; }
    if (ev.target.closest && ev.target.closest('[data-gate-close]')) close();
    if (ev.target === gate) close();
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); });
  btn.addEventListener('click', function (ev) { if (btn.getAttribute('aria-disabled') === 'true') ev.preventDefault(); });
})();
