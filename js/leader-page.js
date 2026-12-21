/* ==========================================================================
   Заявление на лидерский пост МВД (leader.html)
   - проверка полей по шаблону из 10 пунктов;
   - сжатие скриншотов на клиенте и загрузка в kvdb.io (FSBCloud.putBlob);
   - локальный сервер: POST api/leader-apply;
   - GitHub Pages / file://: заявление уходит в облако (FSBCloud.upsert('leaders')).
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var STORAGE_KEY = 'fbs_leader_applications';
  var MAX_FILE_BYTES = 15 * 1024 * 1024;
  var IMG_MAX_CHARS = 620000;
  var ONLINE_VALID = ['3–4 часа', '4–6 часов', '6–8 часов', 'Более 8 часов'];

  var form = $('#leaderForm');
  var success = $('#leaderSuccess');
  if (!form || !success) return;

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function iconSvg(name) {
    return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }
  function showToast(text) {
    var box = $('#toasts');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    box.appendChild(el);
    setTimeout(function () {
      el.classList.add('is-out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
    }, 3800);
  }
  function formatDate(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { return iso || ''; }
  }
  function blobUrl(key) {
    if (!key) return '';
    if (window.FSBCloud && window.FSBCloud.blobUrl) return window.FSBCloud.blobUrl(key);
    return 'https://kvdb.io/7U8ZbF4VN7m9yXksqCCnNV/' + key;
  }

  /* ------------------------- поля и ошибки ------------------------- */
  var nameEl = $('#ldName');
  var nickEl = $('#ldNickname');
  var aboutEl = $('#ldAbout');
  var improvementsEl = $('#ldImprovements');
  var rulesEl = $('#ldRules');
  var expEl = $('#ldExp');
  var expWrap = $('#ldExpTextWrap');
  var expTextEl = $('#ldExpText');
  var onlineEl = $('#ldOnline');
  var vkEl = $('#ldVk');
  var consentEl = $('#ldConsent');
  var statsInput = $('#ldStatsFile');
  var bookInput = $('#ldBookFile');
  var submitBtn = $('#leaderSubmit');

  var shots = { stats: null, book: null };
  var pending = { stats: 0, book: 0 };
  var submitting = false;

  var fields = {
    name: { el: nameEl, validate: function (v) {
      v = v.trim();
      if (!v) return 'Укажите имя и фамилию.';
      if (v.length < 2) return 'Имя слишком короткое.';
      if (!/^[A-Za-zА-Яа-яЁё\s\-\.]+$/.test(v)) return 'Допустимы буквы, пробел, дефис и точка.';
      return '';
    } },
    nickname: { el: nickEl, validate: function (v) {
      v = v.trim();
      if (!v) return 'Укажите игровой nickname.';
      if (v.length < 3) return 'Nickname слишком короткий — минимум 3 символа.';
      if (!/^[A-Za-zА-Яа-яЁё0-9_\-\s]+$/.test(v)) return 'Допустимы буквы, цифры, пробел, дефис и подчёркивание.';
      return '';
    } },
    about: { el: aboutEl, validate: function (v) {
      if (!v.trim()) return 'Расскажите о себе.';
      if (v.trim().length < 20) return 'Слишком коротко — расскажите о себе минимум 20 символов.';
      return '';
    } },
    improvements: { el: improvementsEl, validate: function (v) {
      if (!v.trim()) return 'Опишите ваши улучшения для фракции.';
      if (v.trim().length < 20) return 'Слишком коротко — опишите идеи минимум 20 символов.';
      return '';
    } },
    rules: { el: rulesEl, validate: function (v) {
      if (!v) return 'Выберите ответ.';
      if (v !== 'Да') return 'Без знания правил заявление не рассматривается. Ознакомьтесь с правилами и выберите «Да».';
      return '';
    } },
    exp: { el: expEl, validate: function (v) {
      if (!v) return 'Выберите ответ.';
      return '';
    } },
    expText: { el: expTextEl, validate: function (v) {
      if (expEl.value !== 'Да') return '';
      if (!v.trim()) return 'Расскажите об опыте на лидерском посту.';
      if (v.trim().length < 10) return 'Слишком коротко — укажите фракцию, должность и срок (минимум 10 символов).';
      return '';
    } },
    online: { el: onlineEl, validate: function (v) {
      if (!v) return 'Выберите вариант.';
      if (ONLINE_VALID.indexOf(v) === -1) return 'Критерий отбора — стабильный ежедневный онлайн от трёх часов в день.';
      return '';
    } },
    stats: { el: statsInput, validate: function () {
      if (!shots.stats) return 'Прикрепите скриншот игровой статистики (/stats).';
      return '';
    } },
    vk: { el: vkEl, validate: function (v) {
      v = v.trim();
      if (!v) return 'Укажите ссылку или ID ВКонтакте.';
      if (v.length < 3) return 'Слишком коротко — укажите ссылку или ID ВКонтакте.';
      if (/\s/.test(v)) return 'Укажите ссылку или ID ВКонтакте без пробелов.';
      return '';
    } },
    book: { el: bookInput, validate: function () {
      if (!shots.book) return 'Прикрепите скриншот трудовой книжки.';
      return '';
    } },
    consent: { el: consentEl, validate: function (v, el) {
      if (!el.checked) return 'Подтвердите достоверность данных и согласие на рассмотрение заявления.';
      return '';
    } }
  };

  function errNode(el) {
    return document.querySelector('[data-error-for="' + el.id + '"]');
  }
  function setFieldError(keyOrEl, msg) {
    var f = typeof keyOrEl === 'string' ? fields[keyOrEl] : keyOrEl;
    if (!f) return;
    var el = f.el;
    var wrap = el.closest('.field');
    var err = errNode(el);
    if (wrap) wrap.classList.toggle('invalid', !!msg);
    if (err) err.textContent = msg || '';
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }
  function clearFieldError(keyOrEl) { setFieldError(keyOrEl, ''); }

  Object.keys(fields).forEach(function (key) {
    var f = fields[key];
    var evt = (f.el.tagName === 'SELECT' || f.el.type === 'checkbox') ? 'change' : 'input';
    f.el.addEventListener(evt, function () { clearFieldError(key); });
  });

  /* счётчики текста */
  function bindCounter(el, counter) {
    if (!el || !counter) return;
    var max = Number(el.getAttribute('maxlength')) || 0;
    function update() { counter.textContent = el.value.length + ' / ' + max; }
    if (!el._svoCounterBound) {
      el.addEventListener('input', update);
      el._svoCounterBound = true;
    }
    el._svoCounterUpdate = update;
    update();
  }
  bindCounter(aboutEl, $('#aboutCounter'));
  bindCounter(improvementsEl, $('#improvementsCounter'));

  /* условное поле опыта на лидерском посту */
  function syncExp() {
    var show = expEl.value === 'Да';
    expWrap.hidden = !show;
    if (!show) {
      expTextEl.value = '';
      clearFieldError('expText');
    }
  }
  expEl.addEventListener('change', syncExp);

  rulesEl.addEventListener('change', function () {
    if (rulesEl.value === 'Нет') {
      setFieldError('rules', 'Без знания правил заявление не рассматривается. Ознакомьтесь с правилами и выберите «Да».');
    }
  });
  onlineEl.addEventListener('change', function () {
    if (onlineEl.value === 'Менее 3 часов') {
      setFieldError('online', 'Критерий отбора — стабильный ежедневный онлайн от трёх часов в день.');
    }
  });

  /* ------------------------- загрузка скриншотов ------------------------- */
  var uploads = {
    stats: {
      input: statsInput,
      root: $('#ldStatsUpload'),
      fileError: function () { setFieldError('stats', arguments[0]); }
    },
    book: {
      input: bookInput,
      root: $('#ldBookUpload'),
      fileError: function () { setFieldError('book', arguments[0]); }
    }
  };
  Object.keys(uploads).forEach(function (kind) {
    var st = uploads[kind];
    st.zone = $('.upload__zone', st.root);
    st.preview = $('.upload__preview', st.root);
    st.img = $('.upload__img', st.root);
    st.nameEl = $('.upload__name', st.root);
    st.sizeEl = $('.upload__size', st.root);
    st.status = $('[data-upload-status]', st.root.closest('.field'));
    st.removeBtn = $('[data-upload-remove]', st.root);

    st.input.addEventListener('change', function () {
      var file = st.input.files && st.input.files[0];
      if (file) handleFile(kind, file);
    });
    st.root.addEventListener('dragover', function (e) {
      e.preventDefault();
      st.root.classList.add('is-drag');
    });
    st.root.addEventListener('dragleave', function (e) {
      if (!st.root.contains(e.relatedTarget)) st.root.classList.remove('is-drag');
    });
    st.root.addEventListener('drop', function (e) {
      e.preventDefault();
      st.root.classList.remove('is-drag');
      var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleFile(kind, file);
    });
    st.removeBtn.addEventListener('click', function () { removeShot(kind); });
    st.zone.setAttribute('tabindex', '0');
    st.zone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        st.input.click();
      }
    });
  });

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        try {
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          if (!w || !h) throw new Error('bad-size');
          var maxSide = 1600;
          var scale = Math.min(1, maxSide / Math.max(w, h));
          var tw = Math.max(1, Math.round(w * scale));
          var th = Math.max(1, Math.round(h * scale));
          var canvas = document.createElement('canvas');
          var ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('no-canvas');
          var last = '';
          var qs = [0.72, 0.6, 0.48, 0.38];
          for (var round = 0; round < 6; round++) {
            canvas.width = tw;
            canvas.height = th;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, tw, th);
            ctx.drawImage(img, 0, 0, tw, th);
            for (var i = 0; i < qs.length; i++) {
              last = canvas.toDataURL('image/jpeg', qs[i]);
              if (last.length <= IMG_MAX_CHARS) break;
            }
            if (last.length <= IMG_MAX_CHARS) break;
            tw = Math.max(240, Math.round(tw * 0.78));
            th = Math.max(240, Math.round(th * 0.78));
          }
          if (last.length > 800000) {
            reject(new Error('Файл слишком большой даже после сжатия — выберите скриншот поменьше.'));
            return;
          }
          var b64 = last.slice(last.indexOf(',') + 1);
          resolve({
            dataUrl: last,
            bytes: Math.round(b64.length * 3 / 4),
            width: tw,
            height: th,
            chars: last.length
          });
        } catch (err) {
          reject(new Error('Не удалось обработать изображение. Попробуйте PNG или JPG.'));
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Не удалось открыть изображение. Убедитесь, что это PNG, JPG или WebP.'));
      };
      img.src = url;
    });
  }

  function renderShot(kind, fileName) {
    var st = uploads[kind];
    var shot = shots[kind];
    st.img.src = shot.dataUrl;
    st.img.alt = kind === 'stats' ? 'Скриншот игровой статистики (/stats)' : 'Скриншот трудовой книжки';
    st.nameEl.textContent = fileName || (kind === 'stats' ? 'stats.jpg' : 'trudovaya-knizhka.jpg');
    st.sizeEl.textContent = (shot.bytes / 1024).toFixed(0) + ' КБ · ' + shot.width + '×' + shot.height + ' px';
    st.zone.hidden = true;
    st.preview.hidden = false;
    st.root.classList.remove('is-drag');
    if (st.status) st.status.textContent = 'Готово к отправке';
  }

  function removeShot(kind) {
    var st = uploads[kind];
    shots[kind] = null;
    st.input.value = '';
    st.preview.hidden = true;
    st.zone.hidden = false;
    st.img.removeAttribute('src');
    st.root.classList.remove('is-drag', 'is-loading');
    if (st.status) st.status.textContent = '';
    clearFieldError(kind);
  }

  function handleFile(kind, file) {
    var st = uploads[kind];
    clearFieldError(kind);
    if (st.status) st.status.textContent = '';
    var looksImage = /^image\//i.test(file.type || '') || /\.(png|jpe?g|webp|bmp|gif)$/i.test(file.name || '');
    if (!looksImage) {
      st.fileError('Можно загрузить только изображение (PNG, JPG или WebP).');
      st.input.value = '';
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      st.fileError('Файл слишком большой — максимум 15 МБ. Выберите скриншот поменьше.');
      st.input.value = '';
      return;
    }
    pending[kind]++;
    st.root.classList.add('is-loading');
    if (st.status) st.status.textContent = 'Обработка изображения…';
    compressImage(file).then(function (res) {
      pending[kind]--;
      st.root.classList.remove('is-loading');
      if (pending[kind] > 0) return;
      shots[kind] = res;
      renderShot(kind, file.name);
      clearFieldError(kind);
    }, function (err) {
      pending[kind]--;
      st.root.classList.remove('is-loading');
      st.input.value = '';
      if (st.status) st.status.textContent = '';
      st.fileError(err && err.message ? err.message : 'Не удалось обработать изображение.');
    });
  }

  /* ------------------------- проверка формы ------------------------- */
  function validateForm() {
    var firstWrap = null;
    var ok = true;
    Object.keys(fields).forEach(function (key) {
      if (key === 'expText' && expEl.value !== 'Да') return;
      var f = fields[key];
      var msg = f.validate(f.el.value || '', f.el);
      setFieldError(key, msg);
      if (msg) {
        ok = false;
        if (!firstWrap) firstWrap = f.el.closest('.field');
      }
    });
    if (firstWrap) {
      firstWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var focusEl = firstWrap.querySelector('input:not([type="hidden"]):not([hidden]), select, textarea, .upload__zone');
      if (focusEl) {
        try { focusEl.focus({ preventScroll: true }); } catch (e) {}
      }
    }
    return ok;
  }

  /* ------------------------- локальный список заявлений ------------------------- */
  function loadApplications() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveApplications(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 30))); }
    catch (e) { showToast('Не удалось сохранить заявление в браузере (хранилище недоступно).'); }
  }
  function generateId() {
    var year = new Date().getFullYear();
    var list = loadApplications();
    var id = '';
    for (var tries = 0; tries < 40; tries++) {
      id = 'ЛД-' + year + '-' + Math.floor(1000 + Math.random() * 9000);
      var exists = list.some(function (a) { return a.id === id; });
      if (!exists) break;
    }
    return id;
  }

  function priceLine(app) {
    return 'Лидер МВД · ' + (app.name || '') + ' · ' + (app.nickname || '');
  }

  function buildReportText(app) {
    var exp = app.leaderExperience || 'Нет';
    if (app.leaderExperienceText) exp += ' — ' + app.leaderExperienceText;
    return [
      'ЗАЯВЛЕНИЕ НА ЛИДЕРСКИЙ ПОСТ МВД',
      'Министерство внутренних дел · Ролевой проект «Лайв Раша»',
      '============================================',
      'Номер заявления: ' + app.id,
      'Дата подачи: ' + formatDate(app.date),
      '',
      '1. Ваше имя: ' + (app.name || ''),
      '2. Ваш игровой nickname: ' + (app.nickname || ''),
      '3. Расскажите о себе:',
      app.about || '',
      '',
      '4. Ваши улучшения для фракции:',
      app.improvements || '',
      '',
      '5. Ознакомлены ли вы с правилами?: ' + (app.rulesAck || 'Да'),
      '6. Имеется ли у вас опыт на лидерском посту?: ' + exp,
      '7. Ваш дневной онлайн?: ' + (app.online || ''),
      '8. Скриншот игровой статистики (/stats): ' + blobUrl(app.statsKey),
      '9. Ваш VK: ' + (app.vk || ''),
      '10. Ваша Трудовая Книжка: ' + blobUrl(app.bookKey),
      '',
      '============================================',
      'Сайт является вымышленным игровым ресурсом ролевого проекта Live Russia.'
    ].join('\r\n');
  }

  function downloadApplication(app) {
    var blob = new Blob(['\ufeff' + buildReportText(app)], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'zayavlenie-' + String(app.id || 'ld').replace(/[^A-Za-z0-9А-Яа-яЁё\-_]/g, '') + '.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  var myApps = $('#myLeaderApps');
  var myAppsList = $('#myLeaderAppsList');
  function renderApplications() {
    var list = loadApplications();
    if (!myApps) return;
    if (!list.length) {
      myApps.hidden = true;
      if (myAppsList) myAppsList.innerHTML = '';
      return;
    }
    myApps.hidden = false;
    myAppsList.innerHTML = list.map(function (a, idx) {
      return '' +
        '<li class="my-app">' +
          '<span class="my-app__info">' +
            '<span class="my-app__id">' + escapeHtml(a.id) + '</span>' +
            '<span class="my-app__meta">' + escapeHtml(priceLine(a)) + ' · ' + escapeHtml(formatDate(a.date)) + '</span>' +
          '</span>' +
          '<button class="icon-btn" type="button" data-download-leader="' + idx + '" aria-label="Скачать заявление" title="Скачать заявление">' + iconSvg('download') + '</button>' +
          '<button class="icon-btn icon-btn--danger" type="button" data-remove-leader="' + idx + '" aria-label="Удалить заявление" title="Удалить заявление">' + iconSvg('close') + '</button>' +
        '</li>';
    }).join('');
  }
  if (myAppsList) {
    myAppsList.addEventListener('click', function (e) {
      var dl = e.target.closest('[data-download-leader]');
      if (dl) {
        var list = loadApplications();
        var app = list[Number(dl.getAttribute('data-download-leader'))];
        if (app) downloadApplication(app);
        return;
      }
      var rm = e.target.closest('[data-remove-leader]');
      if (rm) {
        var list2 = loadApplications();
        var idx = Number(rm.getAttribute('data-remove-leader'));
        if (list2[idx]) {
          list2.splice(idx, 1);
          saveApplications(list2);
          renderApplications();
          showToast('Заявление удалено из списка.');
        }
      }
    });
  }
  var clearBtn = $('#clearLeaderApps');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (!loadApplications().length) return;
      saveApplications([]);
      renderApplications();
      showToast('Список заявлений очищен.');
    });
  }

  /* ------------------------- отправка ------------------------- */
  var currentApp = null;

  function buildApp(payload, id, date, sent) {
    return {
      id: id,
      date: date || new Date().toISOString(),
      type: 'mvd_leader',
      faction: 'МВД',
      position: 'Лидер МВД',
      name: payload.name,
      nickname: payload.nickname,
      about: payload.about,
      improvements: payload.improvements,
      rulesAck: payload.rulesAck,
      leaderExperience: payload.leaderExperience,
      leaderExperienceText: payload.leaderExperienceText,
      online: payload.online,
      vk: payload.vk,
      statsKey: payload.statsKey,
      bookKey: payload.bookKey,
      status: 'new',
      sent: sent !== false
    };
  }

  function saveToCloud(payload) {
    var app = buildApp(payload, generateId(), new Date().toISOString(), true);
    if (!window.FSBCloud || !window.FSBCloud.upsert) {
      app.sent = false;
      return Promise.resolve(app);
    }
    return window.FSBCloud.upsert('leaders', app, 'id').then(function (res) {
      app.sent = !!(res && res.ok);
      return app;
    }, function () {
      app.sent = false;
      return app;
    });
  }

  function sendPayload(payload) {
    return fetch('api/leader-apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store'
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (e) {}
        return { status: r.status, json: j };
      });
    }).then(function (res) {
      if (res.json && res.json.ok) {
        return buildApp(payload, res.json.id, res.json.date, true);
      }
      if (res.json && res.json.error) {
        throw new Error(res.json.error);
      }
      /* ответ не JSON — статическая версия (GitHub Pages) */
      return saveToCloud(payload);
    }, function () {
      /* сеть/сервер недоступны — статическая версия */
      return saveToCloud(payload);
    });
  }

  function finish(app) {
    currentApp = app;
    var list = loadApplications();
    list.unshift(app);
    saveApplications(list);
    var textEl = $('#leaderSuccessText');
    if (app.sent === false) {
      if (textEl) textEl.textContent = 'сохранено в этом браузере, но не отправлено в общую базу — проверьте интернет и попробуйте подать снова или напишите куратору во ВКонтакте.';
    } else {
      if (textEl) textEl.textContent = 'принято. Куратор и руководство МВД рассмотрят его и свяжутся с вами во ВКонтакте.';
    }
    $('#leaderSuccessId').textContent = app.id;
    $('#leaderSuccessName').textContent = app.nickname;
    $('#leaderSuccessDate').textContent = formatDate(app.date);
    form.hidden = true;
    success.hidden = false;
    renderApplications();
    success.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast(app.sent === false
      ? 'Заявление сохранено только в этом браузере — нет связи с общей базой.'
      : 'Заявление ' + app.id + ' отправлено!');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submitting) return;
    if (pending.stats || pending.book) {
      showToast('Дождитесь окончания обработки скриншотов.');
      return;
    }
    if (!shots.stats || !shots.book) {
      validateForm();
      showToast('Прикрепите оба скриншота: статистику (/stats) и трудовую книжку.');
      return;
    }
    if (!validateForm()) {
      showToast('Проверьте выделенные поля формы.');
      return;
    }
    var onlineVal = onlineEl.value;
    var payload = {
      name: nameEl.value.trim(),
      nickname: nickEl.value.trim(),
      about: aboutEl.value.trim(),
      improvements: improvementsEl.value.trim(),
      rulesAck: 'Да',
      leaderExperience: expEl.value,
      leaderExperienceText: expEl.value === 'Да' ? expTextEl.value.trim() : '',
      online: onlineVal,
      vk: vkEl.value.trim(),
      statsKey: '',
      bookKey: ''
    };
    var token = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    payload.statsKey = 'svo_ld_' + token + '_stats';
    payload.bookKey = 'svo_ld_' + token + '_book';

    var origHtml = submitBtn.innerHTML;
    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Загрузка скриншотов…';

    var cloud = window.FSBCloud;
    if (!cloud || !cloud.putBlob) {
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
      showToast('Не удалось загрузить модуль облачного хранилища.');
      return;
    }
    var stStats = uploads.stats.status;
    var stBook = uploads.book.status;
    if (stStats) stStats.textContent = 'Загрузка…';
    if (stBook) stBook.textContent = 'Загрузка…';

    Promise.all([
      cloud.putBlob(payload.statsKey, shots.stats.dataUrl),
      cloud.putBlob(payload.bookKey, shots.book.dataUrl)
    ]).then(function (res) {
      if (!res[0] || !res[1]) {
        if (!res[0]) setFieldError('stats', 'Не удалось загрузить скриншот на сервер. Проверьте интернет и попробуйте снова.');
        if (!res[1]) setFieldError('book', 'Не удалось загрузить скриншот на сервер. Проверьте интернет и попробуйте снова.');
        throw new Error('upload-failed');
      }
      if (stStats) stStats.textContent = 'Скриншот загружен';
      if (stBook) stBook.textContent = 'Скриншот загружен';
      submitBtn.textContent = 'Отправка…';
      return sendPayload(payload);
    }).then(function (app) {
      if (app) finish(app);
    }).catch(function (err) {
      if (stStats && stStats.textContent === 'Загрузка…') stStats.textContent = '';
      if (stBook && stBook.textContent === 'Загрузка…') stBook.textContent = '';
      var msg = err && err.message ? err.message : 'Не удалось отправить заявление. Попробуйте ещё раз.';
      if (msg === 'upload-failed') msg = 'Не удалось загрузить скриншоты. Проверьте соединение и попробуйте снова.';
      showToast(msg);
    }).then(function () {
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    });
  });

  function resetForm() {
    form.reset();
    shots.stats = null;
    shots.book = null;
    Object.keys(uploads).forEach(function (kind) { removeShot(kind); });
    syncExp();
    if (aboutEl && aboutEl._svoCounterUpdate) aboutEl._svoCounterUpdate();
    if (improvementsEl && improvementsEl._svoCounterUpdate) improvementsEl._svoCounterUpdate();
    Object.keys(fields).forEach(function (key) { clearFieldError(key); });
    success.hidden = true;
    form.hidden = false;
    currentApp = null;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (nameEl) nameEl.focus({ preventScroll: true });
  }

  $('#downloadLeaderApp').addEventListener('click', function () {
    if (currentApp) downloadApplication(currentApp);
  });
  $('#newLeaderApp').addEventListener('click', resetForm);

  /* автоподстановка ника из аккаунта */
  if (window.FSBAuth) {
    window.FSBAuth.onChange(function (user) {
      if (user && nickEl && !nickEl.value.trim()) nickEl.value = user.username;
    });
  }

  renderApplications();
})();
