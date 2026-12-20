/* ==========================================================================
   Биндер ТУ ФСБ России по Нижегородской области · Live Russia
   Данные: js/binds-data.js (window.FSB_BINDS)
   ========================================================================== */
(function () {
  'use strict';

  var DATA = Array.isArray(window.FSB_BINDS) ? window.FSB_BINDS : [];
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var COLORS = {
    'Территориальный отдел': '#d6b36a',
    'УСБ': '#e06a6a',
    'Управление «М»': '#6aa7ff',
    'СУ ФСБ': '#b28cff',
    'ОРУ': '#5fd0c0',
    'ЦСН «А»': '#f08a4b',
    'Академия ФСБ': '#7fb3ff'
  };

  var chipsEl = $('#bindsChips');
  var searchEl = $('#bindsSearch');
  var secEl = $('#bindsSection');
  var countEl = $('#bindsCount');
  var cardsEl = $('#bindsGrid');
  var emptyEl = $('#bindsEmpty');
  var totalEl = $('#bindsTotal');
  var dlBtn = $('#downloadBinds');

  if (!chipsEl || !cardsEl || !DATA.length) return;

  var DIVS = ['Все'];
  DATA.forEach(function (g) {
    if (DIVS.indexOf(g.div) === -1) DIVS.push(g.div);
  });

  var ITEMS = [];
  DATA.forEach(function (g) {
    g.items.forEach(function (it) {
      ITEMS.push({ div: g.div, sec: g.sec, name: it.name, text: it.text, basis: it.basis || '' });
    });
  });
  var TOTAL = ITEMS.length;

  var state = { div: 'Все', sec: '', q: '' };

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function showToast(text) {
    var host = $('#toasts');
    if (!host) return;
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = text;
    host.appendChild(t);
    setTimeout(function () {
      t.classList.add('is-out');
      setTimeout(function () { t.remove(); }, 320);
    }, 2600);
  }

  function copyText(text, onDone) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (onDone) onDone(ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () { if (onDone) onDone(true); },
        fallback
      );
    } else {
      fallback();
    }
  }

  function downloadText(filename, text) {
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

  /* ------------------------- фильтры ------------------------- */
  function renderChips() {
    chipsEl.innerHTML = DIVS.map(function (d) {
      var color = d === 'Все' ? '#d6b36a' : (COLORS[d] || '#d6b36a');
      return '<button class="chip' + (state.div === d ? ' is-active' : '') + '" type="button" data-div="' + escapeHtml(d) + '">' +
        '<span class="binder__dot" style="background:' + color + '"></span>' + escapeHtml(d) + '</button>';
    }).join('');
  }

  function fillSections() {
    var seen = {};
    var list = [];
    DATA.forEach(function (g) {
      if (state.div !== 'Все' && g.div !== state.div) return;
      if (!seen[g.sec]) { seen[g.sec] = 1; list.push(g.sec); }
    });
    if (list.indexOf(state.sec) === -1) state.sec = '';
    secEl.innerHTML = '<option value="">Все разделы</option>' + list.map(function (s) {
      return '<option value="' + escapeHtml(s) + '"' + (s === state.sec ? ' selected' : '') + '>' + escapeHtml(s) + '</option>';
    }).join('');
  }

  function filtered() {
    var term = state.q.trim().toLowerCase();
    return ITEMS.filter(function (it) {
      if (state.div !== 'Все' && it.div !== state.div) return false;
      if (state.sec && it.sec !== state.sec) return false;
      if (term) {
        var hay = (it.name + ' ' + it.text + ' ' + it.basis + ' ' + it.div + ' ' + it.sec).toLowerCase();
        if (hay.indexOf(term) === -1) return false;
      }
      return true;
    });
  }

  function render() {
    var list = filtered();
    if (countEl) countEl.textContent = list.length + ' из ' + TOTAL;
    cardsEl.innerHTML = list.map(function (it) {
      var idx = ITEMS.indexOf(it);
      var color = COLORS[it.div] || '#d6b36a';
      return '<article class="bind-card" data-idx="' + idx + '" data-div="' + escapeHtml(it.div) + '">' +
        '<h3 class="bind-card__title">' + escapeHtml(it.name) + '</h3>' +
        '<p class="bind-card__cat" style="color:' + color + '">' + escapeHtml(it.div) + ' · ' + escapeHtml(it.sec) + '</p>' +
        '<pre class="bind-code"><code>' + escapeHtml(it.text) + '</code></pre>' +
        (it.basis ? '<p class="bind-card__basis">' + escapeHtml(it.basis) + '</p>' : '') +
        '<div class="bind-card__foot">' +
          '<span class="bind-card__note">Вставьте строки в биндер и замените [подсказки]</span>' +
          '<button class="bind-card__copy" type="button" data-copy-idx="' + idx + '"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span>Скопировать</span></button>' +
        '</div>' +
      '</article>';
    }).join('');
    if (emptyEl) emptyEl.hidden = list.length > 0;
  }

  /* ------------------------- события ------------------------- */
  chipsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-div]');
    if (!btn) return;
    state.div = btn.getAttribute('data-div');
    state.sec = '';
    renderChips();
    fillSections();
    render();
  });

  secEl.addEventListener('change', function () {
    state.sec = secEl.value;
    render();
  });

  if (searchEl) {
    searchEl.addEventListener('input', function () {
      state.q = searchEl.value || '';
      render();
    });
  }

  cardsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy-idx]');
    if (!btn) return;
    var it = ITEMS[Number(btn.getAttribute('data-copy-idx'))];
    if (!it) return;
    copyText(it.text, function (ok) {
      if (!ok) { showToast('Не удалось скопировать — выделите текст вручную.'); return; }
      showToast('Бинд «' + it.name + '» скопирован.');
      btn.classList.add('is-done');
      var label = btn.querySelector('span');
      if (label) label.textContent = 'Скопировано';
      setTimeout(function () {
        btn.classList.remove('is-done');
        if (label) label.textContent = 'Скопировать';
      }, 1500);
    });
  });

  if (dlBtn) {
    dlBtn.addEventListener('click', function () {
      var list = filtered();
      var lines = ['ТУ ФСБ России по Нижегородской области · Live Russia — бинды', 'Подразделение: ' + state.div + (state.sec ? ' · раздел: ' + state.sec : ''), '='.repeat(50), ''];
      list.forEach(function (it) {
        lines.push('[' + it.div + ' · ' + it.sec + '] ' + it.name);
        lines.push(it.text);
        if (it.basis) lines.push('# ' + it.basis);
        lines.push('');
      });
      lines.push('ФСБ — секретная организация: используются только позывные. Команды рации и чата могут отличаться на сервере.');
      var fname = 'bindy-' + (state.div === 'Все' ? 'fsb' : state.div.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-')) + '.txt';
      downloadText(fname, lines.join('\r\n'));
      showToast('Скачано биндов: ' + list.length);
    });
  }

  /* ------------------------- AutoHotkey ------------------------- */
  function ahkHotkey(i) {
    if (i < 10) return 'F' + (i + 1);
    return '+' + 'F' + (i - 9);
  }

  function buildAhkScript() {
    var sample = ITEMS.slice(0, 15);
    var out = [];
    out.push('; ТУ ФСБ России по Нижегородской области · Live Russia — пример биндера для ПК (AutoHotkey v1.1, Unicode)');
    out.push('; Клавиша открытия чата в клиенте — F6. Если у вас T, замените {F6} на {T}.');
    out.push('; Если текст не отправляется, замените SendInput на Send.');
    out.push('#NoEnv');
    out.push('#SingleInstance Force');
    out.push('SetBatchLines, -1');
    out.push('SendMode Input');
    out.push('');
    out.push('SendBind(lines*) {');
    out.push('    for i, line in lines {');
    out.push('        SendInput {F6}');
    out.push('        Sleep 120');
    out.push('        SendInput % line');
    out.push('        Sleep 150');
    out.push('        SendInput {Enter}');
    out.push('        Sleep 250');
    out.push('    }');
    out.push('}');
    out.push('');
    sample.forEach(function (it, i) {
      out.push('; ' + it.div + ' · ' + it.sec + ' — ' + it.name);
      out.push(ahkHotkey(i) + '::');
      out.push('SendBind(' + it.text.split('\n').map(function (l) { return '"' + l.replace(/"/g, '""') + '"'; }).join('\n    , ') + ')');
      out.push('return');
      out.push('');
    });
    return out.join('\r\n');
  }

  var ahkCodeEl = $('#ahkCode');
  if (ahkCodeEl) ahkCodeEl.textContent = buildAhkScript();
  var copyAhkBtn = $('#copyAhk');
  if (copyAhkBtn) {
    copyAhkBtn.addEventListener('click', function () {
      copyText(buildAhkScript().replace(/\r\n/g, '\n'), function (ok) {
        showToast(ok ? 'AHK-скрипт скопирован.' : 'Не удалось скопировать — выделите текст вручную.');
      });
    });
  }
  var downloadAhkBtn = $('#downloadAhk');
  if (downloadAhkBtn) {
    downloadAhkBtn.addEventListener('click', function () {
      downloadText('fsb-binds.ahk', buildAhkScript());
      showToast('AHK-скрипт скачан: fsb-binds.ahk');
    });
  }

  /* ------------------------- старт ------------------------- */
  if (totalEl) totalEl.textContent = TOTAL;
  renderChips();
  fillSections();
  render();
})();
