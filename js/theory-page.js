/* ==========================================================================
   Страница «Теория»: конспекты лекций Академии ФСБ
   Данные: js/theory-data.js (window.FSB_THEORY)
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.FSB_THEORY || { modules: [], topics: [] };
  var TOPICS = DATA.topics || [];
  var MODULES = DATA.modules || [];
  var STORE_KEY = 'fbs_theory_done';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var els = {
    chips: $('#theoryChips'),
    search: $('#theorySearch'),
    list: $('#theoryList'),
    viewer: $('#theoryViewer'),
    progressBar: $('#theoryProgressBar'),
    progressText: $('#theoryProgressText')
  };
  if (!els.viewer || !TOPICS.length) return;

  var state = { module: 'all', q: '', active: TOPICS[0].id, done: loadDone() };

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

  function topicById(id) {
    for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === id) return TOPICS[i];
    return null;
  }

  function moduleById(id) {
    for (var i = 0; i < MODULES.length; i++) if (MODULES[i].id === id) return MODULES[i];
    return { id: id, name: 'Теория', color: '#d6b36a' };
  }

  /* ------------------------- чипсы модулей ------------------------- */
  function renderChips() {
    var html = '<button class="chip' + (state.module === 'all' ? ' is-active' : '') + '" type="button" data-theory-module="all">Все темы <span class="theory-chip__count">' + TOPICS.length + '</span></button>';
    MODULES.forEach(function (m) {
      var count = TOPICS.filter(function (t) { return t.module === m.id; }).length;
      html += '<button class="chip' + (state.module === m.id ? ' is-active' : '') + '" type="button" data-theory-module="' + escapeHtml(m.id) + '">' +
        '<span class="theory-chip__dot" style="background:' + escapeHtml(m.color || '#d6b36a') + '"></span>' +
        escapeHtml(m.name) + ' <span class="theory-chip__count">' + count + '</span></button>';
    });
    els.chips.innerHTML = html;
  }

  /* ------------------------- список тем ------------------------- */
  function filteredTopics() {
    var q = state.q.trim().toLowerCase();
    return TOPICS.filter(function (t) {
      if (state.module !== 'all' && t.module !== state.module) return false;
      if (q) {
        var hay = [t.title, t.tag, t.lead, t.remember.join(' '), t.articles.join(' '),
          t.blocks.map(function (b) { return b.h + ' ' + b.p.join(' '); }).join(' '),
          t.questions.map(function (x) { return x.q + ' ' + x.a; }).join(' ')].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderList() {
    var list = filteredTopics();
    if (!list.length) {
      els.list.innerHTML = '<p class="theory-empty">Ничего не найдено — измените запрос или выберите другой модуль.</p>';
      return;
    }
    els.list.innerHTML = list.map(function (t) {
      var m = moduleById(t.module);
      var active = t.id === state.active;
      return '<button class="theory-item' + (active ? ' is-active' : '') + (isDone(t.id) ? ' is-done' : '') + '" type="button" data-theory-id="' + escapeHtml(t.id) + '">' +
        '<span class="theory-item__num" style="border-color:' + escapeHtml(m.color) + '55;color:' + escapeHtml(m.color) + '">' + escapeHtml(t.num) + '</span>' +
        '<span class="theory-item__body">' +
          '<strong>' + escapeHtml(t.title) + '</strong>' +
          '<span>' + escapeHtml(t.tag) + '</span>' +
        '</span>' +
        (isDone(t.id) ? '<span class="theory-item__done" title="Изучено">✓</span>' : '') +
      '</button>';
    }).join('');
  }

  /* ------------------------- просмотр темы ------------------------- */
  function renderViewer() {
    var t = topicById(state.active);
    if (!t) return;
    var idx = TOPICS.indexOf(t);
    var m = moduleById(t.module);
    var prev = TOPICS[idx - 1];
    var next = TOPICS[idx + 1];
    var done = isDone(t.id);

    var blocks = t.blocks.map(function (b) {
      return '<div class="theory-block">' +
        '<h3>' + escapeHtml(b.h) + '</h3>' +
        b.p.map(function (p) { return '<p>' + escapeHtml(p) + '</p>'; }).join('') +
      '</div>';
    }).join('');

    var articles = t.articles.map(function (a) { return '<li>' + escapeHtml(a) + '</li>'; }).join('');
    var remember = t.remember.map(function (a) { return '<li>' + escapeHtml(a) + '</li>'; }).join('');
    var questions = t.questions.map(function (x) {
      return '<details><summary>' + escapeHtml(x.q) + '</summary><p>' + escapeHtml(x.a) + '</p></details>';
    }).join('');

    els.viewer.innerHTML =
      '<article class="theory-topic" data-topic="' + escapeHtml(t.id) + '">' +
        '<div class="theory-topic__head">' +
          '<div>' +
            '<p class="theory-topic__eyebrow" style="color:' + escapeHtml(m.color) + '">Тема ' + escapeHtml(t.num) + ' · ' + escapeHtml(m.name) + '</p>' +
            '<h2>' + escapeHtml(t.title) + '</h2>' +
          '</div>' +
          '<div class="theory-topic__meta">' +
            '<span>' + escapeHtml(t.tag) + '</span>' +
            '<span>~' + escapeHtml(t.readMin) + ' мин</span>' +
          '</div>' +
        '</div>' +
        '<p class="theory-topic__lead">' + escapeHtml(t.lead) + '</p>' +
        blocks +
        '<div class="theory-cols">' +
          '<div class="theory-box">' +
            '<h4>Правовая основа</h4>' +
            '<ul class="theory-articles">' + articles + '</ul>' +
          '</div>' +
          '<div class="theory-box theory-box--remember">' +
            '<h4>Запомнить</h4>' +
            '<ul class="theory-remember">' + remember + '</ul>' +
          '</div>' +
        '</div>' +
        '<div class="theory-ticket">' +
          '<h4>Вопросы для самопроверки</h4>' +
          questions +
        '</div>' +
        '<div class="theory-topic__actions">' +
          '<button class="btn btn--gold btn--sm' + (done ? ' is-done' : '') + '" type="button" data-theory-done="' + escapeHtml(t.id) + '">' +
            (done ? '✓ Изучено (снять отметку)' : 'Отметить как изучено') +
          '</button>' +
          '<a class="btn btn--ghost btn--sm" href="trainer.html">Проверить себя в тренажёре →</a>' +
        '</div>' +
        '<div class="theory-nav">' +
          (prev ? '<button class="theory-nav__btn" type="button" data-theory-nav="' + escapeHtml(prev.id) + '">← ' + escapeHtml(prev.num) + '. ' + escapeHtml(prev.title) + '</button>' : '<span></span>') +
          (next ? '<button class="theory-nav__btn theory-nav__btn--next" type="button" data-theory-nav="' + escapeHtml(next.id) + '">' + escapeHtml(next.num) + '. ' + escapeHtml(next.title) + ' →</button>' : '<span></span>') +
        '</div>' +
      '</article>';
  }

  function renderProgress() {
    var total = TOPICS.length;
    var doneCount = TOPICS.filter(function (t) { return isDone(t.id); }).length;
    var pct = total ? Math.round(doneCount / total * 100) : 0;
    if (els.progressBar) els.progressBar.style.width = pct + '%';
    if (els.progressText) els.progressText.textContent = 'Изучено ' + doneCount + ' из ' + total + ' тем (' + pct + '%)';
  }

  function renderAll() {
    renderChips();
    renderList();
    renderViewer();
    renderProgress();
  }

  function openTopic(id, scroll) {
    if (!topicById(id)) return;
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
  els.chips.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-theory-module]');
    if (!btn) return;
    state.module = btn.getAttribute('data-theory-module');
    renderChips();
    renderList();
  });

  if (els.search) {
    els.search.addEventListener('input', function () {
      state.q = els.search.value || '';
      renderList();
    });
  }

  els.list.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-theory-id]');
    if (!btn) return;
    openTopic(btn.getAttribute('data-theory-id'), true);
  });

  els.viewer.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-theory-nav]');
    if (nav) { openTopic(nav.getAttribute('data-theory-nav'), true); return; }
    var doneBtn = e.target.closest('[data-theory-done]');
    if (doneBtn) {
      var id = doneBtn.getAttribute('data-theory-done');
      if (isDone(id)) state.done = state.done.filter(function (x) { return x !== id; });
      else state.done.push(id);
      saveDone();
      renderList();
      renderViewer();
      renderProgress();
    }
  });

  /* старт: тема из хеша или первая */
  var hash = (location.hash || '').replace('#', '');
  if (hash && topicById(hash)) state.active = hash;
  renderAll();
})();
