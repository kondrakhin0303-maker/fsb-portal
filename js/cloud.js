/* ==========================================================================
   Облачное хранилище публичной версии (GitHub Pages) — textdb.online.
   Нужно, чтобы регистрации, рапорта и результаты экзаменов с разных
   устройств были видны в админ-панели (единая база для всех посетителей).
   ========================================================================== */
(function () {
  'use strict';

  var TIMEOUT_MS = 7000;

  /* fetch с таймаутом: на мобильной сети textdb.online может не отвечать —
     без таймаута вход и админка зависали навсегда */
  function timedFetch(url, opts) {
    opts = opts || {};
    if (typeof AbortController === 'undefined') return fetch(url, opts);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, TIMEOUT_MS);
    var o = {};
    for (var k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) o[k] = opts[k];
    o.signal = ctrl.signal;
    return fetch(url, o).then(function (r) {
      clearTimeout(timer);
      return r;
    }, function (err) {
      clearTimeout(timer);
      throw err;
    });
  }

  var BASE = 'https://textdb.online/';
  var KEYS = {
    users: 'fsbportal_lr_users_7kQ2mX9vP4tR8wZ3nB6c',
    apps: 'fsbportal_lr_apps_4vN8sD2fG6hJ9kL1mP3q',
    exams: 'fsbportal_lr_exams_2wE5rT8yU1iO4pA7sD9f'
  };

  function read(name) {
    var key = KEYS[name];
    if (!key) return Promise.resolve(null);
    return timedFetch(BASE + key + '?_=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.text();
    }).then(function (t) {
      if (!t || !String(t).trim()) return null;
      try { return JSON.parse(t); } catch (e) { return null; }
    }).catch(function () { return null; });
  }

  function write(name, data) {
    var key = KEYS[name];
    if (!key) return Promise.resolve(false);
    var body = 'key=' + encodeURIComponent(key) + '&value=' + encodeURIComponent(JSON.stringify(data));
    return timedFetch(BASE + 'update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body,
      cache: 'no-store'
    }).then(function (r) { return r.text(); }).then(function (t) {
      try { var j = JSON.parse(t); return !!(j && j.status === 1); } catch (e) { return false; }
    }).catch(function () { return false; });
  }

  /* Добавить или обновить элемент в облачном списке items (по полю keyField, по умолчанию id) */
  function upsert(name, item, keyField) {
    keyField = keyField || 'id';
    return read(name).then(function (doc) {
      var items = (doc && Array.isArray(doc.items)) ? doc.items : [];
      var found = false;
      for (var i = 0; i < items.length; i++) {
        if (items[i] && items[i][keyField] === item[keyField]) { items[i] = item; found = true; break; }
      }
      if (!found) items.push(item);
      return write(name, { items: items, updated: new Date().toISOString() }).then(function (ok) {
        return { ok: ok, items: items };
      });
    });
  }

  window.FSBCloud = { read: read, write: write, upsert: upsert, KEYS: KEYS };
})();
