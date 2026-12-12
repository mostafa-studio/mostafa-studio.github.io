/* لوحة أكواد استوديو مصطفي */
(function () {
  'use strict';

  var CFG = window.SITE_CONFIG;
  var API = (CFG.proxyUrl || '').replace(/\/$/, '');
  var KEY_STORE = 'ms_admin_key';

  var $ = function (id) { return document.getElementById(id); };

  function getKey() {
    try { return localStorage.getItem(KEY_STORE) || ''; } catch (e) { return ''; }
  }
  function setKey(k) {
    try { k ? localStorage.setItem(KEY_STORE, k) : localStorage.removeItem(KEY_STORE); } catch (e) {}
  }

  function call(path, opts) {
    opts = opts || {};
    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: Object.assign({ 'x-admin-key': getKey() }, opts.body ? { 'Content-Type': 'application/json' } : {}),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, status: r.status, json: j }; });
    });
  }

  function show(panel) {
    $('login').classList.toggle('hidden', panel);
    $('panel').classList.toggle('hidden', !panel);
  }

  function msg(text, kind) {
    var el = $('msg');
    el.textContent = text || '';
    el.className = 'status' + (kind ? ' ' + kind : '');
  }

  function loadStats() {
    return call('/admin/stats').then(function (r) {
      if (!r.ok) throw new Error((r.json && r.json.message) || 'المفتاح غلط.');
      $('stTotal').textContent = r.json.codes.total;
      $('stUsed').textContent = r.json.codes.used;
      $('stUnused').textContent = r.json.codes.unused;
    });
  }

  function loadCodes() {
    return call('/admin/codes?limit=100').then(function (r) {
      if (!r.ok) return;
      var box = $('codes');
      box.innerHTML = '';
      (r.json.items || []).forEach(function (c) {
        var el = document.createElement('div');
        el.className = 'code' + (c.status === 'used' ? ' used' : '');
        var when = c.status === 'used' ? 'اتفعّل ' + (c.usedAt || '').slice(0, 10) : 'لسه ماستعملش';
        el.innerHTML = '<span>' + c.code + '</span><small>' + when + '</small>';
        el.title = 'اضغط للنسخ';
        el.addEventListener('click', function () {
          if (navigator.clipboard) navigator.clipboard.writeText(c.code);
          msg('اتنسخ: ' + c.code, 'done');
        });
        box.appendChild(el);
      });
      if (!(r.json.items || []).length) {
        var p = document.createElement('p');
        p.className = 'lib-empty';
        p.textContent = 'مفيش أكواد لسه. اعمل أول كود من فوق.';
        box.appendChild(p);
      }
    });
  }

  function refresh() {
    return Promise.all([loadStats(), loadCodes()]).catch(function (e) {
      msg(e.message || 'حصلت مشكلة.', 'error');
    });
  }

  function init() {
    $('saveKey').addEventListener('click', function () {
      var k = $('key').value.trim();
      if (!k) return;
      setKey(k);
      refresh().then(function () { show(true); }).catch(function () {});
      show(true);
    });
    $('key').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') $('saveKey').click();
    });

    $('gen').addEventListener('click', function () {
      var n = Math.min(Math.max(Number($('count').value || 1), 1), 50);
      msg('بيعمل أكواد…', 'working');
      call('/admin/codes', { method: 'POST', body: { count: n, days: 30 } }).then(function (r) {
        if (!r.ok) throw new Error((r.json && r.json.message) || 'مش قادر أعمل أكواد.');
        msg('اتعمل ' + r.json.codes.length + ' كود. اضغط على الكود تنسخه.', 'done');
        return refresh();
      }).catch(function (e) { msg(e.message || 'حصلت مشكلة.', 'error'); });
    });

    $('refresh').addEventListener('click', function () { refresh(); });
    $('logout').addEventListener('click', function () {
      setKey('');
      show(false);
      $('key').value = '';
    });

    if (getKey()) {
      show(true);
      refresh().catch(function () { show(false); });
    } else {
      show(false);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
