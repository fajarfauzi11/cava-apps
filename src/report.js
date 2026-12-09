(function () {
  var m = /[?&]app=([a-z0-9-]+)/.exec(location.search); if (!m) return;
  document.getElementById('lapor-app').textContent = m[1];
  var a = document.getElementById('lapor-mail');
  a.href += '%20-%20' + encodeURIComponent(m[1]);
})();
