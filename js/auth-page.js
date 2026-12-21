/* Страницы входа и регистрации (forum-стиль Live Russia) */
(function () {
  'use strict';

  var page = document.body.getAttribute('data-auth-page');
  var msgBox = document.getElementById('authMsg');
  var forms = document.querySelectorAll('.auth-form');

  function showMsg(text, kind) {
    if (!msgBox) return;
    msgBox.hidden = false;
    msgBox.className = 'auth-msg' + (kind ? ' auth-msg--' + kind : '');
    msgBox.textContent = text;
  }

  function hideMsg() {
    if (msgBox) { msgBox.hidden = true; msgBox.textContent = ''; }
  }

  function setBusy(btn, busy, text) {
    if (!btn) return;
    if (busy) {
      btn.setAttribute('data-label', btn.innerHTML);
      btn.disabled = true;
      btn.textContent = text || 'Подождите…';
    } else {
      btn.disabled = false;
      if (btn.getAttribute('data-label')) btn.innerHTML = btn.getAttribute('data-label');
    }
  }

  function markInvalid(input, message) {
    var field = input.closest('.auth-field');
    if (field) field.classList.toggle('is-invalid', !!message);
    var err = field ? field.querySelector('.auth-field__error') : null;
    if (err) err.textContent = message || '';
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function clearErrors(form) {
    Array.prototype.forEach.call(form.querySelectorAll('.auth-field'), function (f) {
      f.classList.remove('is-invalid');
      var e = f.querySelector('.auth-field__error');
      if (e) e.textContent = '';
    });
    Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (el) {
      el.removeAttribute('aria-invalid');
    });
  }

  function loggedInBlock(user) {
    var box = document.getElementById('authLogged');
    if (!box) return;
    var nameEl = box.querySelector('[data-auth-name]');
    if (nameEl) nameEl.textContent = user.username;
    box.hidden = false;
    Array.prototype.forEach.call(document.querySelectorAll('.auth-form'), function (f) { f.hidden = true; });
    var switchNote = document.querySelector('.auth-switch');
    if (switchNote) switchNote.hidden = true;
  }

  function showForms() {
    var box = document.getElementById('authLogged');
    if (box) box.hidden = true;
    Array.prototype.forEach.call(document.querySelectorAll('.auth-form'), function (f) { f.hidden = false; });
    var switchNote = document.querySelector('.auth-switch');
    if (switchNote) switchNote.hidden = false;
  }

  /* ------------------------- проверка полей ------------------------- */
  var USER_RE = /^[A-Za-zА-Яа-яЁё0-9_\-]{3,24}$/;
  var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  function validateLogin(form) {
    var ok = true;
    var login = form.querySelector('#fLogin');
    var pass = form.querySelector('#fPassword');
    if (!login.value.trim()) { markInvalid(login, 'Введите имя пользователя или e-mail.'); ok = false; }
    if (!pass.value) { markInvalid(pass, 'Введите пароль.'); ok = false; }
    return ok;
  }

  function validateRegister(form) {
    var ok = true;
    var user = form.querySelector('#fUsername');
    var email = form.querySelector('#fEmail');
    var p1 = form.querySelector('#fRegPassword');
    var p2 = form.querySelector('#fRegPassword2');
    var rules = form.querySelector('#fRules');

    if (!USER_RE.test(user.value.trim())) {
      markInvalid(user, '3–24 символа: буквы, цифры, дефис и подчёркивание, без пробелов.');
      ok = false;
    }
    if (!EMAIL_RE.test(email.value.trim())) {
      markInvalid(email, 'Укажите корректный e-mail.');
      ok = false;
    }
    if (p1.value.length < 6) {
      markInvalid(p1, 'Пароль должен быть не короче 6 символов.');
      ok = false;
    }
    if (p1.value !== p2.value) {
      markInvalid(p2, 'Пароли не совпадают.');
      ok = false;
    }
    if (!rules.checked) {
      markInvalid(rules, 'Нужно согласие с правилами форума и проекта.');
      ok = false;
    }
    return ok;
  }

  /* ------------------------- отправка форм ------------------------- */
  var loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      hideMsg();
      clearErrors(loginForm);
      if (!validateLogin(loginForm)) return;
      var btn = loginForm.querySelector('button[type="submit"]');
      setBusy(btn, true, 'Вход…');
      window.FSBAuth.login({
        login: document.getElementById('fLogin').value.trim(),
        password: document.getElementById('fPassword').value,
        remember: document.getElementById('fRemember').checked
      }).then(function (user) {
        showMsg('Вы вошли как ' + user.username + '. Переходим на главную…', 'ok');
        setTimeout(function () { location.href = 'index.html'; }, 700);
      }).catch(function (err) {
        setBusy(btn, false);
        showMsg((err && err.message) || 'Не удалось войти. Попробуйте ещё раз.', 'error');
      });
    });
  }

  var registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', function (e) {
      e.preventDefault();
      hideMsg();
      clearErrors(registerForm);
      if (!validateRegister(registerForm)) return;
      var btn = registerForm.querySelector('button[type="submit"]');
      setBusy(btn, true, 'Регистрация…');
      window.FSBAuth.register({
        username: document.getElementById('fUsername').value.trim(),
        email: document.getElementById('fEmail').value.trim(),
        password: document.getElementById('fRegPassword').value
      }).then(function (user) {
        showMsg('Аккаунт ' + user.username + ' создан! Переходим на главную…', 'ok');
        setTimeout(function () { location.href = 'index.html'; }, 800);
      }).catch(function (err) {
        setBusy(btn, false);
        showMsg((err && err.message) || 'Не удалось зарегистрироваться. Попробуйте ещё раз.', 'error');
      });
    });
  }

  /* ------------------------- состояние «уже вошёл» ------------------------- */
  function refresh() {
    var user = window.FSBAuth.current();
    if (user && (loginForm || registerForm)) loggedInBlock(user);
    else showForms();
  }

  window.FSBAuth.init().then(function () {
    refresh();
    var note = document.getElementById('authModeNote');
    if (note && window.FSBAuth.isStatic()) {
      note.textContent = 'Публичная версия (GitHub Pages): аккаунт и вход сохраняются в этом браузере. На локальном сервере (start.bat) аккаунты хранятся в users.json.';
    }
  });
  document.addEventListener('fsb:auth', refresh);
  document.addEventListener('fsb:auth-logout', function () {
    showForms();
    hideMsg();
  });

  /* «Забыли пароль?» */
  Array.prototype.forEach.call(document.querySelectorAll('[data-forgot]'), function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      showMsg('Восстановление пароля как на форуме Live Russia: обратитесь к офицеру академии во ВКонтакте или создайте новый аккаунт.', 'info');
    });
  });

  /* Показать / скрыть пароль (глаз) */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-toggle-pass]');
    if (!btn) return;
    var input = document.getElementById(btn.getAttribute('data-toggle-pass'));
    if (!input) return;
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.classList.toggle('is-on', show);
    var label = show ? 'Скрыть пароль' : 'Показать пароль';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  });
})();
