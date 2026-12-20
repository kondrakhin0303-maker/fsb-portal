/* ==========================================================================
   Тренажёр для подготовки к экзамену Академии ФСБ
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var els = {
    start: $('#trainerStart'),
    play: $('#trainerPlay'),
    result: $('#trainerResult'),
    begin: $('#trainerBegin'),
    status: $('#trainerStatus'),
    error: $('#trainerError'),
    counter: $('#trainerCounter'),
    score: $('#trainerScore'),
    bar: $('#trainerBarFill'),
    topic: $('#trainerTopic'),
    question: $('#trainerQuestion'),
    options: $('#trainerOptions'),
    selectError: $('#trainerSelectError'),
    feedback: $('#trainerFeedback'),
    hint: $('#trainerHint'),
    next: $('#trainerNext')
  };

  var state = {
    bank: null,
    items: [],
    index: 0,
    selected: null,
    checked: false,
    correctCount: 0,
    mistakes: [],
    finished: false
  };

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function showScreen(name) {
    els.start.hidden = name !== 'start';
    els.play.hidden = name !== 'play';
    els.result.hidden = name !== 'result';
  }

  function decodeStaticBank() {
    try {
      if (!window.FSB_STATIC_BANK) return null;
      var raw = atob(window.FSB_STATIC_BANK);
      var key = 'FSBLR2026';
      var bytes = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i) ^ key.charCodeAt(i % key.length);
      return JSON.parse(new TextDecoder('utf-8').decode(bytes));
    } catch (e) {
      return null;
    }
  }

  function enableStaticBank() {
    var bank = decodeStaticBank();
    if (!bank || !Array.isArray(bank.questions) || !bank.questions.length) {
      els.status.textContent = 'Сервер тренажёра не отвечает. Запустите start.bat (или python server.py) и обновите страницу.';
      els.status.classList.add('exam-side__note--bad');
      els.error.hidden = false;
      els.error.textContent = els.status.textContent;
      return false;
    }
    state.bank = bank;
    els.status.textContent = 'Публичная версия (GitHub Pages) · вопросов: ' + bank.questions.length + ' · проходной балл: ' + (bank.passScore || 30) + ' из ' + bank.questions.length;
    els.status.classList.add('exam-side__note--ok');
    els.begin.disabled = false;
    return true;
  }

  function loadBank() {
    if (location.protocol === 'file:') {
      enableStaticBank();
      return;
    }
    fetch('api/trainer/questions', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('bad status');
      return r.json();
    }).then(function (j) {
      if (!j || !j.ok || !Array.isArray(j.questions)) throw new Error('bad json');
      state.bank = j;
      els.status.textContent = 'Вопросов загружено: ' + j.questions.length + ' · проходной балл: ' + (j.passScore || 30) + ' из ' + j.questions.length;
      els.status.classList.add('exam-side__note--ok');
      els.begin.disabled = false;
    }).catch(function () {
      enableStaticBank();
    });
  }

  function buildItems() {
    state.items = shuffle(state.bank.questions).map(function (q) {
      var opts = q.options.map(function (text, i) { return { text: text, correct: i === q.correct }; });
      return { q: q.q, options: shuffle(opts), explain: q.explain || '' };
    });
    state.index = 0;
    state.selected = null;
    state.checked = false;
    state.correctCount = 0;
    state.mistakes = [];
    state.finished = false;
  }

  function startTraining() {
    if (!state.bank) return;
    buildItems();
    showScreen('play');
    renderQuestion();
  }

  function renderQuestion() {
    var total = state.items.length;
    var item = state.items[state.index];
    els.counter.textContent = 'Вопрос ' + (state.index + 1) + ' из ' + total;
    els.score.textContent = 'Верно: ' + state.correctCount;
    els.bar.style.width = ((state.index + 1) / total * 100).toFixed(1) + '%';
    els.topic.textContent = 'Вопрос ' + (state.index + 1) + ' · тренировка';
    els.question.textContent = item.q;
    els.options.innerHTML = item.options.map(function (opt, i) {
      return '<label class="quiz-option" data-index="' + i + '">' +
        '<input type="radio" name="trainerOpt" value="' + i + '">' +
        '<span class="quiz-option__mark"></span>' +
        '<span class="quiz-option__text">' + escapeHtml(opt.text) + '</span>' +
      '</label>';
    }).join('');
    els.selectError.hidden = true;
    els.feedback.hidden = true;
    els.feedback.className = 'quiz-feedback';
    els.feedback.innerHTML = '';
    els.next.textContent = 'Проверить';
    els.hint.textContent = 'Выберите ответ и нажмите «Проверить»';
  }

  function onOptionChange(e) {
    var input = e.target.closest('input[name="trainerOpt"]');
    if (!input || state.checked) return;
    state.selected = Number(input.value);
    $$('.quiz-option', els.options).forEach(function (label) {
      var inp = label.querySelector('input');
      label.classList.toggle('is-selected', Number(inp.value) === state.selected);
    });
    els.selectError.hidden = true;
  }

  function checkAnswer() {
    var item = state.items[state.index];
    if (state.selected === null) {
      els.selectError.hidden = false;
      return;
    }
    state.checked = true;
    var correctIndex = -1;
    item.options.forEach(function (opt, i) { if (opt.correct) correctIndex = i; });
    var isCorrect = state.selected === correctIndex;
    if (isCorrect) state.correctCount++;

    $$('.quiz-option', els.options).forEach(function (label) {
      var idx = Number(label.getAttribute('data-index'));
      var inp = label.querySelector('input');
      inp.disabled = true;
      label.classList.add('is-locked');
      label.classList.remove('is-selected');
      if (idx === correctIndex) label.classList.add('is-correct');
      if (idx === state.selected && !isCorrect) label.classList.add('is-wrong');
    });

    var correctText = item.options[correctIndex].text;
    var userText = item.options[state.selected].text;
    els.feedback.className = 'quiz-feedback ' + (isCorrect ? 'quiz-feedback--ok' : 'quiz-feedback--bad');
    els.feedback.innerHTML = (isCorrect
      ? '<strong>Верно!</strong>'
      : '<strong>Неверно.</strong>Правильный ответ: ' + escapeHtml(correctText) + '.<br>Ваш ответ: ' + escapeHtml(userText) + '.') +
      (item.explain ? '<div style="margin-top:6px">' + escapeHtml(item.explain) + '</div>' : '');
    els.feedback.hidden = false;

    if (!isCorrect) {
      state.mistakes.push({
        n: state.index + 1,
        q: item.q,
        user: userText,
        correct: correctText,
        explain: item.explain
      });
    }

    els.score.textContent = 'Верно: ' + state.correctCount;
    var last = state.index === state.items.length - 1;
    els.next.textContent = last ? 'Завершить тренировку' : 'Далее →';
    els.hint.textContent = last ? 'После завершения — итог и разбор ошибок' : 'Можно переходить к следующему вопросу';
  }

  function onNext() {
    if (!state.checked) {
      checkAnswer();
      return;
    }
    if (state.index < state.items.length - 1) {
      state.index++;
      state.selected = null;
      state.checked = false;
      renderQuestion();
    } else {
      finishTraining();
    }
  }

  function finishTraining() {
    state.finished = true;
    var total = state.items.length;
    var score = state.correctCount;
    var pass = state.bank.passScore || 30;
    var passed = score >= pass;
    var percent = Math.round(score / total * 100);

    var mistakesHtml = '';
    if (state.mistakes.length) {
      mistakesHtml = '<h3 class="quiz-result__mistakes-title">Разбор ошибок · ' + state.mistakes.length + '</h3>' +
        state.mistakes.map(function (m) {
          return '<div class="quiz-mistake">' +
            '<p class="quiz-mistake__q"><span>№ ' + m.n + '</span>' + escapeHtml(m.q) + '</p>' +
            '<p class="quiz-mistake__line quiz-mistake__line--bad">Ваш ответ: ' + escapeHtml(m.user) + '</p>' +
            '<p class="quiz-mistake__line quiz-mistake__line--good">Правильно: ' + escapeHtml(m.correct) + '</p>' +
            (m.explain ? '<p class="quiz-mistake__explain">' + escapeHtml(m.explain) + '</p>' : '') +
          '</div>';
        }).join('');
    } else {
      mistakesHtml = '<div class="quiz-result__perfect">Ошибок нет — все ' + total + ' ответов верны!</div>';
    }

    els.result.innerHTML = '' +
      '<p class="quiz__eyebrow">Итог тренировки</p>' +
      '<div class="quiz-result__head">' +
        '<div>' +
          '<div class="quiz-result__score">' + score + ' <span>/ ' + total + '</span></div>' +
          '<span class="quiz-result__status ' + (passed ? 'quiz-result__status--pass' : 'quiz-result__status--fail') + '">' + (passed ? 'Уровень экзамена' : 'Нужно повторить') + '</span>' +
        '</div>' +
        '<div class="quiz-result__meta">' +
          '<span>Правильных ответов: ' + score + ' из ' + total + ' (' + percent + '%)</span>' +
          '<span>Проходной балл экзамена: ' + pass + ' из ' + total + '</span>' +
          '<span>Ошибок: ' + state.mistakes.length + '</span>' +
        '</div>' +
      '</div>' +
      '<p class="quiz-result__verdict">' + (passed
        ? 'Отличный результат — вы готовы к боевому экзамену. Помните: там 20 минут, без возврата назад и с защитой от списывания.'
        : 'Пока ниже проходного балла. Разберите ошибки ниже, повторите законы и пройдите тренировку ещё раз.') + '</p>' +
      mistakesHtml +
      '<div class="quiz__nav">' +
        '<button class="btn btn--gold btn--sm" type="button" id="trainerRetry">Пройти ещё раз</button>' +
        '<a class="btn btn--ghost btn--sm" href="exam.html">К боевому экзамену</a>' +
        '<a class="btn btn--ghost btn--sm" href="index.html#laws">Повторить законы</a>' +
      '</div>';

    showScreen('result');
    try { els.result.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
    var retry = $('#trainerRetry');
    if (retry) retry.addEventListener('click', startTraining);
  }

  els.begin.addEventListener('click', startTraining);
  els.options.addEventListener('change', onOptionChange);
  els.next.addEventListener('click', onNext);

  loadBank();
})();
