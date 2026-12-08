/* Portal SKT BPG 2027 (PWA): ganti google.script.run dengan panggilan terus ke Apps Script.
   Data yang dibaca disimpan dalam peranti. Tanpa internet, portal dibuka dalam mod baca sahaja. */
(function () {
  'use strict';
  var EXEC = window.__SKT_EXEC;
  var DATA_CACHE = 'skt-bpg-data';
  var READ = {load: 1, log: 1, versions: 1, versionDoc: 1, library: 1, sessions: 1, compliance: 1, photos: 1, contoh: 1, staffList: 1, me12: 1, auditList: 1, capaiList: 1, capaiRingkas: 1, cutiUmum: 1, komenList: 1, rolesAll: 1, sysStatus: 1};
  var CLEAR = {logout: 1, logoutAll: 1};

  function en() { try { return localStorage.getItem('sdppk.lang14') === 'en'; } catch (e) { return false; } }
  function T(ms, e) { return en() ? e : ms; }

  function key(op, d) {
    var o = {}, k;
    d = d || {};
    for (k in d) if (k !== 'tokens' && k !== 'dev') o[k] = d[k];
    var tk = (d.tokens || []).slice().sort().join(',');
    return './__data/' + encodeURIComponent(op) + '?t=' + encodeURIComponent(tk) + '&d=' + encodeURIComponent(JSON.stringify(o));
  }
  function save(op, d, r) {
    if (!window.caches) return;
    caches.open(DATA_CACHE).then(function (c) {
      return c.put(key(op, d), new Response(JSON.stringify({at: new Date().toISOString(), r: r}), {headers: {'Content-Type': 'application/json'}}));
    }).catch(function () {});
  }
  function read(op, d) {
    if (!window.caches) return Promise.resolve(null);
    return caches.open(DATA_CACHE).then(function (c) { return c.match(key(op, d)); })
      .then(function (r) { return r ? r.json() : null; }).catch(function () { return null; });
  }
  function clearData() { if (window.caches) caches.delete(DATA_CACHE).catch(function () {}); }

  function post(body) {
    return fetch(EXEC, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(body), redirect: 'follow'})
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  /* ---- jalur luar talian ---- */
  var bar = null;
  function fmt(at) {
    try { return new Date(at).toLocaleString(en() ? 'en-GB' : 'ms-MY', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}); } catch (e) { return at; }
  }
  function showOffline(at) {
    if (!document.body) return;
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'pwa-off';
      bar.setAttribute('style', 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:2147483000;background:#14203a;color:#fff;font:600 12.5px/1.35 system-ui,-apple-system,sans-serif;padding:9px 14px;border-radius:999px;box-shadow:0 6px 20px rgba(11,42,92,.28);display:flex;gap:8px;align-items:center;max-width:calc(100vw - 32px)');
      document.body.appendChild(bar);
    }
    bar.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:#e0a526;flex:none"></span><span></span>';
    bar.lastChild.textContent = T('Luar talian · baca sahaja', 'Offline · read only') + (at ? ' · ' + T('data ', 'data from ') + fmt(at) : '');
    bar.hidden = false;
  }
  function hideOffline() { if (bar) bar.hidden = true; }
  window.addEventListener('offline', function () { showOffline(null); });
  window.addEventListener('online', hideOffline);

  window.__sktNewVersion = function () {
    if (!document.body || document.getElementById('pwa-new')) return;
    var b = document.createElement('button'); b.id = 'pwa-new';
    b.setAttribute('style', 'position:fixed;right:calc(14px + env(safe-area-inset-right,0px));top:calc(14px + env(safe-area-inset-top,0px));z-index:2147483000;border:0;background:#0b2a5c;color:#fff;font:600 12.5px system-ui,-apple-system,sans-serif;padding:9px 14px;border-radius:999px;box-shadow:0 6px 20px rgba(11,42,92,.28);cursor:pointer');
    b.textContent = T('Versi baharu tersedia · Muat semula', 'New version available · Reload');
    b.onclick = function () { location.reload(); };
    document.body.appendChild(b);
  };

  var OFF_MSG = 'Tiada sambungan internet. Portal dalam mod baca sahaja; perubahan boleh disimpan apabila talian pulih.';
  var OFF_MSG_EN = 'No internet connection. The portal is read only; changes can be saved once you are back online.';

  function invoke(fn, args) {
    if (fn === 'api') {
      var op = args[0], d = args[1] || {};
      if (CLEAR[op]) clearData();
      return post({op: 'pwa', fn: 'api', a: op, d: d}).then(function (r) {
        hideOffline();
        if (READ[op] && r && !r.error) save(op, d, r);
        return r;
      }, function (e) {
        if (READ[op]) return read(op, d).then(function (c) {
          if (c) { showOffline(c.at); return c.r; }
          throw new Error(T(OFF_MSG, OFF_MSG_EN));
        });
        showOffline(null);
        throw new Error(T(OFF_MSG, OFF_MSG_EN));
      });
    }
    return post({op: 'pwa', fn: fn, d: args[0]}).catch(function () { showOffline(null); throw new Error(T(OFF_MSG, OFF_MSG_EN)); });
  }

  function runner(ok, bad) {
    return new Proxy({}, {get: function (_, k) {
      if (k === 'withSuccessHandler') return function (h) { return runner(h, bad); };
      if (k === 'withFailureHandler') return function (h) { return runner(ok, h); };
      if (k === 'withUserObject') return function () { return runner(ok, bad); };
      return function () {
        var args = [].slice.call(arguments);
        invoke(String(k), args).then(function (r) { if (ok) ok(r); }, function (e) { if (bad) bad(e); });
      };
    }});
  }
  function loc() {
    var p = {}, q = {};
    new URLSearchParams(location.search).forEach(function (v, k) { p[k] = v; (q[k] = q[k] || []).push(v); });
    return {hash: location.hash.replace(/^#/, ''), parameter: p, parameters: q};
  }
  window.google = window.google || {};
  window.google.script = {
    run: runner(null, null),
    url: {getLocation: function (cb) { cb(loc()); }},
    host: {close: function () {}, setHeight: function () {}, setWidth: function () {}, editor: {focus: function () {}}}
  };
  document.addEventListener('DOMContentLoaded', function () { if (navigator.onLine === false) showOffline(null); });
})();
