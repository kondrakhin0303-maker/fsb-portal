/* ==========================================================================
   Облачное хранилище публичной версии (GitHub Pages).
   Нужно, чтобы регистрации, рапорта и результаты экзаменов с разных
   устройств были видны в админ-панели (единая база для всех посетителей).

   Два хранилища (данные дублируются и объединяются при чтении):
     1) textdb.online  — основное;
     2) kvdb.io        — зеркало: у части браузеров/сетей textdb.online
                         за Cloudflare не отвечает (таймаут), а kvdb.io доступен.
   Упавший бэкенд временно отключается (5 минут), чтобы страницы не ждали.
   ========================================================================== */
(function () {
  'use strict';

  var BASE = 'https://textdb.online/';
  var KEYS = {
    users: 'fsbportal_lr_users_7kQ2mX9vP4tR8wZ3nB6c',
    apps: 'fsbportal_lr_apps_4vN8sD2fG6hJ9kL1mP3q',
    exams: 'fsbportal_lr_exams_2wE5rT8yU1iO4pA7sD9f',
    leaders: 'fsbportal_lr_leaders_9mR4xT7wQ2pL5nV8sK3h'
  };

  var KV_BASE = 'https://kvdb.io/7U8ZbF4VN7m9yXksqCCnNV/';
  var KV_KEYS = { users: 'users', apps: 'apps', exams: 'exams', leaders: 'leaders' };

  var TIMEOUT_TEXTDB = 3000;
  var TIMEOUT_KV = 7000;
  var DOWN_MS = 5 * 60 * 1000;
  /* kvdb продлевает срок хранения ключа при записи — обновляем старый документ раз в 10 дней */
  var TOUCH_MS = 10 * 24 * 3600 * 1000;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  function isDown(id) {
    var t = parseInt(lsGet('fbs_cloud_down_' + id) || '0', 10);
    return !!t && (Date.now() - t) < DOWN_MS;
  }
  function markDown(id) { lsSet('fbs_cloud_down_' + id, String(Date.now())); }
  function markUp(id) { lsDel('fbs_cloud_down_' + id); }

  /* fetch с таймаутом */
  function timedFetch(url, opts, ms) {
    opts = opts || {};
    if (typeof AbortController === 'undefined') return fetch(url, opts);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, ms);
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

  function parseDoc(t) {
    if (!t || !String(t).trim()) return null;
    try {
      var d = JSON.parse(t);
      return (d && typeof d === 'object') ? d : null;
    } catch (e) { return null; }
  }

  /* ------------------------- чтение/запись textdb ------------------------- */
  function readTextdb(name) {
    if (isDown('textdb')) return Promise.resolve(null);
    return timedFetch(BASE + KEYS[name] + '?_=' + Date.now(), { cache: 'no-store' }, TIMEOUT_TEXTDB).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.text();
    }).then(function (t) {
      markUp('textdb');
      return parseDoc(t);
    }).catch(function () {
      markDown('textdb');
      return null;
    });
  }

  function writeTextdb(name, data) {
    if (isDown('textdb')) return Promise.resolve(false);
    var body = 'key=' + encodeURIComponent(KEYS[name]) + '&value=' + encodeURIComponent(JSON.stringify(data));
    return timedFetch(BASE + 'update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body,
      cache: 'no-store'
    }, TIMEOUT_KV).then(function (r) { return r.text(); }).then(function (t) {
      var j = null;
      try { j = JSON.parse(t); } catch (e) {}
      var ok = !!(j && j.status === 1);
      if (ok) markUp('textdb'); else markDown('textdb');
      return ok;
    }).catch(function () {
      markDown('textdb');
      return false;
    });
  }

  /* ------------------------- чтение/запись kvdb ------------------------- */
  function readKv(name) {
    if (isDown('kv')) return Promise.resolve(null);
    return timedFetch(KV_BASE + KV_KEYS[name] + '?_=' + Date.now(), { cache: 'no-store' }, TIMEOUT_KV).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.text();
    }).then(function (t) {
      markUp('kv');
      return parseDoc(t);
    }).catch(function () {
      markDown('kv');
      return null;
    });
  }

  function writeKv(name, data) {
    if (isDown('kv')) return Promise.resolve(false);
    return timedFetch(KV_BASE + KV_KEYS[name], {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(data),
      cache: 'no-store'
    }, TIMEOUT_KV).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      markUp('kv');
      return true;
    }).catch(function () {
      markDown('kv');
      return false;
    });
  }

  /* ------------------------- объединение двух копий ------------------------- */
  function docTime(d) {
    if (!d) return 0;
    var t = Date.parse(d.updated || '');
    return isNaN(t) ? 0 : t;
  }

  function mergeByKey(aList, bList, keyField, preferB) {
    var map = {}, order = [];
    function add(x, fromB) {
      if (!x || typeof x !== 'object' || !x[keyField]) return;
      var k = String(x[keyField]).toLowerCase();
      if (map[k] === undefined) {
        order.push(k);
        map[k] = x;
      } else if (fromB === preferB) {
        map[k] = x;
      }
    }
    (Array.isArray(aList) ? aList : []).forEach(function (x) { add(x, false); });
    (Array.isArray(bList) ? bList : []).forEach(function (x) { add(x, true); });
    return order.map(function (k) { return map[k]; });
  }

  function mergeDocs(name, a, b) {
    if (!a && !b) return null;
    if (!a) return b;
    if (!b) return a;
    var preferB = docTime(b) > docTime(a);
    var out = {};
    if (name === 'users') {
      out.users = mergeByKey(a.users, b.users, 'username', preferB);
    } else {
      out.items = mergeByKey(a.items, b.items, 'id', preferB);
    }
    out.updated = preferB ? (b.updated || a.updated) : (a.updated || b.updated);
    return out;
  }

  function maybeTouch(name, doc) {
    var t = docTime(doc);
    if (t && (Date.now() - t) < TOUCH_MS) return;
    var last = parseInt(lsGet('fbs_cloud_touch_' + name) || '0', 10);
    if (last && (Date.now() - last) < TOUCH_MS) return;
    lsSet('fbs_cloud_touch_' + name, String(Date.now()));
    var fresh = {};
    for (var k in doc) if (Object.prototype.hasOwnProperty.call(doc, k)) fresh[k] = doc[k];
    fresh.updated = new Date().toISOString();
    write(name, fresh);
  }

  /* ------------------------- вложения для заявлений (скриншоты) -------------------------
     Изображения хранятся отдельными ключами kvdb.io (значение — data URL),
     чтобы не раздувать основной документ leaders лимитом ~1 МБ. */
  var BLOB_KEY_RE = /^[A-Za-z0-9_\-]{1,80}$/;

  function putBlob(key, text) {
    key = String(key || '');
    if (!BLOB_KEY_RE.test(key)) return Promise.resolve(false);
    return timedFetch(KV_BASE + key, {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: String(text),
      cache: 'no-store'
    }, 20000).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return true;
    }).catch(function () { return false; });
  }

  function getBlob(key) {
    key = String(key || '');
    if (!BLOB_KEY_RE.test(key)) return Promise.resolve(null);
    return timedFetch(KV_BASE + key + '?_=' + Date.now(), { cache: 'no-store' }, 15000).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.text();
    }).catch(function () { return null; });
  }

  function blobUrl(key) {
    key = String(key || '');
    return BLOB_KEY_RE.test(key) ? KV_BASE + key : '';
  }

  /* ------------------------- публичный API ------------------------- */
  function read(name) {
    if (!KEYS[name]) return Promise.resolve(null);
    return Promise.all([readTextdb(name), readKv(name)]).then(function (res) {
      var doc = mergeDocs(name, res[0], res[1]);
      if (doc) maybeTouch(name, doc);
      return doc;
    });
  }

  function write(name, data) {
    if (!KEYS[name]) return Promise.resolve(false);
    return Promise.all([writeTextdb(name, data), writeKv(name, data)]).then(function (res) {
      return !!(res[0] || res[1]);
    });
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

  window.FSBCloud = {
    read: read, write: write, upsert: upsert, KEYS: KEYS,
    putBlob: putBlob, getBlob: getBlob, blobUrl: blobUrl
  };
})();
