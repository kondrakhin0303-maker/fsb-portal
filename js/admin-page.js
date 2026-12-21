/* ==========================================================================
   Панель офицера: результаты экзамена, заявления и должности пользователей.
   Доступ — по учётной записи и тегам разрешений (admin.access, users.manage и др.)
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var state = {
    tab: 'results',
    search: '',
    filter: 'all',
    allowed: false,
    static: false,
    user: null,
    data: { results: [], applications: [], leaders: [], stats: {} },
    users: [],
    roles: [],
    permissionTags: [],
    shotCache: {}
  };

  var els = {
    dash: $('#adminDash'),
    gate: $('#adminGate'),
    who: $('#adminWho'),
    stats: $('#adminStats'),
    search: $('#adminSearch'),
    filter: $('#adminFilter'),
    tableWrap: $('#adminTableWrap'),
    note: $('#adminNote'),
    refresh: $('#adminRefresh'),
    exportBtn: $('#adminExport'),
    usersTab: $('#adminUsersTab'),
    lightbox: $('#adminLightbox'),
    lightboxImg: $('#adminLightboxImg'),
    lightboxClose: $('#adminLightboxClose')
  };

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formatDate(iso) {
    if (!iso) return '—';
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return iso;
    }
  }

  function formatSeconds(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function api(path, opts) {
    opts = opts || {};
    return fetch(path, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin',
      cache: 'no-store'
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (e) {}
        if (!r.ok || !j || !j.ok) {
          throw new Error((j && j.error) || ('Ошибка сервера (' + r.status + ')'));
        }
        return j;
      });
    });
  }

  function lsRead(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || 'null');
      return v === null || v === undefined ? fallback : v;
    } catch (e) { return fallback; }
  }

  function lsWrite(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function mergeById(localList, cloudList) {
    var map = {}, order = [];
    function add(x) {
      if (!x || !x.id) return;
      if (!map[x.id]) order.push(x.id);
      map[x.id] = x;
    }
    (Array.isArray(localList) ? localList : []).forEach(add);
    (Array.isArray(cloudList) ? cloudList : []).forEach(add);
    return order.map(function (id) { return map[id]; });
  }

  function setNote(text, isError) {
    if (!els.note) return;
    els.note.textContent = text;
    els.note.style.color = isError ? '#ff9d9d' : '';
  }

  /* ------------------------- доступ по тегам разрешений ------------------------- */
  function hasTag(tag) {
    return !!(state.user && (state.user.tags || []).indexOf(tag) !== -1);
  }

  function showGate(icon, title, text, actionsHtml) {
    if (!els.gate) return;
    els.dash.hidden = true;
    els.gate.hidden = false;
    els.gate.innerHTML =
      '<div class="admin-gate__card">' +
        '<div class="admin-gate__icon">' + (icon || 'ФСБ') + '</div>' +
        '<h2>' + escapeHtml(title) + '</h2>' +
        '<p>' + text + '</p>' +
        '<div class="admin-gate__actions">' + (actionsHtml || '') + '</div>' +
      '</div>';
  }

  function renderWho(user) {
    if (!els.who) return;
    var tags = user.tags || [];
    els.who.hidden = false;
    els.who.innerHTML =
      '<span class="admin-who__item"><span class="admin-who__label">Пользователь</span><b>' + escapeHtml(user.username) + '</b></span>' +
      '<span class="admin-who__item"><span class="admin-who__label">Должность</span><b class="admin-who__role">' + escapeHtml(user.roleName || 'Гражданин') + '</b></span>' +
      '<span class="admin-who__item admin-who__tags"><span class="admin-who__label">Теги разрешений</span>' +
        (tags.length
          ? tags.map(function (t) { return '<span class="admin-perm-tag">' + escapeHtml(t) + '</span>'; }).join('')
          : '<span class="muted">нет</span>') +
      '</span>';
  }

  function applyAccess() {
    var auth = window.FSBAuth;
    if (!auth) {
      showGate('', 'Авторизация недоступна', 'Не удалось загрузить модуль входа.', '<a class="btn btn--ghost btn--sm" href="index.html">На главную</a>');
      return;
    }
    if (!state.allowed) {
      showGate('ФСБ', 'Проверка доступа', 'Проверяем учётную запись и права доступа…', '');
    }
    var settled = false;
    var slowTimer = setTimeout(function () {
      if (settled || state.allowed) return;
      showGate('', 'Проверка затянулась',
        'Не удалось быстро получить данные учётной записи — возможно, нет связи с общей базой. Проверьте интернет и попробуйте ещё раз.',
        '<button class="btn btn--gold btn--sm" type="button" data-gate-retry>Повторить</button><a class="btn btn--ghost btn--sm" href="login.html">Войти</a><a class="btn btn--ghost btn--sm" href="index.html">На главную</a>');
    }, 9000);
    auth.init().then(function (user) {
      settled = true;
      clearTimeout(slowTimer);
      state.user = user;
      state.static = !!auth.isStatic();
      if (!user) {
        state.allowed = false;
        showGate('', 'Требуется вход',
          'Панель офицера открывается только для авторизованных пользователей с тегом разрешения <code>admin.access</code>. Войдите в свою учётную запись.',
          '<a class="btn btn--gold btn--sm" href="login.html">Войти</a><a class="btn btn--ghost btn--sm" href="register.html">Регистрация</a><a class="btn btn--ghost btn--sm" href="index.html">На главную</a>');
        return;
      }
      if (!hasTag('admin.access')) {
        state.allowed = false;
        var tags = user.tags || [];
        showGate('', 'Нет доступа к панели',
          'Ваша должность — <b>' + escapeHtml(user.roleName || 'Гражданин') + '</b>. Для входа в панель нужен тег разрешения <code>admin.access</code>' +
          (tags.length ? '. Ваши теги: ' + tags.map(function (t) { return '<code>' + escapeHtml(t) + '</code>'; }).join(', ') : '. Теги разрешений не выданы') + '. Обратитесь к куратору или администратору.',
          '<a class="btn btn--ghost btn--sm" href="index.html">На главную</a><button class="btn btn--ghost btn--sm" type="button" data-auth-logout>Выйти</button>');
        return;
      }

      state.allowed = true;
      if (els.gate) els.gate.hidden = true;
      els.dash.hidden = false;
      renderWho(user);

      var canManage = hasTag('users.manage');
      if (els.usersTab) els.usersTab.hidden = !canManage;
      if (state.tab === 'users' && !canManage) state.tab = 'results';

      loadOverview(true);
      if (canManage) loadUsers(true);
      renderAll();
    }).catch(function (err) {
      settled = true;
      clearTimeout(slowTimer);
      showGate('', 'Ошибка проверки доступа',
        'Не удалось проверить учётную запись: ' + escapeHtml(err && err.message ? err.message : 'неизвестная ошибка') + '.',
        '<button class="btn btn--gold btn--sm" type="button" data-gate-retry>Повторить</button><a class="btn btn--ghost btn--sm" href="index.html">На главную</a>');
    });
  }

  /* ------------------------- загрузка ------------------------- */
  function loadOverview(silent) {
    if (!state.allowed) return;
    if (state.static) {
      var cloud = window.FSBCloud || null;
      var pApps = cloud ? cloud.read('apps') : Promise.resolve(null);
      var pExams = cloud ? cloud.read('exams') : Promise.resolve(null);
      var pLeaders = cloud ? cloud.read('leaders') : Promise.resolve(null);
      Promise.all([pApps, pExams, pLeaders]).then(function (res) {
        var cApps = (res[0] && Array.isArray(res[0].items)) ? res[0].items : [];
        var cExams = (res[1] && Array.isArray(res[1].items)) ? res[1].items : [];
        var cLeaders = (res[2] && Array.isArray(res[2].items)) ? res[2].items : [];
        var results = mergeById(lsRead('fbs_exam_results', []), cExams);
        var decisions = lsRead('fbs_admin_result_decisions', {});
        results = results.map(function (r) {
          if (r && decisions && decisions[r.id]) r.decision = decisions[r.id];
          return r;
        });
        var apps = mergeById(lsRead('fbs_lr_applications', []), cApps);
        var statuses = lsRead('fbs_admin_app_status', {});
        apps = apps.map(function (x) {
          if (x && statuses && statuses[x.id]) x.status = statuses[x.id];
          return x;
        });
        var leaders = mergeById(lsRead('fbs_leader_applications', []), cLeaders);
        var leaderStatuses = lsRead('fbs_admin_leader_status', {});
        leaders = leaders.map(function (x) {
          if (x && leaderStatuses && leaderStatuses[x.id]) x.status = leaderStatuses[x.id];
          return x;
        });
        state.data = { results: results, applications: apps, leaders: leaders, stats: {} };
        recomputeStats();
        renderAll();
        if (!silent) setNote('Публичная версия: общая база (облако) + этот браузер.');
      });
      return;
    }
    api('/api/admin/overview').then(function (res) {
      state.data = {
        results: Array.isArray(res.results) ? res.results : [],
        applications: Array.isArray(res.applications) ? res.applications : [],
        leaders: Array.isArray(res.leaders) ? res.leaders : [],
        stats: res.stats || {}
      };
      renderAll();
      if (!silent) setNote('Данные загружены с сервера.');
    }).catch(function (err) {
      if (!silent) setNote('Ошибка загрузки: ' + err.message + '.', true);
    });
  }

  function loadUsers(silent) {
    if (!state.allowed || !hasTag('users.manage')) return;
    if (state.static) {
      state.roles = window.FSBAuth.roles();
      state.permissionTags = window.FSBAuth.permissionTags();
      window.FSBAuth.adminListUsers().then(function (list) {
        state.users = Array.isArray(list) ? list : [];
        renderAll();
        if (!silent) setNote('Пользователи: общая база (облако) + этот браузер.');
      });
      return;
    }
    api('/api/admin/users').then(function (res) {
      state.users = Array.isArray(res.users) ? res.users : [];
      state.roles = Array.isArray(res.roles) ? res.roles : [];
      state.permissionTags = Array.isArray(res.permissionTags) ? res.permissionTags : [];
      renderAll();
      if (!silent) setNote('Список пользователей обновлён.');
    }).catch(function (err) {
      if (!silent) setNote('Ошибка загрузки пользователей: ' + err.message, true);
    });
  }

  /* ------------------------- статистика ------------------------- */
  function renderStats() {
    var s = state.data.stats || {};
    var items = [
      { label: 'Всего экзаменов', value: s.results || 0, cls: '' },
      { label: 'Зачётов', value: s.passed || 0, cls: 'admin-stat--pass' },
      { label: 'Незачётов', value: s.failed || 0, cls: 'admin-stat--fail' },
      { label: 'Аннулировано', value: s.cancelled || 0, cls: 'admin-stat--cancel' },
      { label: 'Допущено к практике', value: s.admitted || 0, cls: 'admin-stat--admit' },
      { label: 'Заявлений (новых)', value: (s.applications || 0) + ' (' + (s.newApplications || 0) + ')', cls: '' },
      { label: 'Лидеры МВД (новых)', value: (s.leaders || 0) + ' (' + (s.newLeaders || 0) + ')', cls: '' }
    ];
    if (state.users.length && hasTag('users.manage')) {
      items.push({ label: 'Пользователей', value: state.users.length, cls: '' });
    }
    els.stats.innerHTML = items.map(function (it) {
      return '<div class="admin-stat ' + it.cls + '"><span>' + escapeHtml(it.label) + '</span><strong>' + escapeHtml(it.value) + '</strong></div>';
    }).join('');
    els.stats.setAttribute('data-count', String(items.length));
  }

  /* ------------------------- фильтры ------------------------- */
  function renderFilterOptions() {
    var options;
    if (state.tab === 'results') {
      options = [
        ['all', 'Все результаты'],
        ['passed', 'Зачёт'],
        ['failed', 'Незачёт'],
        ['cancelled', 'Аннулирован'],
        ['admitted', 'Допущен к практике']
      ];
    } else if (state.tab === 'applications') {
      options = [
        ['all', 'Все заявления'],
        ['new', 'Новые'],
        ['accepted', 'Принятые'],
        ['rejected', 'Отклонённые']
      ];
    } else if (state.tab === 'leaders') {
      options = [
        ['all', 'Все заявления'],
        ['new', 'Новые'],
        ['accepted', 'Одобренные'],
        ['rejected', 'Отклонённые']
      ];
    } else {
      options = [['all', 'Все должности']];
      state.roles.forEach(function (r) { options.push([r.id, r.name]); });
    }
    if (!options.some(function (o) { return o[0] === state.filter; })) state.filter = 'all';
    els.filter.innerHTML = options.map(function (o) {
      return '<option value="' + o[0] + '"' + (o[0] === state.filter ? ' selected' : '') + '>' + escapeHtml(o[1]) + '</option>';
    }).join('');
  }

  function resultStatus(r) {
    if (r.cancelled) return { cls: 'admin-badge--cancel', text: 'Аннулирован' };
    if (r.passed) return { cls: 'admin-badge--pass', text: 'Зачёт' };
    return { cls: 'admin-badge--fail', text: 'Незачёт' };
  }

  function appStatus(a) {
    var st = a.status || 'new';
    if (st === 'accepted') return { cls: 'admin-badge--pass', text: 'Принят' };
    if (st === 'rejected') return { cls: 'admin-badge--fail', text: 'Отклонён' };
    return { cls: 'admin-badge--new', text: 'Новый' };
  }

  function leaderStatus(a) {
    var st = a.status || 'new';
    if (st === 'accepted') return { cls: 'admin-badge--pass', text: 'Одобрено' };
    if (st === 'rejected') return { cls: 'admin-badge--fail', text: 'Отклонено' };
    return { cls: 'admin-badge--new', text: 'Новое' };
  }

  function blobUrl(key) {
    if (!key) return '';
    if (window.FSBCloud && window.FSBCloud.blobUrl) return window.FSBCloud.blobUrl(key);
    return 'https://kvdb.io/7U8ZbF4VN7m9yXksqCCnNV/' + key;
  }

  function filteredResults() {
    var q = state.search.trim().toLowerCase();
    return state.data.results.slice().reverse().filter(function (r) {
      if (state.filter === 'passed' && !(r.passed && !r.cancelled)) return false;
      if (state.filter === 'failed' && !(!r.passed && !r.cancelled)) return false;
      if (state.filter === 'cancelled' && !r.cancelled) return false;
      if (state.filter === 'admitted' && r.decision !== 'admitted') return false;
      if (!q) return true;
      return [r.id, r.nick, r.vk, r.date, r.score, r.decision].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function filteredApplications() {
    var q = state.search.trim().toLowerCase();
    return state.data.applications.slice().reverse().filter(function (a) {
      var st = a.status || 'new';
      if (state.filter !== 'all' && st !== state.filter) return false;
      if (!q) return true;
      return [a.id, a.nickname, a.contact, a.icVk, a.icName, a.divisionName, a.division, a.experience, a.hours, a.motivation, a.date].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function filteredLeaders() {
    var q = state.search.trim().toLowerCase();
    return state.data.leaders.slice().reverse().filter(function (a) {
      var st = a.status || 'new';
      if (state.filter !== 'all' && st !== state.filter) return false;
      if (!q) return true;
      return [a.id, a.date, a.name, a.nickname, a.about, a.improvements, a.rulesAck, a.leaderExperience, a.leaderExperienceText, a.online, a.vk].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function filteredUsers() {
    var q = state.search.trim().toLowerCase();
    return state.users.filter(function (u) {
      if (state.filter !== 'all' && (u.role || 'citizen') !== state.filter) return false;
      if (!q) return true;
      return [u.username, u.email, u.roleName, (u.tags || []).join(' ')].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  /* ------------------------- заявления на лидерский пост МВД ------------------------- */
  function loadShot(key) {
    if (!key) return Promise.resolve(null);
    if (state.shotCache[key]) return state.shotCache[key];
    var req = (window.FSBCloud && window.FSBCloud.getBlob)
      ? window.FSBCloud.getBlob(key)
      : Promise.resolve(null);
    var p = req.then(function (txt) {
      return (txt && /^data:image\//.test(txt)) ? txt : null;
    }, function () { return null; });
    state.shotCache[key] = p;
    return p;
  }

  function hydrateLeaderShots() {
    $$('.admin-leader__shot', els.tableWrap).forEach(function (box) {
      var key = box.getAttribute('data-shot-key');
      if (!key) {
        box.innerHTML = '<span class="muted">Скриншот не указан</span>';
        return;
      }
      loadShot(key).then(function (url) {
        if (!box.isConnected) return;
        if (!url) {
          delete state.shotCache[key];
          box.innerHTML = '<span class="muted">Скриншот недоступен — проверьте соединение и нажмите «Обновить».</span>';
          return;
        }
        var img = document.createElement('img');
        img.src = url;
        img.alt = box.getAttribute('data-shot-title') || 'Скриншот из заявления';
        img.title = 'Нажмите, чтобы открыть в полном размере';
        box.innerHTML = '';
        box.appendChild(img);
      });
    });
  }

  function renderLeaders() {
    var list = filteredLeaders();
    if (!list.length) {
      els.tableWrap.innerHTML = '<div class="admin-empty">Заявлений на лидерский пост МВД пока нет' + (state.search || state.filter !== 'all' ? ' по выбранному фильтру' : '') + '.</div>';
      return;
    }
    els.tableWrap.innerHTML = '<div class="admin-leaders">' + list.map(function (a) {
      var st = leaderStatus(a);
      var s = a.status || 'new';
      var expHtml = escapeHtml(a.leaderExperience || 'Нет') +
        (a.leaderExperienceText ? '<span class="admin-leader__exp-text">' + escapeHtml(a.leaderExperienceText) + '</span>' : '');
      return '<article class="admin-leader" data-leader-card="' + escapeHtml(a.id) + '">' +
        '<header class="admin-leader__head">' +
          '<div class="admin-leader__top">' +
            '<span class="admin-badge ' + st.cls + '">' + st.text + '</span>' +
            '<span class="admin-leader__id mono">' + escapeHtml(a.id) + '</span>' +
            '<span class="muted">' + escapeHtml(formatDate(a.date)) + '</span>' +
          '</div>' +
          '<div class="admin-actions">' +
            '<button class="admin-btn admin-btn--pass' + (s === 'accepted' ? ' is-current' : '') + '" type="button" data-leader-id="' + escapeHtml(a.id) + '" data-leader-status="accepted">Одобрить</button>' +
            '<button class="admin-btn admin-btn--fail' + (s === 'rejected' ? ' is-current' : '') + '" type="button" data-leader-id="' + escapeHtml(a.id) + '" data-leader-status="rejected">Отклонить</button>' +
            (s !== 'new' ? '<button class="admin-btn" type="button" data-leader-id="' + escapeHtml(a.id) + '" data-leader-status="new">Сбросить</button>' : '') +
          '</div>' +
        '</header>' +
        '<div class="admin-leader__grid">' +
          '<div class="admin-leader__col">' +
            '<div class="admin-leader__field"><span class="admin-leader__label">1. Ваше имя</span><p>' + escapeHtml(a.name || '—') + '</p></div>' +
            '<div class="admin-leader__field"><span class="admin-leader__label">2. Игровой nickname</span><p><strong>' + escapeHtml(a.nickname || '—') + '</strong></p></div>' +
            '<div class="admin-leader__field"><span class="admin-leader__label">9. VK</span><p class="admin-leader__vk">' + escapeHtml(a.vk || '—') + '</p></div>' +
            '<div class="admin-leader__field"><span class="admin-leader__label">3. Расскажите о себе</span><p class="admin-leader__text">' + escapeHtml(a.about || '—') + '</p></div>' +
          '</div>' +
          '<div class="admin-leader__col">' +
            '<div class="admin-leader__field"><span class="admin-leader__label">4. Улучшения для фракции</span><p class="admin-leader__text">' + escapeHtml(a.improvements || '—') + '</p></div>' +
            '<div class="admin-leader__meta">' +
              '<div><span class="admin-leader__label">5. Ознакомлен с правилами</span><p>' + escapeHtml(a.rulesAck || '—') + '</p></div>' +
              '<div><span class="admin-leader__label">6. Опыт на лидерском посту</span><p>' + expHtml + '</p></div>' +
              '<div><span class="admin-leader__label">7. Дневной онлайн</span><p>' + escapeHtml(a.online || '—') + '</p></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="admin-leader__shots">' +
          '<figure class="admin-leader__shot-fig">' +
            '<figcaption>8. Скриншот игровой статистики (/stats)</figcaption>' +
            '<div class="admin-leader__shot" data-shot-key="' + escapeHtml(a.statsKey || '') + '" data-shot-title="Скриншот статистики /stats · ' + escapeHtml(a.nickname || '') + '">' +
              '<span class="muted">Загрузка скриншота…</span>' +
            '</div>' +
          '</figure>' +
          '<figure class="admin-leader__shot-fig">' +
            '<figcaption>10. Трудовая книжка</figcaption>' +
            '<div class="admin-leader__shot" data-shot-key="' + escapeHtml(a.bookKey || '') + '" data-shot-title="Трудовая книжка · ' + escapeHtml(a.nickname || '') + '">' +
              '<span class="muted">Загрузка скриншота…</span>' +
            '</div>' +
          '</figure>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
    hydrateLeaderShots();
  }

  /* ------------------------- таблицы ------------------------- */
  function renderTable() {
    if (!state.allowed) return;
    if (state.tab === 'leaders') {
      renderLeaders();
      return;
    }
    if (state.tab === 'results') {
      var rows = filteredResults();
      if (!rows.length) {
        els.tableWrap.innerHTML = '<div class="admin-empty">Результатов экзамена пока нет' + (state.search || state.filter !== 'all' ? ' по выбранному фильтру' : '') + '.</div>';
        return;
      }
      els.tableWrap.innerHTML = '<table class="admin-table"><thead><tr>' +
        '<th>Дата</th><th>Номер</th><th>Кандидат</th><th>Балл</th><th>Статус</th><th>Время / нарушения</th><th>Решение офицера</th>' +
        '</tr></thead><tbody>' + rows.map(function (r) {
          var st = resultStatus(r);
          var dec = r.decision || '';
          return '<tr>' +
            '<td class="muted">' + escapeHtml(formatDate(r.date)) + '</td>' +
            '<td class="mono">' + escapeHtml(r.id) + '</td>' +
            '<td><strong>' + escapeHtml(r.nick) + '</strong><div class="muted">ВК ID: ' + escapeHtml(r.vk) + '</div></td>' +
            '<td><strong>' + escapeHtml(r.score) + ' / ' + escapeHtml(r.total) + '</strong></td>' +
            '<td><span class="admin-badge ' + st.cls + '">' + st.text + '</span>' +
              (dec === 'admitted' ? '<div style="margin-top:6px"><span class="admin-badge admin-badge--admit">Допущен</span></div>' : '') +
              (dec === 'rejected' ? '<div style="margin-top:6px"><span class="admin-badge admin-badge--muted">Отказ</span></div>' : '') +
            '</td>' +
            '<td class="muted">' + escapeHtml(formatSeconds(r.elapsedSec)) + '<br>нарушений: ' + escapeHtml(r.violations || 0) + '</td>' +
            '<td><div class="admin-actions">' +
              '<button class="admin-btn admin-btn--pass' + (dec === 'admitted' ? ' is-current' : '') + '" type="button" data-result-id="' + escapeHtml(r.id) + '" data-decision="admitted">Допущен</button>' +
              '<button class="admin-btn admin-btn--fail' + (dec === 'rejected' ? ' is-current' : '') + '" type="button" data-result-id="' + escapeHtml(r.id) + '" data-decision="rejected">Отказ</button>' +
              (dec ? '<button class="admin-btn" type="button" data-result-id="' + escapeHtml(r.id) + '" data-decision="">Сбросить</button>' : '') +
            '</div></td>' +
          '</tr>';
        }).join('') + '</tbody></table>';
    } else if (state.tab === 'applications') {
      var apps = filteredApplications();
      if (!apps.length) {
        els.tableWrap.innerHTML = '<div class="admin-empty">Рапортов пока нет' + (state.search || state.filter !== 'all' ? ' по выбранному фильтру' : '') + '.</div>';
        return;
      }
      els.tableWrap.innerHTML = '<table class="admin-table"><thead><tr>' +
        '<th>Дата</th><th>Номер</th><th>Кандидат</th><th>Возраст</th><th>Подразделение</th><th>Опыт / онлайн</th><th>Мотивация</th><th>Статус</th>' +
        '</tr></thead><tbody>' + apps.map(function (a) {
          var st = appStatus(a);
          var s = a.status || 'new';
          return '<tr>' +
            '<td class="muted">' + escapeHtml(formatDate(a.date)) + '</td>' +
            '<td class="mono">' + escapeHtml(a.id) + '</td>' +
            '<td><strong>' + escapeHtml(a.nickname || '—') + '</strong><div class="muted">VK: ' + escapeHtml(a.contact || a.icVk || '—') + '</div></td>' +
            '<td>' + escapeHtml(a.age || a.icAge || '—') + '</td>' +
            '<td>' + escapeHtml(a.divisionName || a.division || '—') + '</td>' +
            '<td class="muted">' + escapeHtml(a.experience || '—') + '<br>' + escapeHtml(a.hours || '') + '</td>' +
            '<td class="motivation">' + escapeHtml(a.motivation || '') + '</td>' +
            '<td><span class="admin-badge ' + st.cls + '">' + st.text + '</span>' +
              '<div class="admin-actions" style="margin-top:8px">' +
                '<button class="admin-btn admin-btn--pass' + (s === 'accepted' ? ' is-current' : '') + '" type="button" data-app-id="' + escapeHtml(a.id) + '" data-app-status="accepted">Принять</button>' +
                '<button class="admin-btn admin-btn--fail' + (s === 'rejected' ? ' is-current' : '') + '" type="button" data-app-id="' + escapeHtml(a.id) + '" data-app-status="rejected">Отклонить</button>' +
                (s !== 'new' ? '<button class="admin-btn" type="button" data-app-id="' + escapeHtml(a.id) + '" data-app-status="new">Сбросить</button>' : '') +
              '</div>' +
            '</td>' +
          '</tr>';
        }).join('') + '</tbody></table>';
    } else {
      renderUsersTable();
    }
  }

  /* ------------------------- пользователи и должности ------------------------- */
  function roleDefaultTags(roleId) {
    for (var i = 0; i < state.roles.length; i++) {
      if (state.roles[i].id === roleId) return state.roles[i].tags || [];
    }
    return [];
  }

  function renderUsersTable() {
    var list = filteredUsers();
    if (!list.length) {
      els.tableWrap.innerHTML = '<div class="admin-empty">Пользователи не найдены' + (state.search || state.filter !== 'all' ? ' по выбранному фильтру' : '') + '.</div>';
      return;
    }
    var roles = state.roles;
    var tags = state.permissionTags;
    els.tableWrap.innerHTML = '<table class="admin-table admin-users-table"><thead><tr>' +
      '<th>Пользователь</th><th>Регистрация</th><th>Пароль</th><th>Должность</th><th>Теги разрешений</th><th>Сохранить</th>' +
      '</tr></thead><tbody>' + list.map(function (u) {
        var uname = u.username;
        var roleId = u.role || 'citizen';
        var utags = u.tags || [];
        return '<tr data-user-row="' + escapeHtml(uname) + '">' +
          '<td><strong>' + escapeHtml(uname) + '</strong><div class="muted">' + escapeHtml(u.email || '—') + '</div></td>' +
          '<td class="muted">' + escapeHtml(formatDate(u.created)) + '</td>' +
          '<td><div class="admin-pass" data-pass-view="' + escapeHtml(uname) + '">' + (u.password ? escapeHtml(u.password) : '<span class="muted">не сохранён</span>') + '</div>' +
            '<input type="text" class="admin-pass-input" data-pass-input="' + escapeHtml(uname) + '" placeholder="Новый пароль" maxlength="72" autocomplete="off"></td>' +
          '<td><select class="admin-select" data-role-select="' + escapeHtml(uname) + '">' +
            roles.map(function (r) {
              return '<option value="' + escapeHtml(r.id) + '"' + (r.id === roleId ? ' selected' : '') + '>' + escapeHtml(r.name) + '</option>';
            }).join('') +
          '</select></td>' +
          '<td><div class="admin-tags">' +
            tags.map(function (t) {
              return '<label class="admin-tag-check" title="' + escapeHtml(t.name) + '">' +
                '<input type="checkbox" data-tag-for="' + escapeHtml(uname) + '" value="' + escapeHtml(t.id) + '"' + (utags.indexOf(t.id) !== -1 ? ' checked' : '') + '>' +
                '<span><code>' + escapeHtml(t.id) + '</code> ' + escapeHtml(t.name) + '</span>' +
              '</label>';
            }).join('') +
          '</div></td>' +
          '<td><button class="admin-btn admin-btn--pass" type="button" data-user-save="' + escapeHtml(uname) + '">Сохранить</button>' +
            '<div class="admin-user-result" data-user-result="' + escapeHtml(uname) + '"></div></td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  function onTableChange(e) {
    var sel = e.target.closest('[data-role-select]');
    if (sel) {
      var uname = sel.getAttribute('data-role-select');
      var defaults = roleDefaultTags(sel.value);
      $$('[data-tag-for="' + uname.replace(/"/g, '\\"') + '"]', els.tableWrap).forEach(function (cb) {
        cb.checked = defaults.indexOf(cb.value) !== -1;
      });
    }
  }

  function saveUser(uname, btn) {
    var row = els.tableWrap.querySelector('[data-user-row="' + uname.replace(/"/g, '\\"') + '"]');
    if (!row) return;
    var sel = row.querySelector('[data-role-select]');
    var tags = $$('input[type="checkbox"]', row).filter(function (cb) { return cb.checked; }).map(function (cb) { return cb.value; });
    var passInput = row.querySelector('[data-pass-input]');
    var newPass = passInput ? passInput.value.trim() : '';
    var resEl = row.querySelector('[data-user-result]');
    if (resEl) { resEl.textContent = ''; resEl.className = 'admin-user-result'; }
    btn.disabled = true;
    var body = { username: uname, role: sel.value, tags: tags };
    if (newPass) body.password = newPass;
    var saveReq = state.static
      ? window.FSBAuth.adminUpdateUser(body).then(function (u) { return { user: u }; })
      : api('/api/admin/user-update', { method: 'POST', body: body });
    saveReq.then(function (res) {
      btn.disabled = false;
      state.users = state.users.map(function (u) { return u.username.toLowerCase() === uname.toLowerCase() ? res.user : u; });
      var passView = row.querySelector('[data-pass-view]');
      if (passView) passView.textContent = res.user.password || 'не сохранён';
      if (passInput) passInput.value = '';
      if (resEl) { resEl.textContent = 'Сохранено: ' + res.user.roleName + (res.user.tags.length ? ' · ' + res.user.tags.join(', ') : '') + (newPass ? ' · пароль обновлён' : ''); resEl.className = 'admin-user-result is-ok'; }
      setNote('Данные пользователя ' + res.user.username + ' сохранены.');
      renderStats();
      if (state.static && state.user && state.user.username.toLowerCase() === uname.toLowerCase()) {
        window.FSBAuth.refresh();
      }
    }).catch(function (err) {
      btn.disabled = false;
      if (resEl) { resEl.textContent = err.message; resEl.className = 'admin-user-result is-error'; }
      setNote('Ошибка: ' + err.message, true);
    });
  }

  function renderAll() {
    if (!state.allowed) return;
    renderStats();
    renderFilterOptions();
    renderTable();
    $$('.admin-tab').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-admin-tab') === state.tab);
    });
  }

  /* ------------------------- действия ------------------------- */
  function recomputeStats() {
    var rs = state.data.results, as = state.data.applications, ls = state.data.leaders || [];
    state.data.stats = {
      results: rs.length,
      passed: rs.filter(function (r) { return r.passed; }).length,
      failed: rs.filter(function (r) { return !r.passed && !r.cancelled; }).length,
      cancelled: rs.filter(function (r) { return r.cancelled; }).length,
      admitted: rs.filter(function (r) { return r.decision === 'admitted'; }).length,
      applications: as.length,
      newApplications: as.filter(function (a) { return (a.status || 'new') === 'new'; }).length,
      leaders: ls.length,
      newLeaders: ls.filter(function (a) { return (a.status || 'new') === 'new'; }).length
    };
  }

  function openLightbox(src) {
    if (!els.lightbox || !els.lightboxImg || !src) return;
    els.lightboxImg.src = src;
    els.lightbox.hidden = false;
  }
  function closeLightbox() {
    if (!els.lightbox) return;
    els.lightbox.hidden = true;
    if (els.lightboxImg) els.lightboxImg.removeAttribute('src');
  }

  function onTableClick(e) {
    var shotImg = e.target.closest('.admin-leader__shot img');
    if (shotImg) {
      openLightbox(shotImg.src);
      return;
    }
    var saveBtn = e.target.closest('[data-user-save]');
    if (saveBtn) {
      saveUser(saveBtn.getAttribute('data-user-save'), saveBtn);
      return;
    }
    var resBtn = e.target.closest('[data-result-id]');
    if (resBtn) {
      var rid = resBtn.getAttribute('data-result-id');
      var decision = resBtn.getAttribute('data-decision');
      var applyDecision = function () {
        state.data.results.forEach(function (r) {
          if (r.id === rid) { r.decision = decision; r.decisionDate = decision ? new Date().toISOString() : ''; }
        });
        recomputeStats();
        renderAll();
        setNote('Решение по ' + rid + ' сохранено: ' + (decision === 'admitted' ? 'допущен к практике' : decision === 'rejected' ? 'отказ' : 'сброшено') + '.');
      };
      if (state.static) {
        var decMap = lsRead('fbs_admin_result_decisions', {});
        if (decision) decMap[rid] = decision; else delete decMap[rid];
        lsWrite('fbs_admin_result_decisions', decMap);
        applyDecision();
        if (window.FSBCloud) {
          window.FSBCloud.read('exams').then(function (doc) {
            var items = (doc && Array.isArray(doc.items)) ? doc.items : [];
            var found = false;
            for (var i = 0; i < items.length; i++) if (items[i] && items[i].id === rid) { items[i].decision = decision; found = true; }
            if (found) window.FSBCloud.write('exams', { items: items, updated: new Date().toISOString() });
          });
        }
        return;
      }
      resBtn.disabled = true;
      api('/api/admin/result-decision', { method: 'POST', body: { id: rid, decision: decision } }).then(applyDecision).catch(function (err) {
        resBtn.disabled = false;
        setNote('Ошибка: ' + err.message, true);
      });
      return;
    }
    var appBtn = e.target.closest('[data-app-id]');
    if (appBtn) {
      var aid = appBtn.getAttribute('data-app-id');
      var status = appBtn.getAttribute('data-app-status');
      var applyStatus = function () {
        state.data.applications.forEach(function (x) {
          if (x.id === aid) { x.status = status; x.statusDate = new Date().toISOString(); }
        });
        recomputeStats();
        renderAll();
        setNote('Статус рапорта ' + aid + ' обновлён: ' + (status === 'accepted' ? 'принят' : status === 'rejected' ? 'отклонён' : 'новый') + '.');
      };
      if (state.static) {
        var stMap = lsRead('fbs_admin_app_status', {});
        if (status && status !== 'new') stMap[aid] = status; else delete stMap[aid];
        lsWrite('fbs_admin_app_status', stMap);
        applyStatus();
        if (window.FSBCloud) {
          window.FSBCloud.read('apps').then(function (doc) {
            var items = (doc && Array.isArray(doc.items)) ? doc.items : [];
            var found = false;
            for (var i = 0; i < items.length; i++) if (items[i] && items[i].id === aid) { items[i].status = status; found = true; }
            if (found) window.FSBCloud.write('apps', { items: items, updated: new Date().toISOString() });
          });
        }
        return;
      }
      appBtn.disabled = true;
      api('/api/admin/application-status', { method: 'POST', body: { id: aid, status: status } }).then(applyStatus).catch(function (err) {
        appBtn.disabled = false;
        setNote('Ошибка: ' + err.message, true);
      });
      return;
    }
    var leaderBtn = e.target.closest('[data-leader-id]');
    if (leaderBtn) {
      var lid = leaderBtn.getAttribute('data-leader-id');
      var leaderSt = leaderBtn.getAttribute('data-leader-status');
      var applyLeaderStatus = function () {
        state.data.leaders.forEach(function (x) {
          if (x.id === lid) { x.status = leaderSt; x.statusDate = new Date().toISOString(); }
        });
        recomputeStats();
        renderAll();
        setNote('Статус заявления ' + lid + ' обновлён: ' + (leaderSt === 'accepted' ? 'одобрено' : leaderSt === 'rejected' ? 'отклонено' : 'новое') + '.');
      };
      if (state.static) {
        var lMap = lsRead('fbs_admin_leader_status', {});
        if (leaderSt && leaderSt !== 'new') lMap[lid] = leaderSt; else delete lMap[lid];
        lsWrite('fbs_admin_leader_status', lMap);
        applyLeaderStatus();
        if (window.FSBCloud) {
          window.FSBCloud.read('leaders').then(function (doc) {
            var items = (doc && Array.isArray(doc.items)) ? doc.items : [];
            var found = false;
            for (var i = 0; i < items.length; i++) {
              if (items[i] && items[i].id === lid) { items[i].status = leaderSt; items[i].statusDate = new Date().toISOString(); found = true; }
            }
            if (found) window.FSBCloud.write('leaders', { items: items, updated: new Date().toISOString() });
          });
        }
        return;
      }
      leaderBtn.disabled = true;
      api('/api/admin/leader-status', { method: 'POST', body: { id: lid, status: leaderSt } }).then(applyLeaderStatus).catch(function (err) {
        leaderBtn.disabled = false;
        setNote('Ошибка: ' + err.message, true);
      });
    }
  }

  /* ------------------------- CSV ------------------------- */
  function csvCell(v) {
    return '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    var rows = [];
    var filename;
    if (state.tab === 'results') {
      filename = 'exam-results.csv';
      rows.push(['Номер', 'Дата', 'Ник', 'ВК ID', 'Балл', 'Всего', 'Статус', 'Нарушения', 'Время (сек)', 'Решение офицера', 'Ошибок']);
      filteredResults().forEach(function (r) {
        rows.push([r.id, formatDate(r.date), r.nick, r.vk, r.score, r.total,
          r.cancelled ? 'Аннулирован' : r.passed ? 'Зачёт' : 'Незачёт', r.violations || 0, r.elapsedSec || 0,
          r.decision === 'admitted' ? 'Допущен' : r.decision === 'rejected' ? 'Отказ' : '', (r.mistakes || []).length]);
      });
    } else if (state.tab === 'applications') {
      filename = 'applications.csv';
      rows.push(['Номер', 'Дата', 'Игровой ник', 'ВКонтакте (VK)', 'Возраст', 'Подразделение', 'Опыт', 'Онлайн', 'Мотивация', 'Статус']);
      filteredApplications().forEach(function (a) {
        var st = a.status === 'accepted' ? 'Принят' : a.status === 'rejected' ? 'Отклонён' : 'Новый';
        rows.push([a.id, formatDate(a.date), a.nickname || '', a.contact || a.icVk || '', a.age || a.icAge || '', a.divisionName || a.division || '', a.experience || '', a.hours || '', a.motivation || '', st]);
      });
    } else if (state.tab === 'leaders') {
      filename = 'mvd-leaders.csv';
      rows.push(['Номер', 'Дата', 'Имя', 'Игровой nickname', 'О себе', 'Улучшения для фракции', 'Ознакомлен с правилами', 'Опыт на лидерском посту', 'Детали опыта', 'Дневной онлайн', 'VK', 'Скриншот /stats', 'Трудовая книжка', 'Статус']);
      filteredLeaders().forEach(function (a) {
        var st = a.status === 'accepted' ? 'Одобрено' : a.status === 'rejected' ? 'Отклонено' : 'Новое';
        rows.push([a.id, formatDate(a.date), a.name || '', a.nickname || '', a.about || '', a.improvements || '',
          a.rulesAck || '', a.leaderExperience || '', a.leaderExperienceText || '', a.online || '', a.vk || '',
          a.statsKey ? blobUrl(a.statsKey) : '', a.bookKey ? blobUrl(a.bookKey) : '', st]);
      });
    } else {
      filename = 'users-roles.csv';
      rows.push(['Имя пользователя', 'E-mail', 'Пароль', 'Дата регистрации', 'Должность', 'Теги разрешений']);
      filteredUsers().forEach(function (u) {
        rows.push([u.username, u.email, u.password || '', formatDate(u.created), u.roleName || 'Гражданин', (u.tags || []).join(', ')]);
      });
    }
    var csv = '\ufeff' + rows.map(function (row) { return row.map(csvCell).join(';'); }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    setNote('Экспортировано строк: ' + (rows.length - 1) + ' → ' + filename);
  }

  /* ------------------------- события ------------------------- */
  els.refresh.addEventListener('click', function () {
    loadOverview(false);
    if (state.tab === 'users') loadUsers(false);
  });
  els.exportBtn.addEventListener('click', exportCsv);
  els.tableWrap.addEventListener('click', onTableClick);
  els.tableWrap.addEventListener('change', onTableChange);
  els.search.addEventListener('input', function () {
    state.search = els.search.value || '';
    renderTable();
  });
  els.filter.addEventListener('change', function () {
    state.filter = els.filter.value;
    renderTable();
  });
  $$('.admin-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.tab = btn.getAttribute('data-admin-tab');
      state.filter = 'all';
      state.search = '';
      els.search.value = '';
      if (state.tab === 'users' && state.static) loadUsers(true);
      renderAll();
    });
  });

  if (els.gate) {
    els.gate.addEventListener('click', function (e) {
      if (e.target.closest('[data-gate-retry]')) location.reload();
    });
  }

  if (els.lightbox) {
    els.lightbox.addEventListener('click', function (e) {
      if (e.target === els.lightbox || (els.lightboxClose && e.target.closest('#adminLightboxClose'))) closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !els.lightbox.hidden) closeLightbox();
    });
  }

  /* авторизация и права: панель открывается после входа */
  applyAccess();
  document.addEventListener('fsb:auth', function () {
    state.tab = 'results';
    state.filter = 'all';
    state.search = '';
    els.search.value = '';
    applyAccess();
  });
  setInterval(function () {
    if (document.visibilityState === 'visible' && state.allowed && state.tab !== 'users') loadOverview(true);
  }, 30000);
})();
