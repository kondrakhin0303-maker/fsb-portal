/* ==========================================================================
   Панель офицера: результаты экзамена и рапорта кандидатов (без пароля)
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var state = {
    tab: 'results',
    search: '',
    filter: 'all',
    data: { results: [], applications: [], stats: {} }
  };

  var els = {
    dash: $('#adminDash'),
    stats: $('#adminStats'),
    search: $('#adminSearch'),
    filter: $('#adminFilter'),
    tableWrap: $('#adminTableWrap'),
    note: $('#adminNote'),
    refresh: $('#adminRefresh'),
    exportBtn: $('#adminExport')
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

  function setNote(text, isError) {
    if (!els.note) return;
    els.note.textContent = text;
    els.note.style.color = isError ? '#ff9d9d' : '';
  }

  /* ------------------------- загрузка ------------------------- */
  function loadOverview(silent) {
    if (location.protocol === 'file:' || /\.github\.io$/i.test(location.hostname)) {
      els.stats.innerHTML = '';
      els.tableWrap.innerHTML = '<div class="admin-empty">Панель офицера работает только в локальной версии сайта: запустите <code>start.bat</code> и откройте <code>http://127.0.0.1:8090/admin.html</code>.</div>';
      setNote('Публичная версия GitHub Pages не имеет доступа к серверным данным.');
      return;
    }
    api('/api/admin/overview').then(function (res) {
      state.data = {
        results: Array.isArray(res.results) ? res.results : [],
        applications: Array.isArray(res.applications) ? res.applications : [],
        stats: res.stats || {}
      };
      renderAll();
      if (!silent) setNote('Данные загружены с сервера.');
    }).catch(function (err) {
      if (!silent) setNote('Ошибка загрузки: ' + err.message + '. Запустите start.bat (python server.py) и обновите страницу.', true);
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
      { label: 'Рапортов (новых)', value: (s.applications || 0) + ' (' + (s.newApplications || 0) + ')', cls: '' }
    ];
    els.stats.innerHTML = items.map(function (it) {
      return '<div class="admin-stat ' + it.cls + '"><span>' + escapeHtml(it.label) + '</span><strong>' + escapeHtml(it.value) + '</strong></div>';
    }).join('');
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
    } else {
      options = [
        ['all', 'Все рапорта'],
        ['new', 'Новые'],
        ['accepted', 'Принятые'],
        ['rejected', 'Отклонённые']
      ];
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
      return [a.id, a.icName, a.nickname, a.icVk, a.contact, a.icPassport, a.icLicenses, a.icMilitary, a.experience, a.motivation, a.violations, a.workbook, a.divisionName, a.date].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  /* ------------------------- таблицы ------------------------- */
  function renderTable() {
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
    } else {
      var apps = filteredApplications();
      if (!apps.length) {
        els.tableWrap.innerHTML = '<div class="admin-empty">Рапортов пока нет' + (state.search || state.filter !== 'all' ? ' по выбранному фильтру' : '') + '.</div>';
        return;
      }
      els.tableWrap.innerHTML = '<table class="admin-table"><thead><tr>' +
        '<th>Дата</th><th>Номер</th><th>Кандидат</th><th>Возраст / уровень</th><th>IC: документы</th><th>OOC: причина и ответы</th><th>Статус</th>' +
        '</tr></thead><tbody>' + apps.map(function (a) {
          var st = appStatus(a);
          var s = a.status || 'new';
          var icName = a.icName || a.nickname || '—';
          var vk = a.icVk || a.contact || '—';
          var age = a.icAge || a.age || '—';
          return '<tr>' +
            '<td class="muted">' + escapeHtml(formatDate(a.date)) + '</td>' +
            '<td class="mono">' + escapeHtml(a.id) + '</td>' +
            '<td><strong>' + escapeHtml(icName) + '</strong><div class="muted">Nick: ' + escapeHtml(a.nickname || '—') + '</div><div class="muted">VK: ' + escapeHtml(vk) + '</div></td>' +
            '<td>' + escapeHtml(age) + '<div class="muted">ур. ' + escapeHtml(a.level || '—') + '</div></td>' +
            '<td class="muted">Паспорт: ' + escapeHtml(a.icPassport || '—') + '<br>Лицензии: ' + escapeHtml(a.icLicenses || '—') + '<br>Воен. билет: ' + escapeHtml(a.icMilitary || '—') + '</td>' +
            '<td class="motivation"><b>7.</b> ' + escapeHtml(a.motivation || '') +
              (a.experience ? '<br><span class="muted"><b>6.</b> ' + escapeHtml(a.experience) + '</span>' : '') +
              '<br><span class="muted"><b>8.</b> ' + escapeHtml(a.charter || '—') + ' · <b>9.</b> ' + escapeHtml(a.course || '—') +
              '<br><b>10.</b> ' + escapeHtml(a.violations || '—') + ' · <b>11.</b> ' + escapeHtml(a.workbook || '—') + '</span></td>' +
            '<td><span class="admin-badge ' + st.cls + '">' + st.text + '</span>' +
              '<div class="admin-actions" style="margin-top:8px">' +
                '<button class="admin-btn admin-btn--pass' + (s === 'accepted' ? ' is-current' : '') + '" type="button" data-app-id="' + escapeHtml(a.id) + '" data-app-status="accepted">Принять</button>' +
                '<button class="admin-btn admin-btn--fail' + (s === 'rejected' ? ' is-current' : '') + '" type="button" data-app-id="' + escapeHtml(a.id) + '" data-app-status="rejected">Отклонить</button>' +
                (s !== 'new' ? '<button class="admin-btn" type="button" data-app-id="' + escapeHtml(a.id) + '" data-app-status="new">Сбросить</button>' : '') +
              '</div>' +
            '</td>' +
          '</tr>';
        }).join('') + '</tbody></table>';
    }
  }

  function renderAll() {
    renderStats();
    renderFilterOptions();
    renderTable();
    $$('.admin-tab').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-admin-tab') === state.tab);
    });
  }

  /* ------------------------- действия ------------------------- */
  function recomputeStats() {
    var rs = state.data.results, as = state.data.applications;
    state.data.stats = {
      results: rs.length,
      passed: rs.filter(function (r) { return r.passed; }).length,
      failed: rs.filter(function (r) { return !r.passed && !r.cancelled; }).length,
      cancelled: rs.filter(function (r) { return r.cancelled; }).length,
      admitted: rs.filter(function (r) { return r.decision === 'admitted'; }).length,
      applications: as.length,
      newApplications: as.filter(function (a) { return (a.status || 'new') === 'new'; }).length
    };
  }

  function onTableClick(e) {
    var resBtn = e.target.closest('[data-result-id]');
    if (resBtn) {
      var rid = resBtn.getAttribute('data-result-id');
      var decision = resBtn.getAttribute('data-decision');
      resBtn.disabled = true;
      api('/api/admin/result-decision', { method: 'POST', body: { id: rid, decision: decision } }).then(function () {
        state.data.results.forEach(function (r) {
          if (r.id === rid) { r.decision = decision; r.decisionDate = decision ? new Date().toISOString() : ''; }
        });
        recomputeStats();
        renderAll();
        setNote('Решение по ' + rid + ' сохранено: ' + (decision === 'admitted' ? 'допущен к практике' : decision === 'rejected' ? 'отказ' : 'сброшено') + '.');
      }).catch(function (err) {
        resBtn.disabled = false;
        setNote('Ошибка: ' + err.message, true);
      });
      return;
    }
    var appBtn = e.target.closest('[data-app-id]');
    if (appBtn) {
      var aid = appBtn.getAttribute('data-app-id');
      var status = appBtn.getAttribute('data-app-status');
      appBtn.disabled = true;
      api('/api/admin/application-status', { method: 'POST', body: { id: aid, status: status } }).then(function () {
        state.data.applications.forEach(function (a) {
          if (a.id === aid) { a.status = status; a.statusDate = new Date().toISOString(); }
        });
        recomputeStats();
        renderAll();
        setNote('Статус рапорта ' + aid + ' обновлён: ' + (status === 'accepted' ? 'принят' : status === 'rejected' ? 'отклонён' : 'новый') + '.');
      }).catch(function (err) {
        appBtn.disabled = false;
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
    } else {
      filename = 'applications.csv';
      rows.push(['Номер', 'Дата', 'Имя Фамилия', 'Nick_Name', 'Возраст', 'Уровень', 'VK', 'Паспорт', 'Лицензии', 'Военный билет', 'Опыт в госструктурах', 'Причина поступления', 'Устав и приказы', 'Полный курс', 'Нарушения правил', 'Трудовая книжка', 'Статус']);
      filteredApplications().forEach(function (a) {
        var st = a.status === 'accepted' ? 'Принят' : a.status === 'rejected' ? 'Отклонён' : 'Новый';
        rows.push([a.id, formatDate(a.date), a.icName || '', a.nickname || '', a.icAge || a.age || '', a.level || '', a.icVk || a.contact || '', a.icPassport || '', a.icLicenses || '', a.icMilitary || '', a.experience || '', a.motivation || '', a.charter || '', a.course || '', a.violations || '', a.workbook || '', st]);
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
  els.refresh.addEventListener('click', function () { loadOverview(false); });
  els.exportBtn.addEventListener('click', exportCsv);
  els.tableWrap.addEventListener('click', onTableClick);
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
      renderAll();
    });
  });

  loadOverview(false);
  setInterval(function () {
    if (document.visibilityState === 'visible') loadOverview(true);
  }, 30000);
})();
