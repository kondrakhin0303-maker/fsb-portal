/* ==========================================================================
   ТУ ФСБ России по Нижегородской области · Live Russia — авторизация
   Регистрация и вход «как на форуме Live Russia».

   Режимы работы:
     - локальный server.py — пользователи в fbs-live-russia-data\users.json,
       сессия в HttpOnly-cookie (fbs_session);
     - GitHub Pages / file:// — статический режим: пользователи и сессия
       хранятся в localStorage браузера (демо-режим без сервера).
   ========================================================================== */
(function () {
  'use strict';

  var API = 'api/auth/';
  var USERS_KEY = 'fbs_auth_users';
  var SESSION_KEY = 'fbs_auth_session';

  var state = {
    user: null,
    staticMode: false,
    ready: null
  };

  function readJson(storage, key) {
    try {
      var raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeJson(storage, key, val) {
    try { storage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function removeKey(storage, key) {
    try { storage.removeItem(key); } catch (e) {}
  }

  /* ------------------------- хэширование пароля (статический режим) ------------------------- */
  function fallbackHash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57, i, ch;
    for (i = 0; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
  }

  function hashPass(password, salt) {
    var raw = salt + ':' + password;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) {
          return ('0' + b.toString(16)).slice(-2);
        }).join('');
      }).catch(function () { return fallbackHash(raw); });
    }
    return Promise.resolve(fallbackHash(raw));
  }

  function newSalt() {
    var a = new Uint8Array(12), i;
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a);
    else for (i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }

  /* ------------------------- статический режим (localStorage) ------------------------- */
  function staticUsers() {
    var u = readJson(localStorage, USERS_KEY);
    return Array.isArray(u) ? u : [];
  }

  function saveStaticUsers(list) { writeJson(localStorage, USERS_KEY, list); }

  function staticSession() {
    return readJson(sessionStorage, SESSION_KEY) || readJson(localStorage, SESSION_KEY);
  }

  function setStaticSession(user, remember) {
    var sess = { username: user.username, ts: Date.now() };
    if (remember) {
      writeJson(localStorage, SESSION_KEY, sess);
      removeKey(sessionStorage, SESSION_KEY);
    } else {
      writeJson(sessionStorage, SESSION_KEY, sess);
      removeKey(localStorage, SESSION_KEY);
    }
  }

  function clearStaticSession() {
    removeKey(localStorage, SESSION_KEY);
    removeKey(sessionStorage, SESSION_KEY);
  }

  var ROLE_NAMES = {
    citizen: 'Гражданин',
    cadet: 'Курсант Академии',
    officer: 'Офицер',
    academy: 'Офицер Академии',
    admin: 'Администратор',
    curator: 'Куратор'
  };

  /* Встроенные аккаунты публичной (статической) версии GitHub Pages:
     на Pages нет server.py, поэтому вход работает и без сервера. */
  var BUILTIN_USERS = [
    {
      username: 'Tourist_Komdr', email: 'kondrakhin0303@gamil.com', password: 'spetsnaz',
      role: 'curator', tags: ['admin.access', 'apps.view', 'apps.review', 'exam.view', 'exam.decide', 'users.manage'],
      created: '2026-12-20T19:40:13'
    },
    {
      username: 'Tourist_Kondr', email: 'd25795194@gamil.com', password: 'spetsnaz',
      role: 'curator', tags: ['admin.access', 'apps.view', 'apps.review', 'exam.view', 'exam.decide', 'users.manage'],
      created: '2026-12-20T19:46:04'
    }
  ];

  var STATIC_ROLES = [
    { id: 'citizen', name: 'Гражданин', tags: [] },
    { id: 'cadet', name: 'Курсант Академии', tags: [] },
    { id: 'officer', name: 'Офицер', tags: ['admin.access', 'apps.view', 'exam.view'] },
    { id: 'academy', name: 'Офицер Академии', tags: ['admin.access', 'apps.view', 'apps.review', 'exam.view', 'exam.decide'] },
    { id: 'admin', name: 'Администратор', tags: ['admin.access', 'apps.view', 'apps.review', 'exam.view', 'exam.decide', 'users.manage'] },
    { id: 'curator', name: 'Куратор', tags: ['admin.access', 'apps.view', 'apps.review', 'exam.view', 'exam.decide', 'users.manage'] }
  ];
  var STATIC_TAGS = [
    { id: 'admin.access', name: 'Доступ в админ-панель' },
    { id: 'apps.view', name: 'Просмотр заявлений' },
    { id: 'apps.review', name: 'Решение по заявлениям' },
    { id: 'exam.view', name: 'Просмотр экзаменов' },
    { id: 'exam.decide', name: 'Решение по экзаменам' },
    { id: 'users.manage', name: 'Управление пользователями и должностями' }
  ];
  var BUILTIN_OVR_KEY = 'fbs_builtin_overrides';

  function builtinOverrides() {
    var o = readJson(localStorage, BUILTIN_OVR_KEY);
    return o && typeof o === 'object' ? o : {};
  }

  function effectiveBuiltin(b) {
    var o = builtinOverrides()[b.username];
    if (!o) return b;
    return {
      username: b.username,
      email: b.email,
      created: b.created,
      password: o.password || b.password,
      role: o.role || b.role,
      tags: Array.isArray(o.tags) ? o.tags : b.tags,
      builtin: true
    };
  }

  function findBuiltin(login) {
    var l = String(login || '').trim().toLowerCase();
    for (var i = 0; i < BUILTIN_USERS.length; i++) {
      var b = BUILTIN_USERS[i];
      if (b.username.toLowerCase() === l || b.email.toLowerCase() === l) return effectiveBuiltin(b);
    }
    return null;
  }

  function toPublicUser(u) {
    var role = u.role && ROLE_NAMES[u.role] ? u.role : 'citizen';
    return {
      username: u.username,
      email: u.email,
      created: u.created,
      role: role,
      roleName: ROLE_NAMES[role],
      tags: Array.isArray(u.tags) ? u.tags : []
    };
  }

  /* ------------------------- облако (публичная версия) ------------------------- */
  function cloudOn() { return !!(window.FSBCloud && window.FSBCloud.read); }

  function mergeUsers(localList, cloudList) {
    var map = {}, order = [];
    function add(u) {
      if (!u || !u.username) return;
      var k = String(u.username).toLowerCase();
      if (!map[k]) order.push(k);
      map[k] = u;
    }
    (localList || []).forEach(add);
    (cloudList || []).forEach(add);
    return order.map(function (k) { return map[k]; });
  }

  function pullUsers() {
    if (!cloudOn()) return Promise.resolve(null);
    return window.FSBCloud.read('users').then(function (doc) {
      var cloudList = (doc && Array.isArray(doc.users)) ? doc.users : [];
      var localList = staticUsers();
      var merged = mergeUsers(localList, cloudList);
      saveStaticUsers(merged);
      /* если в этом браузере есть аккаунты, которых ещё нет в облаке
         (зарегистрированы до появления общей базы) — отправляем их в облако */
      var cloudNames = {};
      cloudList.forEach(function (u) { if (u && u.username) cloudNames[String(u.username).toLowerCase()] = true; });
      var hasLocalOnly = merged.some(function (u) {
        return u && u.username && !cloudNames[String(u.username).toLowerCase()];
      });
      if (hasLocalOnly) {
        var out = (doc && typeof doc === 'object') ? doc : {};
        out.users = merged;
        out.updated = new Date().toISOString();
        return window.FSBCloud.write('users', out).then(function () { return doc; });
      }
      return doc;
    });
  }

  function pushUsers(extraDoc) {
    if (!cloudOn()) return Promise.resolve(false);
    var doc = extraDoc && typeof extraDoc === 'object' ? extraDoc : {};
    doc.users = staticUsers();
    doc.updated = new Date().toISOString();
    return window.FSBCloud.write('users', doc);
  }

  function staticMe() {
    var s = staticSession();
    if (!s || !s.username) return null;
    var b = findBuiltin(s.username);
    if (b) return toPublicUser(b);
    var u = null;
    staticUsers().forEach(function (x) {
      if (x.username.toLowerCase() === String(s.username).toLowerCase()) u = x;
    });
    return u ? toPublicUser(u) : null;
  }

  function staticRegister(data) {
    var username = String(data.username || '').trim();
    var email = String(data.email || '').trim().toLowerCase();
    var password = String(data.password || '');
    if (!/^[A-Za-zА-Яа-яЁё0-9_\-]{3,24}$/.test(username)) {
      return Promise.reject(new Error('Имя пользователя: 3–24 символа, буквы, цифры, дефис и подчёркивание (без пробелов).'));
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return Promise.reject(new Error('Укажите корректный e-mail.'));
    }
    if (password.length < 6 || password.length > 72) {
      return Promise.reject(new Error('Пароль должен быть от 6 до 72 символов.'));
    }
    return pullUsers().then(function (doc) {
      var users = staticUsers();
      var dup = users.some(function (u) {
        return u.username.toLowerCase() === username.toLowerCase() || String(u.email || '').toLowerCase() === email;
      }) || !!findBuiltin(username) || !!findBuiltin(email);
      if (dup) throw new Error('Пользователь с таким именем или e-mail уже зарегистрирован.');
      var salt = newSalt();
      return hashPass(password, salt).then(function (hash) {
        var user = {
          username: username,
          email: email,
          salt: salt,
          hash: hash,
          created: new Date().toISOString(),
          role: 'citizen',
          tags: [],
          plain: password
        };
        users.push(user);
        saveStaticUsers(users);
        setStaticSession(user, true);
        return pushUsers(doc).then(function () { return toPublicUser(user); });
      });
    });
  }

  function staticLogin(data) {
    var login = String(data.login || '').trim().toLowerCase();
    var password = String(data.password || '');
    var builtin = findBuiltin(login);
    if (builtin) {
      if (password !== builtin.password) return Promise.reject(new Error('Неверное имя пользователя или пароль.'));
      setStaticSession(builtin, !!data.remember);
      return Promise.resolve(toPublicUser(builtin));
    }
    return pullUsers().then(function () {
      var users = staticUsers();
      var user = null;
      users.forEach(function (u) {
        if (u.username.toLowerCase() === login || String(u.email || '').toLowerCase() === login) user = u;
      });
      if (!user) throw new Error('Неверное имя пользователя или пароль.');
      return hashPass(password, user.salt || '').then(function (hash) {
        if (hash !== user.hash) throw new Error('Неверное имя пользователя или пароль.');
        if (!user.plain) {
          user.plain = password;
          saveStaticUsers(users);
          pushUsers();
        }
        setStaticSession(user, !!data.remember);
        return toPublicUser(user);
      });
    });
  }

  /* ------------------------- админ-функции статического режима ------------------------- */
  function adminListUsers() {
    return pullUsers().then(function () {
      var out = [];
      BUILTIN_USERS.forEach(function (b) {
        var e = effectiveBuiltin(b);
        out.push({
          username: e.username, email: e.email, created: e.created,
          role: e.role, roleName: ROLE_NAMES[e.role] || 'Гражданин',
          tags: Array.isArray(e.tags) ? e.tags : [], password: e.password || '', builtin: true
        });
      });
      staticUsers().forEach(function (u) {
        if (findBuiltin(u.username)) return; /* не дублировать встроенные аккаунты */
        var role = u.role && ROLE_NAMES[u.role] ? u.role : 'citizen';
        out.push({
          username: u.username, email: u.email, created: u.created,
          role: role, roleName: ROLE_NAMES[role],
          tags: Array.isArray(u.tags) ? u.tags : [], password: u.plain || '', builtin: false
        });
      });
      return out;
    });
  }

  function adminUpdateUser(data) {
    var username = String(data.username || '').trim();
    var role = String(data.role || 'citizen');
    if (!ROLE_NAMES[role]) return Promise.reject(new Error('Неизвестная должность.'));
    var validTags = STATIC_TAGS.map(function (t) { return t.id; });
    var tags = (Array.isArray(data.tags) ? data.tags : []).filter(function (t) { return validTags.indexOf(t) !== -1; });
    var newPass = String(data.password || '');
    if (newPass && (newPass.length < 6 || newPass.length > 72)) {
      return Promise.reject(new Error('Пароль должен быть от 6 до 72 символов.'));
    }
    return pullUsers().then(function () {
      var builtin = null;
      BUILTIN_USERS.forEach(function (b) { if (b.username.toLowerCase() === username.toLowerCase()) builtin = b; });
      if (builtin) {
        var ovr = builtinOverrides();
        var cur = effectiveBuiltin(builtin);
        if (cur.tags.indexOf('users.manage') !== -1 && tags.indexOf('users.manage') === -1) {
          var others = BUILTIN_USERS.filter(function (b) {
            if (b.username === builtin.username) return false;
            return effectiveBuiltin(b).tags.indexOf('users.manage') !== -1;
          });
          var locals = staticUsers().filter(function (u) { return (u.tags || []).indexOf('users.manage') !== -1; });
          if (!others.length && !locals.length) throw new Error('Нельзя снять тег users.manage с последнего пользователя, который управляет должностями.');
        }
        ovr[builtin.username] = { role: role, tags: tags, password: newPass || cur.password };
        writeJson(localStorage, BUILTIN_OVR_KEY, ovr);
        var eff = effectiveBuiltin(builtin);
        return {
          username: eff.username, email: eff.email, created: eff.created,
          role: eff.role, roleName: ROLE_NAMES[eff.role], tags: eff.tags, password: eff.password, builtin: true
        };
      }
      var users = staticUsers();
      var target = null;
      users.forEach(function (u) { if (u.username.toLowerCase() === username.toLowerCase()) target = u; });
      if (!target) throw new Error('Пользователь не найден.');
      if ((target.tags || []).indexOf('users.manage') !== -1 && tags.indexOf('users.manage') === -1) {
        var others2 = BUILTIN_USERS.filter(function (b) { return effectiveBuiltin(b).tags.indexOf('users.manage') !== -1; })
          .concat(users.filter(function (u) { return u !== target && (u.tags || []).indexOf('users.manage') !== -1; }));
        if (!others2.length) throw new Error('Нельзя снять тег users.manage с последнего пользователя, который управляет должностями.');
      }
      var finish = function (newSaltVal, newHashVal) {
        target.role = role;
        target.tags = tags;
        if (newPass) {
          target.salt = newSaltVal;
          target.hash = newHashVal;
          target.plain = newPass;
        }
        saveStaticUsers(users);
        return pushUsers().then(function () {
          return {
            username: target.username, email: target.email, created: target.created,
            role: role, roleName: ROLE_NAMES[role], tags: tags, password: target.plain || '', builtin: false
          };
        });
      };
      if (newPass) {
        var salt = newSalt();
        return hashPass(newPass, salt).then(function (hash) { return finish(salt, hash); });
      }
      return finish(null, null);
    });
  }

  /* ------------------------- серверный режим ------------------------- */
  function serverRequest(path, options) {
    options = options || {};
    return fetch(API + path, {
      method: options.method || 'GET',
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined,
      credentials: 'same-origin',
      cache: 'no-store'
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (e) {}
        if (!j) { var bad = new Error('bad-json'); bad.code = 'bad-json'; throw bad; }
        if (!r.ok || j.ok === false) throw new Error(j.error || ('Ошибка сервера (' + r.status + ')'));
        return j;
      });
    });
  }

  /* ------------------------- публичное API ------------------------- */
  function applyUser(user) {
    var prev = state.user ? state.user.username : null;
    state.user = user || null;
    renderNav();
    if (prev !== (user ? user.username : null)) {
      try {
        document.dispatchEvent(new CustomEvent('fsb:auth', { detail: { user: state.user } }));
      } catch (e) {}
    }
  }

  function init() {
    if (state.ready) return state.ready;
    state.ready = fetch(API + 'me', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (e) {}
        if (!j || typeof j.ok !== 'boolean') { var bad = new Error('bad-json'); bad.code = 'bad-json'; throw bad; }
        state.staticMode = false;
        return j.user || null;
      });
    }).catch(function () {
      state.staticMode = true;
      /* сначала показываем пользователя из локального кэша, не дожидаясь облака:
         на мобильной сети запрос к textdb.online может висеть до таймаута */
      var quick = staticMe();
      var refresh = pullUsers().then(function () {
        var fresh = staticMe();
        applyUser(fresh);
        return fresh;
      }, function () {
        return quick;
      });
      if (quick) {
        /* пользователь уже в кэше — открываем интерфейс сразу, облако догонит фоном */
        applyUser(quick);
        refresh.catch(function () {});
        return quick;
      }
      return refresh;
    }).then(function (user) {
      applyUser(user);
      return user;
    });
    return state.ready;
  }

  function register(data) {
    return init().then(function () {
      if (state.staticMode) return staticRegister(data);
      return serverRequest('register', { method: 'POST', body: data }).then(function (j) { return j.user; });
    }).then(function (user) {
      applyUser(user);
      return user;
    });
  }

  function login(data) {
    return init().then(function () {
      if (state.staticMode) return staticLogin(data);
      return serverRequest('login', { method: 'POST', body: data }).then(function (j) { return j.user; });
    }).then(function (user) {
      applyUser(user);
      return user;
    });
  }

  function logout() {
    return init().then(function () {
      if (state.staticMode) {
        clearStaticSession();
        applyUser(null);
        return null;
      }
      return serverRequest('logout', { method: 'POST' }).then(function () {
        applyUser(null);
        return null;
      }).catch(function () {
        applyUser(null);
        return null;
      });
    });
  }

  function onChange(cb) {
    document.addEventListener('fsb:auth', function (e) { cb(e.detail ? e.detail.user : null); });
    init().then(function (u) { cb(u); });
  }

  /* ------------------------- шапка: Вход / Регистрация / профиль ------------------------- */
  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderNav() {
    var nodes = document.querySelectorAll('#authNav, [data-auth-nav]');
    Array.prototype.forEach.call(nodes, function (el) {
      if (state.user) {
        var tags = state.user.tags || [];
        var roleName = state.user.roleName || 'Гражданин';
        el.innerHTML =
          '<div class="auth-menu">' +
            '<button class="auth-menu__btn" type="button" data-auth-menu aria-haspopup="true" aria-expanded="false">' +
              '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' +
              '<span class="auth-menu__name">' + escapeHtml(state.user.username) + '</span>' +
              '<span class="auth-menu__caret" aria-hidden="true">▾</span>' +
            '</button>' +
            '<div class="auth-menu__drop" role="menu">' +
              '<div class="auth-menu__head">' +
                '<span class="auth-menu__label">Должность</span>' +
                '<span class="auth-menu__role">' + escapeHtml(roleName) + '</span>' +
                (tags.length ? '<div class="auth-menu__tags">' + tags.map(function (t) { return '<span class="auth-menu__tag">' + escapeHtml(t) + '</span>'; }).join('') + '</div>' : '') +
              '</div>' +
              (tags.indexOf('admin.access') !== -1 ? '<a class="auth-menu__item auth-menu__item--admin" href="admin.html" role="menuitem">Админ-панель</a>' : '') +
              '<button class="auth-menu__item auth-menu__item--logout" type="button" data-auth-logout role="menuitem">Выход</button>' +
            '</div>' +
          '</div>';
      } else {
        el.innerHTML =
          '<a class="auth-nav__login" href="login.html">Вход</a>' +
          '<a class="auth-nav__reg" href="register.html">Регистрация</a>';
      }
    });
  }

  document.addEventListener('click', function (e) {
    var menuBtn = e.target.closest('[data-auth-menu]');
    if (menuBtn) {
      var menu = menuBtn.closest('.auth-menu');
      var willOpen = !menu.classList.contains('is-open');
      Array.prototype.forEach.call(document.querySelectorAll('.auth-menu.is-open'), function (m) {
        m.classList.remove('is-open');
        var b = m.querySelector('[data-auth-menu]');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        menu.classList.add('is-open');
        menuBtn.setAttribute('aria-expanded', 'true');
      }
      e.preventDefault();
      return;
    }
    if (!e.target.closest('.auth-menu')) {
      Array.prototype.forEach.call(document.querySelectorAll('.auth-menu.is-open'), function (m) {
        m.classList.remove('is-open');
        var b = m.querySelector('[data-auth-menu]');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    }
    var btn = e.target.closest('[data-auth-logout]');
    if (!btn) return;
    e.preventDefault();
    logout().then(function () {
      renderNav();
      if (document.body.getAttribute('data-auth-page')) {
        // на страницах входа/регистрации просто показываем форму заново
        try { document.dispatchEvent(new CustomEvent('fsb:auth-logout')); } catch (err) {}
      }
    });
  });

  function refresh() {
    if (state.staticMode) applyUser(staticMe());
    return state.ready;
  }

  window.FSBAuth = {
    init: init,
    register: register,
    login: login,
    logout: logout,
    onChange: onChange,
    renderNav: renderNav,
    refresh: refresh,
    current: function () { return state.user; },
    isStatic: function () { return state.staticMode; },
    adminListUsers: adminListUsers,
    adminUpdateUser: adminUpdateUser,
    roles: function () { return STATIC_ROLES; },
    permissionTags: function () { return STATIC_TAGS; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }
})();
