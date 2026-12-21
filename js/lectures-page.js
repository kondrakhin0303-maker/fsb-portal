/* ==========================================================================
   Страница «Лекции»: 5 занятий базовой программы Академии ФСБ
   Данные: js/lectures-data.js (window.FSB_LECTURES)
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.FSB_LECTURES || { lectures: [] };
  var LECTURES = DATA.lectures || [];
  var STORE_KEY = 'fbs_lectures_done';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };

  var els = {
    search: $('#lecturesSearch'),
    list: $('#lecturesList'),
    viewer: $('#lecturesViewer'),
    progressBar: $('#lecturesProgressBar'),
    progressText: $('#lecturesProgressText')
  };
  if (!els.viewer || !LECTURES.length) return;

  var state = { q: '', active: LECTURES[0].id, done: loadDone() };

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function loadDone() {
    try {
      var list = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function saveDone() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.done)); } catch (e) {}
  }

  function isDone(id) { return state.done.indexOf(id) !== -1; }

  function lectureById(id) {
    for (var i = 0; i < LECTURES.length; i++) if (LECTURES[i].id === id) return LECTURES[i];
    return null;
  }

  /* ------------------------- список лекций ------------------------- */
  function filteredLectures() {
    var q = state.q.trim().toLowerCase();
    return LECTURES.filter(function (t) {
      if (!q) return true;
      var hay = [t.title, t.tag, t.purpose, (t.plan || []).join(' '), (t.articles || []).join(' '),
        (t.summary || []).join(' '),
        (t.blocks || []).map(function (b) { return b.h + ' ' + b.p.join(' '); }).join(' '),
        (t.questions || []).map(function (x) { return x.q + ' ' + x.a; }).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function renderList() {
    var list = filteredLectures();
    if (!list.length) {
      els.list.innerHTML = '<p class="theory-empty">Ничего не найдено — измените запрос.</p>';
      return;
    }
    els.list.innerHTML = list.map(function (t) {
      var active = t.id === state.active;
      return '<button class="theory-item' + (active ? ' is-active' : '') + (isDone(t.id) ? ' is-done' : '') + '" type="button" data-lecture-id="' + escapeHtml(t.id) + '">' +
        '<span class="theory-item__num">' + escapeHtml(t.num) + '</span>' +
        '<span class="theory-item__body">' +
          '<strong>' + escapeHtml(t.title) + '</strong>' +
          '<span>' + escapeHtml(t.tag) + '</span>' +
        '</span>' +
        (isDone(t.id) ? '<span class="theory-item__done" title="Изучено">✓</span>' : '') +
      '</button>';
    }).join('');
  }

  /* ------------------------- просмотр лекции ------------------------- */
  function renderViewer() {
    var t = lectureById(state.active);
    if (!t) return;
    var idx = LECTURES.indexOf(t);
    var prev = LECTURES[idx - 1];
    var next = LECTURES[idx + 1];
    var done = isDone(t.id);

    var plan = (t.plan || []).map(function (p) { return '<li>' + escapeHtml(p) + '</li>'; }).join('');
    var blocks = (t.blocks || []).map(function (b) {
      return '<div class="theory-block">' +
        '<h3>' + escapeHtml(b.h) + '</h3>' +
        b.p.map(function (p) { return '<p>' + escapeHtml(p) + '</p>'; }).join('') +
      '</div>';
    }).join('');
    var articles = (t.articles || []).map(function (a) { return '<li>' + escapeHtml(a) + '</li>'; }).join('');
    var summary = (t.summary || []).map(function (a) { return '<li>' + escapeHtml(a) + '</li>'; }).join('');
    var questions = (t.questions || []).map(function (x) {
      return '<details><summary>' + escapeHtml(x.q) + '</summary><p>' + escapeHtml(x.a) + '</p></details>';
    }).join('');

    els.viewer.innerHTML =
      '<article class="theory-topic" data-lecture="' + escapeHtml(t.id) + '">' +
        '<div class="theory-topic__head">' +
          '<div>' +
            '<p class="theory-topic__eyebrow">Лекция ' + escapeHtml(t.num) + ' · Академия ФСБ</p>' +
            '<h2>' + escapeHtml(t.title) + '</h2>' +
          '</div>' +
          '<div class="theory-topic__meta">' +
            '<span>' + escapeHtml(t.tag) + '</span>' +
            '<span>' + escapeHtml(t.duration) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="lecture-purpose">' +
          '<span class="lecture-purpose__label">Цель занятия</span>' +
          '<p>' + escapeHtml(t.purpose) + '</p>' +
        '</div>' +
        '<div class="lecture-plan">' +
          '<h4>План занятия</h4>' +
          '<ol>' + plan + '</ol>' +
        '</div>' +
        blocks +
        '<div class="theory-cols">' +
          '<div class="theory-box">' +
            '<h4>Правовая основа</h4>' +
            '<ul class="theory-articles">' + articles + '</ul>' +
          '</div>' +
          '<div class="theory-box theory-box--remember">' +
            '<h4>Запомнить</h4>' +
            '<ul class="theory-remember">' + summary + '</ul>' +
          '</div>' +
        '</div>' +
        '<div class="theory-ticket">' +
          '<h4>Вопросы для самопроверки</h4>' +
          questions +
        '</div>' +
        '<div class="theory-topic__actions">' +
          '<button class="btn btn--gold btn--sm' + (done ? ' is-done' : '') + '" type="button" data-lecture-done="' + escapeHtml(t.id) + '">' +
            (done ? '✓ Изучено (снять отметку)' : 'Отметить как изучено') +
          '</button>' +
          '<a class="btn btn--ghost btn--sm" href="trainer.html">Проверить себя в тренажёре →</a>' +
        '</div>' +
        '<div class="theory-nav">' +
          (prev ? '<button class="theory-nav__btn" type="button" data-lecture-nav="' + escapeHtml(prev.id) + '">← ' + escapeHtml(prev.num) + '. ' + escapeHtml(prev.title) + '</button>' : '<span></span>') +
          (next ? '<button class="theory-nav__btn theory-nav__btn--next" type="button" data-lecture-nav="' + escapeHtml(next.id) + '">' + escapeHtml(next.num) + '. ' + escapeHtml(next.title) + ' →</button>' : '<span></span>') +
        '</div>' +
      '</article>';
  }

  function renderProgress() {
    var total = LECTURES.length;
    var doneCount = LECTURES.filter(function (t) { return isDone(t.id); }).length;
    var pct = total ? Math.round(doneCount / total * 100) : 0;
    if (els.progressBar) els.progressBar.style.width = pct + '%';
    if (els.progressText) els.progressText.textContent = 'Изучено ' + doneCount + ' из ' + total + ' лекций (' + pct + '%)';
  }

  function renderAll() {
    renderList();
    renderViewer();
    renderProgress();
  }

  function openLecture(id, scroll) {
    if (!lectureById(id)) return;
    state.active = id;
    if (window.history && history.replaceState) {
      try { history.replaceState(null, '', '#' + id); } catch (e) {}
    }
    renderList();
    renderViewer();
    if (scroll) {
      var top = els.viewer.getBoundingClientRect().top + window.pageYOffset - 80;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }
  }

  /* ------------------------- события ------------------------- */
  if (els.search) {
    els.search.addEventListener('input', function () {
      state.q = els.search.value || '';
      renderList();
    });
  }

  els.list.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-lecture-id]');
    if (!btn) return;
    openLecture(btn.getAttribute('data-lecture-id'), true);
  });

  els.viewer.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-lecture-nav]');
    if (nav) { openLecture(nav.getAttribute('data-lecture-nav'), true); return; }
    var doneBtn = e.target.closest('[data-lecture-done]');
    if (doneBtn) {
      var id = doneBtn.getAttribute('data-lecture-done');
      if (isDone(id)) state.done = state.done.filter(function (x) { return x !== id; });
      else state.done.push(id);
      saveDone();
      renderList();
      renderViewer();
      renderProgress();
    }
  });

  var hash = (location.hash || '').replace('#', '');
  if (hash && lectureById(hash)) state.active = hash;
  renderAll();
})();
