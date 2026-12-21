/* ==========================================================================
   ТУ ФСБ России по Нижегородской области · Live Russia — страница экзамена
   Вопросы и проверка — на сервере (server.py). Правильные ответы в браузер
   не передаются до завершения экзамена.
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var MAX_VIOLATIONS = 3;

  var els = {
    start: $('#quizStart'),
    play: $('#quizPlay'),
    result: $('#quizResult'),
    vk: $('#examVk'),
    nick: $('#examNick'),
    begin: $('#quizBegin'),
    serverStatus: $('#serverStatus'),
    serverError: $('#quizServerError'),
    counter: $('#quizCounter'),
    timer: $('#quizTimer'),
    bar: $('#quizBarFill'),
    topic: $('#quizTopic'),
    question: $('#quizQuestion'),
    options: $('#quizOptions'),
    error: $('#quizError'),
    next: $('#quizNext'),
    warning: $('#examWarning'),
    warningText: $('#examWarningText'),
    warningCount: $('#examWarningCount'),
    warningOk: $('#examWarningOk')
  };

  var beginHtml = els.begin ? els.begin.innerHTML : 'Начать экзамен';
  var guardsAttached = false;

  var state = {
    serverOk: false,
    session: null,
    questions: [],
    answers: [],
    index: 0,
    vk: '',
    nick: '',
    timeLimit: 1200,
    deadline: 0,
    timerId: null,
    active: false,
    finished: false,
    submitting: false,
    violations: 0,
    lastViolationAt: 0,
    warningOpen: false,
    result: null,
    staticMode: false,
    staticBank: null,
    localQuestions: [],
    startedAt: 0
  };

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function formatDate(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } catch (err) {
      return iso;
    }
  }

  function formatSeconds(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    return Math.floor(sec / 60) + ':' + pad2(sec % 60);
  }

  function api(path, body) {
    return fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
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

  /* ------------------------- проверка полей ------------------------- */
  function setFieldError(input, message) {
    var wrap = input.closest('.field');
    var err = $('[data-error-for="' + input.id + '"]');
    if (wrap) wrap.classList.toggle('invalid', !!message);
    if (err) err.textContent = message || '';
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function validateStart() {
    var ok = true;
    var vk = els.vk.value.trim();
    var nick = els.nick.value.trim();

    var vkErr = '';
    if (!vk) vkErr = 'Укажите ВК ID или ссылку на страницу ВКонтакте.';
    else if (vk.length < 2) vkErr = 'Слишком короткий ВК ID.';
    setFieldError(els.vk, vkErr);
    if (vkErr) ok = false;

    var nickErr = '';
    if (!nick) nickErr = 'Укажите игровой ник (позывной).';
    else if (nick.length < 3) nickErr = 'Ник слишком короткий — минимум 3 символа.';
    else if (!/^[A-Za-zА-Яа-яЁё0-9_\-\s]+$/.test(nick)) nickErr = 'Допустимы буквы, цифры, пробел, дефис и подчёркивание.';
    setFieldError(els.nick, nickErr);
    if (nickErr) ok = false;

    return ok;
  }

  /* ------------------------- экраны ------------------------- */
  function showScreen(name) {
    els.start.hidden = name !== 'start';
    els.play.hidden = name !== 'play';
    els.result.hidden = name !== 'result';
  }

  /* ------------------------- полноэкранный режим ------------------------- */
  function enterFullscreen() {
    var el = document.documentElement;
    if (el.requestFullscreen) {
      try {
        var p = el.requestFullscreen();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
  }

  function exitFullscreen() {
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        var p = document.exitFullscreen();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
  }

  /* ------------------------- таймер ------------------------- */
  function startTimer() {
    state.deadline = Date.now() + state.timeLimit * 1000;
    updateTimer();
    if (state.timerId) clearInterval(state.timerId);
    state.timerId = setInterval(updateTimer, 250);
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function updateTimer() {
    var left = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
    els.timer.textContent = pad2(Math.floor(left / 60)) + ':' + pad2(left % 60);
    els.timer.classList.toggle('is-low', left <= 120);
    if (left <= 0 && state.active && !state.finished) {
      finishExam(true, 'timeout');
    }
  }

  /* ------------------------- вопросы ------------------------- */
  function renderQuestion() {
    var total = state.questions.length;
    var q = state.questions[state.index];
    var selected = state.answers[state.index];

    els.counter.textContent = 'Вопрос ' + (state.index + 1) + ' из ' + total;
    els.bar.style.width = ((state.index + 1) / total * 100).toFixed(1) + '%';
    els.topic.textContent = 'Вопрос ' + (state.index + 1) + ' · 1 балл';
    els.question.textContent = q.q;
    els.options.innerHTML = q.options.map(function (opt, i) {
      return '<label class="quiz-option' + (selected === i ? ' is-selected' : '') + '">' +
        '<input type="radio" name="quizOpt" value="' + i + '"' + (selected === i ? ' checked' : '') + '>' +
        '<span class="quiz-option__mark"></span>' +
        '<span class="quiz-option__text">' + escapeHtml(opt) + '</span>' +
      '</label>';
    }).join('');
    els.error.hidden = true;
    els.next.textContent = state.index === total - 1 ? 'Завершить экзамен' : 'Далее →';
  }

  /* ------------------------- защита от списывания ------------------------- */
  function showWarning(reason) {
    state.warningOpen = true;
    els.warningText.textContent = reason + '. Не переключайте вкладки, не выходите из полноэкранного режима и не пытайтесь копировать вопросы.';
    els.warningCount.textContent = 'Нарушение ' + state.violations + ' из ' + MAX_VIOLATIONS + '. При третьем нарушении экзамен будет аннулирован.';
    els.warning.hidden = false;
    try { els.warningOk.focus(); } catch (e) {}
  }

  function registerViolation(reason) {
    if (!state.active || state.finished || state.warningOpen) return;
    var now = Date.now();
    if (now - state.lastViolationAt < 1200) return;
    state.lastViolationAt = now;
    state.violations++;
    if (state.violations >= MAX_VIOLATIONS) {
      finishExam(false, 'violations');
      return;
    }
    showWarning(reason);
  }

  function attachGuards() {
    document.body.classList.add('exam-active');
    if (guardsAttached) return;
    guardsAttached = true;

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state.active && !state.finished) {
        registerViolation('Переключение вкладки или сворачивание окна');
      }
    });

    window.addEventListener('blur', function () {
      if (state.active && !state.finished && !state.warningOpen) {
        registerViolation('Потеря фокуса окна');
      }
    });

    document.addEventListener('fullscreenchange', function () {
      if (state.active && !state.finished && !document.fullscreenElement && !state.warningOpen) {
        registerViolation('Выход из полноэкранного режима');
      }
    });

    document.addEventListener('contextmenu', function (e) {
      if (state.active || state.finished) e.preventDefault();
    });

    document.addEventListener('selectstart', function (e) {
      if (state.active) e.preventDefault();
    });

    document.addEventListener('copy', function (e) {
      if (state.active) {
        e.preventDefault();
        registerViolation('Попытка скопировать текст');
      }
    });

    document.addEventListener('cut', function (e) {
      if (state.active) {
        e.preventDefault();
        registerViolation('Попытка вырезать текст');
      }
    });

    document.addEventListener('paste', function (e) {
      if (state.active) e.preventDefault();
    });

    document.addEventListener('keydown', function (e) {
      if (!state.active || state.finished) return;
      var k = (e.key || '').toLowerCase();
      var ctrl = e.ctrlKey || e.metaKey;

      if (e.key === 'F12' || (ctrl && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) || (ctrl && (k === 'u' || k === 's' || k === 'p'))) {
        e.preventDefault();
        registerViolation('Попытка открыть инструменты разработчика или сохранить страницу');
        return;
      }
      if (ctrl && (k === 'c' || k === 'x' || k === 'a')) {
        e.preventDefault();
        registerViolation('Копирование и выделение запрещены');
        return;
      }
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        registerViolation('Снимок экрана запрещён');
      }
    });

    window.addEventListener('beforeunload', function (e) {
      if (state.active && !state.finished) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    });
  }

  /* ------------------------- старт ------------------------- */
  function setServerStatus(ok, text) {
    state.serverOk = ok;
    els.serverStatus.textContent = text;
    els.serverStatus.classList.toggle('exam-side__note--ok', ok);
    els.serverStatus.classList.toggle('exam-side__note--bad', !ok);
    els.begin.disabled = !ok;
    els.serverError.hidden = ok;
    els.serverError.textContent = ok ? '' : text;
  }

  function decodeStaticBank() {
    try {
      if (!window.FSB_STATIC_BANK) return null;
      var raw = atob(window.FSB_STATIC_BANK);
      var key = 'FSBLR2026';
      var bytes = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i) ^ key.charCodeAt(i % key.length);
      var json = new TextDecoder('utf-8').decode(bytes);
      return JSON.parse(json);
    } catch (e) {
      return null;
    }
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function enableStaticMode() {
    var bank = decodeStaticBank();
    if (!bank || !Array.isArray(bank.questions) || !bank.questions.length) {
      setServerStatus(false, 'Сервер экзамена не отвечает. Запустите start.bat (или python server.py) и обновите страницу.');
      return false;
    }
    state.staticMode = true;
    state.staticBank = bank;
    state.timeLimit = 1200;
    setServerStatus(true, 'Публичная версия (GitHub Pages) · вопросов: ' + bank.questions.length + ' · время: 20 мин · проверка в браузере');
    var note = document.getElementById('examModeNote');
    if (note) {
      note.textContent = 'Публичная версия: проверка и разбор выполняются в браузере, результаты не отправляются на сервер. Для экзамена с серверной проверкой и панелью офицера запустите локальную версию (start.bat).';
    }
    return true;
  }

  function checkServer() {
    if (location.protocol === 'file:') {
      enableStaticMode();
      return;
    }
    fetch('api/exam/ping', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('bad status');
      return r.json();
    }).then(function (j) {
      if (!j || !j.ok) throw new Error('bad json');
      state.timeLimit = j.timeLimit || 1200;
      setServerStatus(true, 'Сервер экзамена на связи · вопросов: ' + j.total + ' · время: ' + Math.round(state.timeLimit / 60) + ' мин');
    }).catch(function () {
      enableStaticMode();
    });
  }

  function onBegin() {
    if (!state.serverOk) {
      checkServer();
      return;
    }
    if (!validateStart()) return;

    state.vk = els.vk.value.trim();
    state.nick = els.nick.value.trim();
    els.begin.disabled = true;
    els.begin.textContent = 'Подготовка вопросов…';
    els.serverError.hidden = true;

    /* Полноэкранный режим запрашиваем синхронно в обработчике клика */
    enterFullscreen();

    if (state.staticMode) {
      startLocalExam();
      return;
    }

    api('api/exam/start', { vk: state.vk, nick: state.nick }).then(function (res) {
      state.session = res.session;
      state.questions = res.questions;
      state.answers = new Array(res.total).fill(null);
      state.timeLimit = res.timeLimit || 1200;
      state.index = 0;
      state.violations = 0;
      state.lastViolationAt = 0;
      state.active = true;
      state.finished = false;
      state.submitting = false;
      state.result = null;

      els.begin.disabled = false;
      els.begin.innerHTML = beginHtml;

      showScreen('play');
      attachGuards();
      startTimer();
      renderQuestion();
    }).catch(function (err) {
      els.begin.disabled = false;
      els.begin.innerHTML = beginHtml;
      els.serverError.hidden = false;
      els.serverError.textContent = err.message;
      exitFullscreen();
    });
  }

  function startLocalExam() {
    var qs = state.staticBank.questions;
    var order = shuffle(qs.map(function (_, i) { return i; }));
    state.localQuestions = order.map(function (qi) {
      var q = qs[qi];
      var opts = shuffle(q.options.map(function (text, i) { return { text: text, correct: i === q.correct }; }));
      var correct = -1;
      opts.forEach(function (o, i) { if (o.correct) correct = i; });
      return { q: q.q, options: opts.map(function (o) { return o.text; }), correct: correct, explain: q.explain || '' };
    });
    state.questions = state.localQuestions.map(function (q) { return { q: q.q, options: q.options }; });
    state.answers = new Array(state.questions.length).fill(null);
    state.timeLimit = 1200;
    state.index = 0;
    state.violations = 0;
    state.lastViolationAt = 0;
    state.active = true;
    state.finished = false;
    state.submitting = false;
    state.result = null;
    state.startedAt = Date.now();
    els.begin.disabled = false;
    els.begin.innerHTML = beginHtml;
    showScreen('play');
    attachGuards();
    startTimer();
    renderQuestion();
  }

  function finishLocalExam(auto, reason) {
    var cancelled = reason === 'violations';
    var qs = state.localQuestions;
    var score = 0;
    var mistakes = [];
    if (!cancelled) {
      qs.forEach(function (q, i) {
        var user = state.answers[i];
        if (user === q.correct) {
          score++;
        } else {
          mistakes.push({
            n: i + 1,
            q: q.q,
            user: (user === null || user === undefined) ? 'Нет ответа' : q.options[user],
            correct: q.options[q.correct],
            explain: q.explain
          });
        }
      });
    }
    var total = qs.length;
    var passScore = (state.staticBank && state.staticBank.passScore) || 30;
    var elapsed = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));
    var result = {
      id: 'ЭКЗ-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000),
      date: new Date().toISOString(),
      vk: state.vk,
      nick: state.nick,
      score: score,
      total: total,
      passScore: passScore,
      passed: !cancelled && score >= passScore,
      cancelled: cancelled,
      expired: reason === 'timeout',
      violations: state.violations,
      elapsedSec: elapsed,
      mistakes: mistakes
    };
    state.submitting = false;
    state.result = result;
    try {
      var list = JSON.parse(localStorage.getItem('fbs_exam_results') || '[]');
      list.unshift(result);
      localStorage.setItem('fbs_exam_results', JSON.stringify(list.slice(0, 30)));
    } catch (e) {}
    if (window.FSBCloud) {
      /* публичная версия: результат экзамена уходит в общую облачную базу для админки */
      window.FSBCloud.upsert('exams', result, 'id');
    }
    renderResult(result);
    try { els.result.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function onNext() {
    if (!state.active || state.finished) return;
    if (state.answers[state.index] === null) {
      els.error.hidden = false;
      return;
    }
    if (state.index < state.questions.length - 1) {
      state.index++;
      renderQuestion();
    } else {
      finishExam(false, 'completed');
    }
  }

  /* ------------------------- завершение и результат ------------------------- */
  function finishExam(auto, reason) {
    if (state.finished || state.submitting) return;
    state.finished = true;
    state.active = false;
    stopTimer();
    document.body.classList.remove('exam-active');
    els.warning.hidden = true;
    state.warningOpen = false;
    exitFullscreen();
    state.submitting = true;

    if (state.staticMode) {
      finishLocalExam(auto, reason);
      return;
    }

    showScreen('result');

    var loadingText = reason === 'timeout'
      ? 'Время вышло — ответы отправлены автоматически.'
      : reason === 'violations'
        ? 'Зафиксировано 3 нарушения — экзамен аннулируется.'
        : 'Подсчитываем результат…';
    els.result.innerHTML = '<div class="quiz-result__loading"><p class="quiz__eyebrow">Проверка на сервере</p>' +
      '<h2 class="quiz__title">Отправка ответов…</h2><p class="quiz__text">' + loadingText + '</p></div>';

    var cancelled = reason === 'violations';
    api('api/exam/submit', {
      session: state.session,
      answers: state.answers.map(function (a) { return a === null ? -1 : a; }),
      violations: state.violations,
      cancelled: cancelled
    }).then(function (res) {
      state.submitting = false;
      state.result = res;
      renderResult(res);
    }).catch(function (err) {
      state.submitting = false;
      els.result.innerHTML = '<p class="quiz__eyebrow">Ошибка</p>' +
        '<h2 class="quiz__title">Не удалось отправить ответы</h2>' +
        '<p class="quiz__text">' + escapeHtml(err.message) + '</p>' +
        '<div class="quiz__nav"><button class="btn btn--gold btn--sm" type="button" id="examReload">Начать заново</button></div>';
      var rb = $('#examReload');
      if (rb) rb.addEventListener('click', function () { location.reload(); });
    });
  }

  function examProtocolText(r) {
    var lines = [
      'ПРОТОКОЛ ЭКЗАМЕНА АКАДЕМИИ ФСБ',
      'ТУ ФСБ России по Нижегородской области · Live Russia — ролевой проект «Лайв Раша»',
      '='.repeat(50),
      'Номер протокола: ' + r.id,
      'Дата: ' + formatDate(r.date),
      'Кандидат (игровой ник / позывной): ' + r.nick,
      'ВК ID: ' + r.vk,
      '',
      'Результат: ' + r.score + ' из ' + r.total,
      'Оценка: ' + (r.cancelled ? 'АННУЛИРОВАН' : r.passed ? 'ЗАЧЁТ' : 'НЕЗАЧЁТ') +
        (r.cancelled ? '' : ' (проходной балл — ' + r.passScore + ' из ' + r.total + ')'),
      'Время: ' + formatSeconds(r.elapsedSec) + ' из ' + formatSeconds(state.timeLimit) + ' · нарушений: ' + r.violations
    ];
    if (r.cancelled) {
      lines.push('', 'Экзамен аннулирован из-за нарушения правил (3 нарушения).');
    } else if (r.expired) {
      lines.push('', 'Время экзамена истекло — результат не засчитан.');
    }
    lines.push('-'.repeat(50));
    if (r.mistakes && r.mistakes.length) {
      lines.push('Разбор ошибок (' + r.mistakes.length + '):');
      r.mistakes.forEach(function (m) {
        lines.push('');
        lines.push('№ ' + m.n + '. ' + m.q);
        lines.push('Ваш ответ: ' + m.user);
        lines.push('Правильный ответ: ' + m.correct);
        lines.push('Пояснение: ' + m.explain);
      });
    } else if (!r.cancelled) {
      lines.push('Ошибок нет — все ответы верны.');
    }
    lines.push('');
    lines.push('Сайт является вымышленным игровым ресурсом ролевого проекта Live Russia.');
    return lines.join('\r\n');
  }

  function renderResult(r) {
    var statusText = r.cancelled ? 'Аннулирован' : r.passed ? 'Зачёт' : 'Незачёт';
    var statusClass = r.passed ? 'quiz-result__status--pass' : 'quiz-result__status--fail';
    var verdict;
    if (r.cancelled) {
      verdict = 'Экзамен аннулирован: зафиксировано ' + r.violations + ' нарушения правил (переключение вкладки, потеря фокуса, выход из полноэкранного режима или попытка копирования). Результат сохранён у офицера академии. Попробуйте снова без нарушений.';
    } else if (r.expired) {
      verdict = 'Время экзамена истекло. Ответы проверены, но результат не засчитан — попробуйте снова и уложитесь в 20 минут.';
    } else if (r.passed) {
      verdict = state.staticMode
        ? 'Поздравляем! Теория сдана. Результат сохранён в этом браузере — скачайте протокол и отправьте его офицеру академии через ВКонтакте или Google Форму.'
        : 'Поздравляем! Теория сдана. Офицер академии свяжется с вами по указанному ВК ID и назначит практический этап.';
    } else {
      verdict = 'Баллов пока недостаточно. Повторите законы в разделе «Законы» на главной странице, разберите ошибки ниже и попробуйте снова.';
    }

    var mistakesHtml = '';
    if (r.mistakes && r.mistakes.length) {
      mistakesHtml = '<h3 class="quiz-result__mistakes-title">Разбор ошибок · ' + r.mistakes.length + '</h3>' +
        r.mistakes.map(function (m) {
          return '<div class="quiz-mistake">' +
            '<p class="quiz-mistake__q"><span>№ ' + m.n + '</span>' + escapeHtml(m.q) + '</p>' +
            '<p class="quiz-mistake__line quiz-mistake__line--bad">Ваш ответ: ' + escapeHtml(m.user) + '</p>' +
            '<p class="quiz-mistake__line quiz-mistake__line--good">Правильно: ' + escapeHtml(m.correct) + '</p>' +
            '<p class="quiz-mistake__explain">' + escapeHtml(m.explain) + '</p>' +
          '</div>';
        }).join('');
    } else if (!r.cancelled) {
      mistakesHtml = '<div class="quiz-result__perfect">Ошибок нет — идеальный результат! Все ' + r.total + ' ответов верны.</div>';
    }

    els.result.innerHTML = '' +
      '<p class="quiz__eyebrow">Результат экзамена · ' + escapeHtml(r.id) + '</p>' +
      '<div class="quiz-result__head">' +
        '<div>' +
          '<div class="quiz-result__score">' + r.score + ' <span>/ ' + r.total + '</span></div>' +
          '<span class="quiz-result__status ' + statusClass + '">' + statusText + '</span>' +
        '</div>' +
        '<div class="quiz-result__meta">' +
          '<span>Кандидат: ' + escapeHtml(r.nick) + '</span>' +
          '<span>ВК ID: ' + escapeHtml(r.vk) + '</span>' +
          '<span>' + escapeHtml(formatDate(r.date)) + '</span>' +
          '<span>Время: ' + formatSeconds(r.elapsedSec) + ' · нарушения: ' + r.violations + '</span>' +
          '<span>Проходной балл: ' + r.passScore + ' / ' + r.total + '</span>' +
        '</div>' +
      '</div>' +
      '<p class="quiz-result__verdict">' + verdict + '</p>' +
      mistakesHtml +
      '<div class="quiz__nav">' +
        '<button class="btn btn--gold btn--sm" type="button" data-exam-action="download">Скачать протокол</button>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-exam-action="copy">Скопировать результат</button>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-exam-action="retry">Пройти заново</button>' +
      '</div>';
    try { els.result.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  /* ------------------------- скачивание и копирование ------------------------- */
  function downloadTextFile(filename, text) {
    var blob = new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function fallbackCopy(text, onDone) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    ta.remove();
    if (onDone) onDone(ok);
  }

  function copyText(text, onDone) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () { if (onDone) onDone(true); },
        function () { fallbackCopy(text, onDone); }
      );
    } else {
      fallbackCopy(text, onDone);
    }
  }

  /* ------------------------- события ------------------------- */
  if (els.begin) {
    els.begin.addEventListener('click', onBegin);
    els.vk.addEventListener('input', function () { setFieldError(els.vk, ''); });
    els.nick.addEventListener('input', function () { setFieldError(els.nick, ''); });
    els.next.addEventListener('click', onNext);

    els.options.addEventListener('change', function (e) {
      var input = e.target.closest('input[name="quizOpt"]');
      if (!input) return;
      var val = Number(input.value);
      state.answers[state.index] = val;
      $$('.quiz-option', els.options).forEach(function (label) {
        var inp = label.querySelector('input');
        label.classList.toggle('is-selected', Number(inp.value) === val);
      });
      els.error.hidden = true;
    });

    els.warningOk.addEventListener('click', function () {
      els.warning.hidden = true;
      state.warningOpen = false;
      state.lastViolationAt = Date.now();
      enterFullscreen();
      try { els.next.focus(); } catch (e) {}
    });

    els.result.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-exam-action]');
      if (!btn || !state.result) return;
      var action = btn.getAttribute('data-exam-action');
      var r = state.result;
      if (action === 'download') {
        downloadTextFile('protokol-ekzamen-' + r.id + '.txt', examProtocolText(r));
      } else if (action === 'copy') {
        var status = r.cancelled ? 'АННУЛИРОВАН' : r.passed ? 'ЗАЧЁТ' : 'НЕЗАЧЁТ';
        var text = 'Экзамен Академии ФСБ · ' + r.id + ': ' + r.score + '/' + r.total + ' — ' + status +
          '. Кандидат: ' + r.nick + ' (ВК ID: ' + r.vk + ').';
        copyText(text, function (ok) {
          btn.textContent = ok ? 'Скопировано' : 'Не удалось скопировать';
          setTimeout(function () { btn.textContent = 'Скопировать результат'; }, 1600);
        });
      } else if (action === 'retry') {
        location.reload();
      }
    });

    checkServer();
  }
})();
