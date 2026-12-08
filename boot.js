/* Portal SKT BPG 2027: pemuat PWA.
   Antara muka diambil terus daripada Apps Script (satu sumber), disimpan dalam peranti
   supaya portal boleh dibuka tanpa internet. */
(function () {
  'use strict';
  var EXEC = 'https://script.google.com/macros/s/AKfycbw4ZYuAKCBBt3K09Jmp9i5qKpTslmK9BtllDPJ01r57JmVo3VjWSLDcij2JnTCTgQ/exec';
  var SHELL_CACHE = 'skt-bpg-shell', SHELL_KEY = './__shell.json';
  window.__SKT_EXEC = EXEC;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  function msg(t, retry) {
    var m = document.getElementById('msg'); if (!m) return;
    m.textContent = t;
    if (retry && !document.getElementById('retry')) {
      var b = document.createElement('button'); b.id = 'retry'; b.textContent = 'Cuba lagi';
      b.onclick = function () { location.reload(); };
      m.parentNode.appendChild(b);
    }
  }
  function post(body) {
    return fetch(EXEC, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(body), redirect: 'follow'})
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function getCached() {
    if (!window.caches) return Promise.resolve(null);
    return caches.open(SHELL_CACHE).then(function (c) { return c.match(SHELL_KEY); })
      .then(function (r) { return r ? r.json() : null; }).catch(function () { return null; });
  }
  function putCached(o) {
    if (!window.caches) return Promise.resolve();
    return caches.open(SHELL_CACHE).then(function (c) {
      return c.put(SHELL_KEY, new Response(JSON.stringify(o), {headers: {'Content-Type': 'application/json'}}));
    }).catch(function () {});
  }
  function fetchShell(h) {
    return post({op: 'pwa', fn: 'shell', h: h || ''}).then(function (r) {
      if (!r || r.error) throw new Error((r && r.error) || 'Portal tidak dapat dimuatkan.');
      return r;
    });
  }
  var HEAD = '<link rel="manifest" href="manifest.webmanifest">' +
    '<meta name="theme-color" content="#0b2a5c">' +
    '<link rel="icon" href="icons/icon-32.png">' +
    '<link rel="apple-touch-icon" href="icons/icon-180.png">' +
    '<meta name="apple-mobile-web-app-capable" content="yes">' +
    '<meta name="apple-mobile-web-app-title" content="SKT BPG">' +
    '<script src="shim.js"><\/script>';
  function render(o) {
    var html = String(o.html || '');
    var i = html.search(/<head[^>]*>/i);
    if (i >= 0) { var j = html.indexOf('>', i) + 1; html = html.slice(0, j) + HEAD + html.slice(j); }
    else html = HEAD + html;
    window.__SKT_SHELL = {h: o.h, at: o.at};
    document.open(); document.write(html); document.close();
  }

  getCached().then(function (cached) {
    if (cached && cached.html) {
      render(cached);
      /* Semak versi baharu di latar belakang; dipakai pada pembukaan seterusnya */
      fetchShell(cached.h).then(function (r) {
        if (r.same || !r.html) return;
        putCached({h: r.h, html: r.html, at: new Date().toISOString()}).then(function () {
          if (window.__sktNewVersion) window.__sktNewVersion();
        });
      }).catch(function () {});
      return;
    }
    if (navigator.onLine === false) { msg('Tiada sambungan internet. Buka portal sekali ketika dalam talian supaya ia boleh digunakan tanpa internet selepas ini.', true); return; }
    fetchShell('').then(function (r) {
      var o = {h: r.h, html: r.html, at: new Date().toISOString()};
      return putCached(o).then(function () { render(o); });
    }).catch(function (e) {
      msg('Portal tidak dapat dimuatkan: ' + (e && e.message || e), true);
    });
  });
})();
