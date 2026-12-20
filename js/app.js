/* ==========================================================================
   ТУ ФСБ России по Нижегородской области · Live Russia — логика сайта
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------------
     Данные подразделений
     ------------------------------------------------------------------------ */
  var DIVISIONS = [
    {
      id: 'tu',
      name: 'Территориальный отдел',
      full: 'Дежурные смены и охрана объектов',
      icon: 'shield',
      color: '#d6b36a',
      motto: 'Порядок — в каждом районе',
      short: 'Основное подразделение управления: дежурные смены, охрана объектов и работа с обращениями граждан на всей территории региона.',
      desc: 'Территориальный отдел — фундамент ТУ ФСБ России по Нижегородской области. Сотрудники обеспечивают постоянное присутствие службы в городах и районах карты, первыми прибывают на вызовы, охраняют стратегические объекты и координируют действия других ведомств.',
      tasks: [
        'Патрулирование улиц и охрана объектов',
        'Координация дежурных смен и постов',
        'Первичный приём обращений и заявлений',
        'Взаимодействие с полицией и администрацией проекта'
      ],
      requirements: [
        'Возраст от 16 лет',
        'Стабильный онлайн не менее 2 часов в день',
        'Знание правил проекта и адекватное поведение в чате',
        'Отсутствие действующих наказаний'
      ],
      structure: ['Дежурная часть', 'Отдел охраны объектов', 'Отдел по работе с обращениями'],
      tags: ['Дежурная часть', 'Охрана объектов', 'Патрули']
    },
    {
      id: 'usb',
      name: 'УСБ',
      full: 'Управление собственной безопасности',
      icon: 'eye',
      color: '#e06a6a',
      motto: 'Чистота рядов — основа доверия',
      short: 'Следит за соблюдением регламентов внутри службы, проводит внутренние проверки и рассматривает жалобы на сотрудников.',
      desc: 'Управление собственной безопасности отвечает за то, чтобы доверие к ФСБ оставалось безусловным. УСБ проверяет соблюдение устава, рассматривает жалобы на действия личного состава и проводит служебные расследования.',
      tasks: [
        'Внутренние проверки сотрудников и подразделений',
        'Контроль соблюдения устава и регламентов',
        'Рассмотрение жалоб и обращений граждан',
        'Профилактика нарушений и конфликта интересов'
      ],
      requirements: [
        'Возраст от 16 лет',
        'Опыт службы в структурах проекта от 2 недель',
        'Беспристрастность и стрессоустойчивость',
        'Чистая репутация и отсутствие взысканий'
      ],
      structure: ['Инспекторский отдел', 'Отдел внутренних расследований', 'Аналитическая группа'],
      tags: ['Проверки', 'Жалобы', 'Устав']
    },
    {
      id: 'm',
      name: 'Управление «М»',
      full: 'Контрразведывательное обеспечение',
      icon: 'radar',
      color: '#6aa7ff',
      motto: 'Видеть то, что скрыто',
      short: 'Защищает проект от утечек и внешнего влияния: проверяет кандидатов, выявляет агентуру и обеспечивает информационную безопасность.',
      desc: 'Управление «М» работает на опережение. Сотрудники проверяют кандидатов на службу, контролируют доступ к служебной информации, выявляют утечки и попытки внедрения со стороны враждебных структур.',
      tasks: [
        'Проверка кандидатов и действующих сотрудников',
        'Выявление утечек служебной информации',
        'Защита закрытых каналов и документов',
        'Анализ рисков и работа с инсайдерами'
      ],
      requirements: [
        'Возраст от 16 лет',
        'Внимательность и аналитическое мышление',
        'Опыт в ОРУ или СУ приветствуется',
        'Готовность соблюдать конфиденциальность'
      ],
      structure: ['Отдел проверки кандидатов', 'Отдел информационной безопасности', 'Аналитический центр'],
      tags: ['Контрразведка', 'Проверка', 'Безопасность данных']
    },
    {
      id: 'su',
      name: 'СУ ФСБ',
      full: 'Следственное управление',
      icon: 'scales',
      color: '#b28cff',
      motto: 'Каждое дело — до суда',
      short: 'Проводит расследования, собирает доказательства и передаёт материалы в суд. Здесь начинается любое громкое дело.',
      desc: 'Следственное управление превращает хаос фактов в безупречные материалы для суда. Следователи проводят доследственные проверки, ведут уголовные дела и представляют интересы службы в судебных заседаниях.',
      tasks: [
        'Доследственные проверки по заявлениям',
        'Ведение уголовных дел и допросы',
        'Сбор и оформление доказательств',
        'Подготовка материалов и представительство в суде'
      ],
      requirements: [
        'Возраст от 16 лет',
        'Грамотная устная и письменная речь',
        'Знание УК и УПК Live Russia',
        'Усидчивость и внимание к деталям'
      ],
      structure: ['Отдел дознания', 'Следственный отдел', 'Отдел судебного сопровождения'],
      tags: ['Расследования', 'Уголовные дела', 'Суд']
    },
    {
      id: 'oru',
      name: 'ОРУ',
      full: 'Оперативно-розыскное управление',
      icon: 'target',
      color: '#5fd0c0',
      motto: 'Найти, опередить, обезвредить',
      short: 'Оперативная работа: розыск, наблюдение, задержание подозреваемых и пресечение преступлений на ранней стадии.',
      desc: 'ОРУ — глаза и руки службы в поле. Оперативники ведут розыск, организуют наблюдение, работают с информаторами (в рамках ролевой игры) и задерживают подозреваемых до передачи материалов следователям.',
      tasks: [
        'Оперативный розыск и установление лиц',
        'Наружное наблюдение и сбор информации',
        'Задержание подозреваемых',
        'Работа с агентурой в рамках RP'
      ],
      requirements: [
        'Возраст от 16 лет',
        'Опыт службы от 1 недели',
        'Хладнокровие и умение работать в команде',
        'Навыки ведения допроса в RP'
      ],
      structure: ['Отдел розыска', 'Отдел наблюдения', 'Группа задержания'],
      tags: ['Розыск', 'Наблюдение', 'Задержания']
    },
    {
      id: 'a',
      name: 'ЦСН «А»',
      full: 'Центр специального назначения',
      icon: 'star',
      color: '#f08a4b',
      motto: 'Выше. Быстрее. Точнее',
      short: 'Элита службы: штурмовые операции, освобождение заложников и силовая поддержка самых сложных мероприятий.',
      desc: 'Центр специального назначения «А» — подразделение быстрого реагирования, которое подключается там, где обычных сил недостаточно. Штурм, освобождение заложников, охрана первых лиц и поддержка операций ОРУ.',
      tasks: [
        'Штурмовые операции и зачистка зданий',
        'Освобождение заложников',
        'Силовая поддержка ОРУ и СУ',
        'Охрана руководителей и особо важных лиц'
      ],
      requirements: [
        'Возраст от 16 лет',
        'Опыт службы от 2 недель',
        'Отличные навыки стрельбы и тактики',
        'Железная дисциплина и готовность к вызову в любое время'
      ],
      structure: ['Штурмовая группа', 'Группа снайперов', 'Группа поддержки'],
      tags: ['Штурм', 'Спецоперации', 'Быстрое реагирование']
    }
  ];

  var ACADEMY_UNIT = {
    id: 'academy',
    name: 'Академия ФСБ',
    full: 'Учебное заведение · Нижегородская область',
    icon: 'academy',
    color: '#7fb3ff'
  };

  var UNITS = DIVISIONS.concat([ACADEMY_UNIT]);

  /* Правовая основа для окна подразделения (id из js/laws.js) */
  var DIVISION_LAWS = {
    tu: ['fsb', 'security-system', 'zones'],
    usb: ['fsb', 'security-system'],
    m: ['fsb', 'ord', 'state-secret'],
    su: ['fsb', 'constitution', 'investigation'],
    oru: ['ord', 'fsb'],
    a: ['terrorism', 'fsb', 'zones']
  };

  function divisionById(id) {
    for (var i = 0; i < UNITS.length; i++) {
      if (UNITS[i].id === id) return UNITS[i];
    }
    return null;
  }

  function iconSvg(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ------------------------------------------------------------------------
     Законы (данные из js/laws.js, сгенерированы из тем форума)
     ------------------------------------------------------------------------ */
  var LAWS = Array.isArray(window.FSB_LAWS) ? window.FSB_LAWS : [];
  var LAW_CATEGORY_ORDER = ['Постановления', 'О ФСБ', 'О безопасности', 'Основные', 'Кодексы', 'Взаимодействие'];

  function lawById(id) {
    for (var i = 0; i < LAWS.length; i++) {
      if (LAWS[i].id === id) return LAWS[i];
    }
    return null;
  }

  function htmlToText(htmlStr) {
    var tmp = document.createElement('div');
    tmp.innerHTML = String(htmlStr).replace(/<\/(p|h3|h4|div|li)>/g, '$&\n');
    return (tmp.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  LAWS.forEach(function (law) {
    law._plain = htmlToText(law.html);
    law._search = [law.title, law.shortTitle, law.description, law.tags.join(' '), law.category, law._plain]
      .join(' ').toLowerCase();
  });

  /* ------------------------------------------------------------------------
     Видео-экзамены Академии ФСБ
     Чтобы добавить запись, вставьте ссылку YouTube / RuTube / Vimeo или .mp4
     в поле video нужного экзамена.
     ------------------------------------------------------------------------ */
  var ACADEMY_EXAMS = [
    {
      id: 'law', num: '01', title: 'Правовая подготовка', tag: 'Теория · билет', duration: '5–7 минут',
      video: 'assets/video/exam-01-v2.mp4', poster: 'assets/video/exam-01-v2.jpg',
      desc: 'Кандидат отвечает на вопросы билета по Конституции, ФЗ «О ФСБ», ФЗ об ОРД, гостайне и КоАП. Ответы должны опираться на конкретные статьи, а не на общие слова.',
      tasks: [
        'Назвать основные задачи ФСБ по ст. 1.2 ФЗ «О ФСБ»',
        'Перечислить принципы деятельности сотрудников (ст. 3)',
        'Объяснить, когда допускается проверка документов (ст. 11)',
        'Назвать степени секретности по ФЗ «О государственной тайне»',
        'Различить зелёную, жёлтую и красную зоны'
      ],
      ticket: [
        { q: 'Какие основные задачи стоят перед ФСБ?', a: 'Защита государства от внутренних и внешних угроз; выявление и пресечение деятельности преступных организаций; противодействие терроризму; контрразведка; борьба с организованной преступностью; сохранность гостайны; выявление коррупции; информационная безопасность (ст. 1.2 ФЗ «О ФСБ»).' },
        { q: 'Какие принципы деятельности ФСБ закреплены в законе?', a: 'Законность, уважение прав и свобод граждан, гуманизм, единоначалие, служебная дисциплина, сохранение государственной и служебной тайны, соразмерность мер и ответственность за превышение полномочий (ст. 3).' },
        { q: 'Когда сотрудник вправе проверить документы?', a: 'Если есть основания полагать, что гражданин совершил преступление, находится в розыске, связан с террористической или преступной деятельностью либо находится на охраняемом объекте без законных оснований (ст. 11).' },
        { q: 'Какие грифы секретности предусмотрены?', a: '«Особая важность», «совершенно секретно» и «секретно». Гриф указывается на носителе сведений и в сопроводительной документации (ФЗ «О государственной тайне», ст. 4–5).' },
        { q: 'Что такое зелёная, жёлтая и красная зоны?', a: 'Зелёная — обычный режим безопасности; жёлтая — повышенный; красная — особый режим. Полномочия служб в каждой зоне определяет ФЗ «О территориях и зонах безопасности».' }
      ],
      criteria: [
        'Верно раскрыто не менее 4 из 5 вопросов',
        'В ответе есть ссылка на статью или закон',
        'Речь уверенная, без подсказок и чтения с листа',
        'Видео без монтажа, ник и HUD видны'
      ]
    },
    {
      id: 'detention', num: '02', title: 'Задержание и обыск', tag: 'Практика · RP', duration: '5–7 минут',
      video: 'assets/video/exam-02-v2.mp4', poster: 'assets/video/exam-02-v2.jpg',
      desc: 'Покажите полную цепочку задержания по уставу: представление, проверка документов, задержание, разъяснение прав, наружный досмотр, изъятие и доклад.',
      tasks: [
        'Представиться и показать удостоверение',
        'Объяснить причину задержания и разъяснить права',
        'Надеть наручники и провести наружный досмотр',
        'Оформить изъятие и доложить по рации',
        'Соблюдать субординацию и вежливый тон'
      ],
      ticket: [
        { q: 'С чего начинается любое задержание?', a: 'С представления: сотрудник называет должность, звание, фамилию и предъявляет удостоверение. Затем объявляет причину задержания и разъясняет права.' },
        { q: 'Можно ли описывать действия задержанного в /do?', a: 'Нет. В /do описывается только обстановка и результат собственных действий. Действия другого игрока — через его отыгровку (/me, /try).' },
        { q: 'Что обязательно фиксируется при изъятии?', a: 'Перечень изъятых предметов и опись. Изъятое упаковывается, а факт изъятия отражается в докладе и протоколе.' }
      ],
      criteria: [
        'Соблюдена последовательность действий',
        'Нет принуждения другого игрока в /do',
        'Права задержанного разъяснены полностью',
        'Доклад содержит ник, основание и место'
      ]
    },
    {
      id: 'shooting', num: '03', title: 'Огневая и тактическая подготовка', tag: 'Практика · стрельба', duration: '3–5 минут',
      video: 'assets/video/exam-03-v2.mp4', poster: 'assets/video/exam-03-v2.jpg',
      desc: 'Покажите навыки владения оружием и работы в группе: стрельбу по мишеням, смену позиции, перезарядку и использование укрытий.',
      tasks: [
        'Продемонстрировать безопасное обращение с оружием',
        'Поражение мишеней на дистанции (норматив академии)',
        'Перезарядка и смена позиции под прикрытием',
        'Работа в паре: прикрытие и команды',
        'Соблюдение правил стрельбы и техники безопасности'
      ],
      ticket: [
        { q: 'Какие правила обращения с оружием действуют в городе?', a: 'Оружие не направляется на людей без законных оснований, палец не лежит на спусковом крючке, предохранитель включён до момента применения.' },
        { q: 'Когда сотрудник вправе применить оружие?', a: 'В случаях, прямо предусмотренных законом: для защиты жизни и здоровья граждан или сотрудника при непосредственной угрозе, задержания лица, оказывающего вооружённое сопротивление, и в иных случаях по ФЗ «О ФСБ».' }
      ],
      criteria: [
        'Норматив по мишеням выполнен',
        'Нет нарушений техники безопасности',
        'Команды в группе подаются чётко',
        'Оружие применяется только по правилам'
      ]
    },
    {
      id: 'final', num: '04', title: 'Итоговый видео-отчёт', tag: 'Выпускной экзамен', duration: '5–7 минут',
      video: 'assets/video/exam-04-v2.mp4', poster: 'assets/video/exam-04-v2.jpg',
      desc: 'Финальная запись после стажировки: кандидат разбирает одну RP-ситуацию, показывает знание устава и делает выводы по итогам курса.',
      tasks: [
        'Коротко рассказать о себе и выбранном подразделении',
        'Разобрать одну ситуацию: задержание, обыск или оцепление',
        'Показать, где в законах закреплены действия сотрудника',
        'Ответить на дополнительные вопросы офицера',
        'Сделать вывод: что получилось и что нужно улучшить'
      ],
      ticket: [
        { q: 'Какие документы регулируют службу ФСБ на проекте?', a: 'Конституция РФ, ФЗ «О ФСБ», ФЗ «О единой системе органов безопасности», ФЗ об ОРД, ФЗ «О государственной тайне», ФЗ №35, ФЗ «О территориях и зонах безопасности», КоАП и ФЗ «О полиции» в части взаимодействия.' },
        { q: 'Что делать, если приказ руководителя противоречит закону?', a: 'Сотрудник не вправе исполнять заведомо незаконный приказ. Следует доложить о нарушении вышестоящему руководству или в УСБ (ст. 39 ФЗ «О ФСБ»).' }
      ],
      criteria: [
        'Все этапы аттестации сданы',
        'Ответы подкреплены ссылками на законы',
        'Отыгровка чистая, без NonRP-ошибок',
        'Офицер академии выставил «зачёт»'
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     Видео-экзамены: вкладки этапов и панель с видео, билетом и критериями
     ------------------------------------------------------------------------ */
  var examTabsEl = $('#examTabs');
  var examViewerEl = $('#examViewer');
  var examState = { active: 0 };

  function isVideoEmbed(url) {
    return /youtube\.com|youtu\.be|rutube\.ru|vk\.com\/video|vimeo\.com/i.test(url);
  }

  function examVideoHtml(exam) {
    if (!exam.video) {
      return '<div class="video-frame">' +
        '<div class="video-frame__placeholder">' +
          '<span class="video-frame__play">' + iconSvg('play') + '</span>' +
          '<span class="video-frame__label">Видео готовится</span>' +
          '<span class="video-frame__hint">Видео-инструкция для этого этапа ещё не загружена.</span>' +
        '</div>' +
      '</div>';
    }
    if (isVideoEmbed(exam.video)) {
      return '<div class="video-frame">' +
        '<iframe src="' + escapeHtml(exam.video) + '" title="' + escapeHtml(exam.title) + '" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>' +
      '</div>';
    }
    return '<div class="video-frame">' +
      '<video controls playsinline webkit-playsinline preload="metadata" poster="' + escapeHtml(exam.poster || '') + '">' +
        '<source src="' + escapeHtml(exam.video) + '" type="video/mp4">' +
        'Ваш браузер не поддерживает видео. <a href="' + escapeHtml(exam.video) + '" download>Скачать видео</a>.' +
      '</video>' +
      '<span class="video-frame__badge">Видео-инструкция</span>' +
    '</div>';
  }

  function renderExamViewer() {
    if (!examViewerEl) return;
    var exam = ACADEMY_EXAMS[examState.active] || ACADEMY_EXAMS[0];
    var ticket = (exam.ticket || []).map(function (item) {
      return '<details><summary>' + escapeHtml(item.q) + '</summary><p>' + escapeHtml(item.a) + '</p></details>';
    }).join('');
    var tasks = (exam.tasks || []).map(function (t) { return '<li>' + escapeHtml(t) + '</li>'; }).join('');
    var criteria = (exam.criteria || []).map(function (t) { return '<li>' + escapeHtml(t) + '</li>'; }).join('');

    examViewerEl.innerHTML =
      '<div class="exam-panel">' +
        '<div class="exam-panel__head">' +
          '<div>' +
            '<p class="exam-panel__eyebrow">Этап ' + escapeHtml(exam.num) + ' · Аттестация</p>' +
            '<h4 class="exam-panel__title">' + escapeHtml(exam.title) + '</h4>' +
          '</div>' +
          '<div class="exam-panel__meta">' +
            '<span>' + escapeHtml(exam.tag) + '</span>' +
            '<span>' + escapeHtml(exam.duration) + '</span>' +
            '<span>Билет: ' + (exam.ticket ? exam.ticket.length : 0) + ' вопр.</span>' +
          '</div>' +
        '</div>' +
        '<p class="exam-panel__desc">' + escapeHtml(exam.desc) + '</p>' +
        examVideoHtml(exam) +
        '<p class="video-caption">Видео-инструкция к этапу. Экзамен принимается по вашей записи: выполните задания билета на видео длительностью 3–7 минут, покажите ник и HUD и отправьте ссылку офицеру академии.</p>' +
        '<div class="exam-panel__grid">' +
          '<div><h4>Что показать на видео</h4><ul>' + tasks + '</ul></div>' +
          '<div class="ticket"><h4>Билет</h4>' + ticket + '</div>' +
        '</div>' +
        '<div class="exam-panel__grid">' +
          '<div><h4>Критерии зачёта</h4><ul>' + criteria + '</ul></div>' +
          '<div><h4>Как сдать</h4><ul>' +
            '<li>Запишите экран 3–7 минут без монтажа и склеек.</li>' +
            '<li>В кадре видны игровой ник и HUD.</li>' +
            '<li>Ответьте на вопросы билета и прокомментируйте RP-действия голосом.</li>' +
            '<li>Отправьте ссылку (YouTube, RuTube, облако) офицеру академии в Discord.</li>' +
          '</ul></div>' +
        '</div>' +
      '</div>';
  }

  function renderExamTabs() {
    if (!examTabsEl) return;
    examTabsEl.innerHTML = ACADEMY_EXAMS.map(function (exam, i) {
      var active = i === examState.active;
      return '<button class="exam-tab' + (active ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" data-exam="' + i + '">' +
        '<span class="exam-tab__num">' + escapeHtml(exam.num) + '</span>' +
        '<span class="exam-tab__body"><strong>' + escapeHtml(exam.title) + '</strong><span>' + escapeHtml(exam.tag) + '</span></span>' +
      '</button>';
    }).join('');
  }

  function setExam(index) {
    if (index < 0 || index >= ACADEMY_EXAMS.length) return;
    examState.active = index;
    renderExamTabs();
    renderExamViewer();
  }

  if (examTabsEl && examViewerEl && ACADEMY_EXAMS.length) {
    examTabsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-exam]');
      if (!btn) return;
      setExam(Number(btn.getAttribute('data-exam')));
    });
    renderExamTabs();
    renderExamViewer();
  }

  /* ------------------------------------------------------------------------
     Шапка: прокрутка, мобильное меню, активный пункт
     ------------------------------------------------------------------------ */
  var header = $('#header');
  var burger = $('#burger');
  var nav = $('#nav');

  function onScrollHeader() {
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  function closeMenu() {
    nav.classList.remove('is-open');
    burger.classList.remove('is-active');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    document.body.classList.remove('menu-open');
  }

  burger.addEventListener('click', function () {
    var open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    burger.classList.toggle('is-active', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('menu-open', open);
  });

  $$('.nav a').forEach(function (a) { a.addEventListener('click', closeMenu); });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 1180) closeMenu();
  });

  var sectionIds = ['about', 'divisions', 'academy', 'laws', 'binds', 'news', 'staff', 'join', 'contacts'];
  var navLinks = $$('.nav__link');
  function updateActiveNav() {
    var y = window.scrollY + 150;
    var current = '';
    sectionIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.offsetTop <= y) current = id;
    });
    navLinks.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('href') === '#' + current);
    });
  }
  window.addEventListener('scroll', updateActiveNav, { passive: true });
  updateActiveNav();

  /* ------------------------------------------------------------------------
     Часы по Москве
     ------------------------------------------------------------------------ */
  var clockEl = $('#mskClock');
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function updateClock() {
    if (!clockEl) return;
    var now = new Date();
    var msk = new Date(now.getTime() + (now.getTimezoneOffset() + 180) * 60000);
    clockEl.textContent = 'МСК ' + pad2(msk.getHours()) + ':' + pad2(msk.getMinutes()) + ':' + pad2(msk.getSeconds());
  }
  updateClock();
  setInterval(updateClock, 1000);

  /* ------------------------------------------------------------------------
     Появление блоков при прокрутке
     ------------------------------------------------------------------------ */
  var revealObserver = null;
  if ('IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });
  }
  function observeReveals() {
    $$('.reveal:not(.is-visible)').forEach(function (el) {
      if (revealObserver) revealObserver.observe(el);
      else el.classList.add('is-visible');
    });
  }

  /* ------------------------------------------------------------------------
     Счётчики
     ------------------------------------------------------------------------ */
  function animateCounters() {
    $$('.stat__num').forEach(function (el) {
      if (el.dataset.done === '1') return;
      el.dataset.done = '1';
      var target = parseInt(el.dataset.count, 10) || 0;
      var duration = 1500;
      var start = performance.now();
      function step(now) {
        var p = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString('ru-RU');
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }
  var statsEl = $('#stats');
  if (statsEl && 'IntersectionObserver' in window) {
    var statsObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounters();
          statsObserver.disconnect();
        }
      });
    }, { threshold: 0.35 });
    statsObserver.observe(statsEl);
  } else {
    animateCounters();
  }

  /* ------------------------------------------------------------------------
     Карточки подразделений
     ------------------------------------------------------------------------ */
  var grid = $('#divisionsGrid');
  grid.innerHTML = DIVISIONS.map(function (d, i) {
    return '' +
      '<article class="division-card reveal" style="--dc:' + d.color + '; --d:' + (i % 3) * 70 + 'ms">' +
        '<span class="division-card__num" aria-hidden="true">0' + (i + 1) + '</span>' +
        '<div class="division-card__icon">' + iconSvg(d.icon) + '</div>' +
        '<h3 class="division-card__title">' + d.name + '</h3>' +
        '<p class="division-card__full">' + d.full + '</p>' +
        '<p class="division-card__desc">' + d.short + '</p>' +
        '<ul class="division-card__tags">' + d.tags.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
        '<div class="division-card__foot">' +
          '<button class="link-btn" type="button" data-open="' + d.id + '">Подробнее ' + iconSvg('arrow') + '</button>' +
          '<button class="link-btn link-btn--muted" type="button" data-join="' + d.id + '">Рапорт</button>' +
        '</div>' +
      '</article>';
  }).join('');

  /* ------------------------------------------------------------------------
     Модальное окно подразделения
     ------------------------------------------------------------------------ */
  var modal = $('#modal');
  var modalBody = $('#modalBody');
  var lastFocus = null;
  var modalHideTimer = null;

  function openModal(id) {
    var d = divisionById(id);
    if (!d) return;
    if (modal.hidden) lastFocus = document.activeElement;
    modal.classList.remove('modal--law');

    var lawIds = DIVISION_LAWS[d.id] || [];
    var lawsHtml = '';
    if (lawIds.length) {
      lawsHtml = '<div class="modal__laws"><h4>Правовая основа</h4><div class="law-links">' +
        lawIds.map(function (lid) {
          var law = lawById(lid);
          if (!law) return '';
          return '<button class="law-link" type="button" data-law="' + lid + '">' + iconSvg('book') + ' ' + escapeHtml(law.shortTitle || law.title) + '</button>';
        }).join('') +
      '</div></div>';
    }

    modalBody.innerHTML = '' +
      '<button class="modal__close" type="button" id="modalClose" data-close-modal aria-label="Закрыть окно">' + iconSvg('close') + '</button>' +
      '<div class="modal__head" style="--dc:' + d.color + '">' +
        '<div class="division-card__icon">' + iconSvg(d.icon) + '</div>' +
        '<div>' +
          '<p class="modal__eyebrow">' + d.full + '</p>' +
          '<h3 class="modal__title" id="modalTitle">' + d.name + '</h3>' +
          '<p class="modal__motto">«' + d.motto + '»</p>' +
        '</div>' +
      '</div>' +
      '<p class="modal__text">' + d.desc + '</p>' +
      '<div class="modal__grid" style="--dc:' + d.color + '">' +
        '<div><h4>Задачи</h4><ul>' + d.tasks.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>' +
        '<div><h4>Требования</h4><ul>' + d.requirements.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>' +
      '</div>' +
      '<div class="modal__struct"><h4>Структура</h4><div class="chips">' +
        d.structure.map(function (t) { return '<span>' + t + '</span>'; }).join('') +
      '</div></div>' +
      lawsHtml +
      '<div class="modal__actions">' +
        '<button class="btn btn--gold" type="button" data-join="' + d.id + '">Подать рапорт ' + iconSvg('arrow') + '</button>' +
        '<button class="btn btn--ghost" type="button" data-close-modal>Закрыть</button>' +
      '</div>';

    clearTimeout(modalHideTimer);
    modal.hidden = false;
    document.body.classList.add('modal-open');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { modal.classList.add('is-open'); });
    });
    var dialog = modal.querySelector('.modal__dialog');
    if (dialog) dialog.scrollTop = 0;
    var closeBtn = $('#modalClose');
    if (closeBtn) closeBtn.focus();
  }

  function openLaw(id) {
    var law = lawById(id);
    if (!law) return;
    if (modal.hidden) lastFocus = document.activeElement;

    modalBody.innerHTML = '' +
      '<button class="modal__close" type="button" id="modalClose" data-close-modal aria-label="Закрыть окно">' + iconSvg('close') + '</button>' +
      '<div class="law-reader">' +
        '<div class="law-reader__head">' +
          '<p class="law-reader__eyebrow">Закон · ' + escapeHtml(law.category) + '</p>' +
          '<h3 class="law-reader__title" id="modalTitle">' + escapeHtml(law.title) + '</h3>' +
          '<div class="law-reader__meta">' +
            '<span>' + law.articles + ' ст.</span>' +
            (law.chapters ? '<span>' + law.chapters + ' разд.</span>' : '') +
            '<span>~' + law.readMin + ' мин чтения</span>' +
            '<span>Источник: ' + (law.forumUrl ? 'forum.liverussia.online' : 'свод законов Live Russia') + '</span>' +
          '</div>' +
          '<div class="law-reader__tools">' +
            '<button class="tool-btn" type="button" data-copy-law="' + law.id + '">' + iconSvg('copy') + ' Скопировать текст</button>' +
            '<button class="tool-btn" type="button" data-download-law="' + law.id + '">' + iconSvg('download') + ' Скачать .txt</button>' +
            (law.forumUrl ? '<a class="tool-btn" href="' + escapeHtml(law.forumUrl) + '" target="_blank" rel="noopener">' + iconSvg('external') + ' Открыть на форуме</a>' : '') +
          '</div>' +
        '</div>' +
        '<div class="law-reader__text">' + law.html + '</div>' +
      '</div>';

    modal.classList.add('modal--law');
    clearTimeout(modalHideTimer);
    modal.hidden = false;
    document.body.classList.add('modal-open');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { modal.classList.add('is-open'); });
    });
    var dialog = modal.querySelector('.modal__dialog');
    if (dialog) dialog.scrollTop = 0;
    var closeBtn = $('#modalClose');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    modalHideTimer = setTimeout(function () {
      modal.hidden = true;
      modal.classList.remove('modal--law');
    }, 240);
    if (lastFocus && typeof lastFocus.focus === 'function' && document.contains(lastFocus)) lastFocus.focus();
  }

  /* Копирование и скачивание текста */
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

  function downloadTextFile(filename, text, mime) {
    var blob = new Blob(['\ufeff' + text], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function lawFullText(law) {
    return [
      law.title,
      law.forumUrl ? 'Источник: ' + law.forumUrl : 'Источник: свод законов Live Russia (игровой нормативный акт)',
      'ТУ ФСБ России по Нижегородской области · Live Russia — ролевой проект «Лайв Раша»',
      '='.repeat(52),
      '',
      law._plain
    ].join('\r\n');
  }

  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!modal.hidden) closeModal();
    closeMenu();
  });

  /* ------------------------------------------------------------------------
     Уведомления
     ------------------------------------------------------------------------ */
  var toastsEl = $('#toasts');
  function showToast(text) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = text;
    toastsEl.appendChild(t);
    setTimeout(function () {
      t.classList.add('is-out');
      setTimeout(function () { t.remove(); }, 320);
    }, 3200);
  }

  /* ------------------------------------------------------------------------
     Переход к форме заявления
     ------------------------------------------------------------------------ */
  function selectDivision(id, scroll) {
    var d = divisionById(id);
    if (d && id === 'academy') showToast('Академия ФСБ: заполните заявление по установленной форме.');
    if (scroll !== false) {
      var join = $('#join');
      if (join) join.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ------------------------------------------------------------------------
     Делегирование кликов: «Подробнее», «Рапорт», ссылки подвала
     ------------------------------------------------------------------------ */
  document.addEventListener('click', function (e) {
    var openBtn = e.target.closest('[data-open]');
    if (openBtn) {
      openModal(openBtn.getAttribute('data-open'));
      return;
    }
    var lawBtn = e.target.closest('[data-law]');
    if (lawBtn) {
      openLaw(lawBtn.getAttribute('data-law'));
      return;
    }
    var copyLawBtn = e.target.closest('[data-copy-law]');
    if (copyLawBtn) {
      var copyLaw = lawById(copyLawBtn.getAttribute('data-copy-law'));
      if (copyLaw) {
        copyText(lawFullText(copyLaw), function (ok) {
          showToast(ok ? 'Текст закона скопирован.' : 'Не удалось скопировать — выделите текст вручную.');
        });
      }
      return;
    }
    var dlLawBtn = e.target.closest('[data-download-law]');
    if (dlLawBtn) {
      var dlLaw = lawById(dlLawBtn.getAttribute('data-download-law'));
      if (dlLaw) {
        downloadTextFile('zakon-' + dlLaw.id + '.txt', lawFullText(dlLaw));
        showToast('Закон скачан в файл zakon-' + dlLaw.id + '.txt');
      }
      return;
    }
    var joinBtn = e.target.closest('[data-join]');
    if (joinBtn) {
      e.preventDefault();
      selectDivision(joinBtn.getAttribute('data-join'), true);
      if (!modal.hidden) closeModal();
      return;
    }
    if (e.target.closest('[data-close-modal]') || e.target.closest('#modalClose')) {
      closeModal();
      return;
    }
    var footerLink = e.target.closest('[data-open-link]');
    if (footerLink) {
      e.preventDefault();
      openModal(footerLink.getAttribute('data-open-link'));
      return;
    }
    var noop = e.target.closest('[data-noop]');
    if (noop) {
      e.preventDefault();
      showToast('Это демо-контакты ролевого проекта — замените их на свои в index.html.');
    }
  });

  /* ------------------------------------------------------------------------
     Форма заявления в Академию ФСБ (установленная форма: IC + OOC)
     ------------------------------------------------------------------------ */
  var form = $('#joinForm');
  var formSuccess = $('#formSuccess');
  var motivation = $('#fMotivation');
  var motivationCounter = $('#motivationCounter');
  var STORAGE_KEY = 'fbs_lr_applications';

  function textRequired(min, max, label) {
    return function (v) {
      v = String(v || '').trim();
      if (!v) return 'Заполните поле «' + label + '».';
      if (v.length < min) return 'Слишком коротко — минимум ' + min + ' символов.';
      if (max && v.length > max) return 'Слишком длинно — максимум ' + max + ' символов.';
      return '';
    };
  }

  var fields = {
    icName: { el: $('#fIcName'), validate: function (v) {
      v = v.trim();
      if (!v) return 'Укажите Имя Фамилия персонажа.';
      if (v.length < 3) return 'Слишком коротко.';
      if (!/^[A-Za-zА-Яа-яЁё\-\s]+$/.test(v)) return 'Только буквы, пробел и дефис.';
      return '';
    } },
    icAge: { el: $('#fIcAge'), validate: function (v) {
      if (!v.trim()) return 'Укажите возраст персонажа.';
      var n = Number(v);
      if (!isFinite(n) || Math.floor(n) !== n) return 'Возраст должен быть целым числом.';
      if (n < 16) return 'Возраст должен быть не меньше 16 лет.';
      if (n > 70) return 'Проверьте, пожалуйста, возраст.';
      return '';
    } },
    icVk: { el: $('#fIcVk'), validate: textRequired(3, 120, 'Контактные данные (VK)') },
    icPassport: { el: $('#fIcPassport'), validate: textRequired(3, 120, 'Паспорт') },
    icLicenses: { el: $('#fIcLicenses'), validate: textRequired(2, 200, 'Лицензии') },
    icMilitary: { el: $('#fIcMilitary'), validate: textRequired(2, 120, 'Военный билет') },
    nickname: { el: $('#fNickname'), validate: function (v) {
      if (!v.trim()) return 'Укажите игровой Nick_Name.';
      if (v.trim().length < 3) return 'Nick_Name слишком короткий — минимум 3 символа.';
      if (!/^[A-Za-zА-Яа-яЁё0-9_\-\s]+$/.test(v.trim())) return 'Допустимы буквы, цифры, пробел, дефис и подчёркивание.';
      return '';
    } },
    level: { el: $('#fLevel'), validate: function (v) {
      if (!v.trim()) return 'Укажите текущий уровень.';
      var n = Number(v);
      if (!isFinite(n) || Math.floor(n) !== n || n < 1) return 'Уровень — целое число от 1.';
      if (n > 100) return 'Проверьте, пожалуйста, уровень.';
      return '';
    } },
    experience: { el: $('#fExperience'), validate: function () { return ''; } },
    motivation: { el: $('#fMotivation'), validate: function (v) {
      if (!v.trim()) return 'Укажите причину поступления в Академию ФСБ.';
      if (v.trim().length < 20) return 'Слишком коротко — нужно минимум 20 символов.';
      return '';
    } },
    charter: { el: $('#fCharter'), validate: function (v) {
      if (!v) return 'Выберите «Да» или «Нет».';
      if (v !== 'Да') return 'Без готовности соблюдать устав и приказы поступление невозможно.';
      return '';
    } },
    course: { el: $('#fCourse'), validate: function (v) {
      if (!v) return 'Выберите «Да» или «Нет».';
      if (v !== 'Да') return 'Для поступления необходимо пройти полный курс обучения.';
      return '';
    } },
    violations: { el: $('#fViolations'), validate: textRequired(1, 400, 'Нарушения правил сервера') },
    workbook: { el: $('#fWorkbook'), validate: textRequired(2, 500, 'Трудовая книжка') }
  };

  function fieldWrap(el) { return el.closest('.field'); }

  function setFieldError(el, message) {
    var wrap = fieldWrap(el);
    var err = $('[data-error-for="' + el.id + '"]');
    if (wrap) wrap.classList.toggle('invalid', !!message);
    if (err) err.textContent = message || '';
    if (message) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  }

  function clearFieldError(el) {
    setFieldError(el, '');
  }

  Object.keys(fields).forEach(function (key) {
    var f = fields[key];
    var evt = f.el.tagName === 'SELECT' ? 'change' : 'input';
    f.el.addEventListener(evt, function () { clearFieldError(f.el); });
  });

  motivation.addEventListener('input', function () {
    motivationCounter.textContent = motivation.value.length + ' / 600';
  });

  function validateForm() {
    var firstInvalid = null;
    var ok = true;
    Object.keys(fields).forEach(function (key) {
      var f = fields[key];
      var msg = f.validate(f.el.value || '', f.el);
      setFieldError(f.el, msg);
      if (msg) {
        ok = false;
        if (!firstInvalid) firstInvalid = f.el;
      }
    });
    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: false });
      var wrap = fieldWrap(firstInvalid);
      if (wrap) wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return ok;
  }

  function loadApplications() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (err) {
      return [];
    }
  }

  function saveApplications(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      showToast('Не удалось сохранить заявку в браузере (хранилище недоступно).');
    }
  }

  function generateId() {
    var year = new Date().getFullYear();
    var list = loadApplications();
    var id = '';
    for (var tries = 0; tries < 30; tries++) {
      var num = Math.floor(1000 + Math.random() * 9000);
      id = 'РАП-' + year + '-' + num;
      var exists = list.some(function (a) { return a.id === id; });
      if (!exists) break;
    }
    return id;
  }

  function formatDate(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } catch (err) {
      return iso;
    }
  }

  function buildReportText(app) {
    return [
      'ЗАЯВЛЕНИЕ В АКАДЕМИЮ ФСБ',
      'ТУ ФСБ России по Нижегородской области · Ролевой проект «Лайв Раша»',
      '============================================',
      'Номер заявки: ' + app.id,
      'Дата подачи: ' + formatDate(app.date),
      '',
      'Я, ' + (app.icName || '') + ', прошу рассмотреть мою кандидатуру на поступление в Академию ФСБ.',
      '',
      'IC:',
      'Имя Фамилия: ' + (app.icName || ''),
      'Возраст: ' + (app.icAge || ''),
      'Контактные данные (VK): ' + (app.icVk || ''),
      'Паспорт: ' + (app.icPassport || ''),
      'Лицензии: ' + (app.icLicenses || ''),
      'Военный билет: ' + (app.icMilitary || ''),
      '',
      'OOC:',
      '4. Игровой Nick_Name: ' + (app.nickname || ''),
      '5. Текущий уровень: ' + (app.level || ''),
      '6. Опыт в государственных структурах (если имеется): ' + (app.experience || 'нет'),
      '7. Причина поступления в Академию ФСБ: ' + (app.motivation || ''),
      '8. Готовы ли вы соблюдать устав и приказы руководства: ' + (app.charter || ''),
      '9. Готовы ли вы пройти полный курс обучения: ' + (app.course || ''),
      '10. Были ли у вас нарушения правил сервера: ' + (app.violations || ''),
      '11. Ваша трудовая книжка: ' + (app.workbook || ''),
      '',
      '============================================',
      'Заявка подана на поступление в Академию ФСБ. Сайт является вымышленным игровым ресурсом ролевого проекта Live Russia.'
    ].join('\r\n');
  }

  function downloadApplication(app) {
    var blob = new Blob(['\ufeff' + buildReportText(app)], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'zayavlenie-' + app.id + '.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  var myApps = $('#myApps');
  var myAppsList = $('#myAppsList');

  function renderApplications() {
    var list = loadApplications();
    if (!list.length) {
      myApps.hidden = true;
      myAppsList.innerHTML = '';
      return;
    }
    myApps.hidden = false;
    myAppsList.innerHTML = list.map(function (a, idx) {
      return '' +
        '<li class="my-app">' +
          '<span class="my-app__info">' +
            '<span class="my-app__id">' + escapeHtml(a.id) + '</span>' +
            '<span class="my-app__meta">' + escapeHtml(a.icName || a.nickname) + ' · ник ' + escapeHtml(a.nickname) + ' · ' + escapeHtml(formatDate(a.date)) + '</span>' +
          '</span>' +
          '<button class="icon-btn" type="button" data-download-app="' + idx + '" aria-label="Скачать заявление" title="Скачать заявление">' + iconSvg('download') + '</button>' +
          '<button class="icon-btn icon-btn--danger" type="button" data-remove-app="' + idx + '" aria-label="Удалить заявление" title="Удалить заявление">' + iconSvg('close') + '</button>' +
        '</li>';
    }).join('');
  }

  myAppsList.addEventListener('click', function (e) {
    var dl = e.target.closest('[data-download-app]');
    if (dl) {
      var list = loadApplications();
      var app = list[Number(dl.getAttribute('data-download-app'))];
      if (app) downloadApplication(app);
      return;
    }
    var rm = e.target.closest('[data-remove-app]');
    if (rm) {
      var list2 = loadApplications();
      var idx = Number(rm.getAttribute('data-remove-app'));
      if (list2[idx]) {
        list2.splice(idx, 1);
        saveApplications(list2);
        renderApplications();
        showToast('Заявление удалено из списка.');
      }
    }
  });

  var clearAppsBtn = $('#clearApps');
  if (clearAppsBtn) {
    clearAppsBtn.addEventListener('click', function () {
      if (!loadApplications().length) return;
      saveApplications([]);
      renderApplications();
      showToast('Список заявлений очищен.');
    });
  }

  var currentApp = null;

  function formValue(id) {
    var el = $('#' + id);
    return el ? String(el.value || '').trim() : '';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateForm()) {
      showToast('Проверьте выделенные поля формы.');
      return;
    }
    var payload = {
      icName: formValue('fIcName'),
      icAge: Number(formValue('fIcAge')),
      icVk: formValue('fIcVk'),
      icPassport: formValue('fIcPassport'),
      icLicenses: formValue('fIcLicenses'),
      icMilitary: formValue('fIcMilitary'),
      nickname: formValue('fNickname'),
      level: Number(formValue('fLevel')),
      experience: formValue('fExperience'),
      motivation: formValue('fMotivation'),
      charter: formValue('fCharter'),
      course: formValue('fCourse'),
      violations: formValue('fViolations'),
      workbook: formValue('fWorkbook')
    };
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Отправка…'; }

    function finish(app, sent) {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = submitHtml; }
      var list = loadApplications();
      list.unshift(app);
      saveApplications(list);
      currentApp = app;

      $('#successId').textContent = app.id;
      $('#successName').textContent = app.icName;
      $('#successDivision').textContent = 'Академия ФСБ';
      $('#successDate').textContent = formatDate(app.date);
      var st = $('#successStatusText');
      if (st) {
        st.textContent = sent
          ? 'отправлено офицеру академии. Офицер академии свяжется с вами в Discord в течение 48 часов.'
          : 'сохранено в этом браузере. Чтобы отправить его офицеру, используйте Google Форму или Discord из раздела «Контакты».';
      }

      form.hidden = true;
      formSuccess.hidden = false;
      renderApplications();
      formSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast(sent ? 'Заявление ' + app.id + ' отправлено офицеру!' : 'Сервер недоступен — заявление сохранено локально.');
    }

    function localFallback() {
      var app = {
        id: generateId(),
        date: new Date().toISOString(),
        icName: payload.icName,
        icAge: String(payload.icAge),
        icVk: payload.icVk,
        icPassport: payload.icPassport,
        icLicenses: payload.icLicenses,
        icMilitary: payload.icMilitary,
        nickname: payload.nickname,
        level: String(payload.level),
        experience: payload.experience,
        motivation: payload.motivation,
        charter: payload.charter,
        course: payload.course,
        violations: payload.violations,
        workbook: payload.workbook,
        sent: false
      };
      finish(app, false);
    }

    if (location.protocol === 'file:') {
      localFallback();
      return;
    }

    fetch('api/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store'
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (err) {}
        if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || ('Ошибка сервера (' + r.status + ')'));
        return j;
      });
    }).then(function (res) {
      var app = {
        id: res.id,
        date: res.date || new Date().toISOString(),
        icName: payload.icName,
        icAge: String(payload.icAge),
        icVk: payload.icVk,
        icPassport: payload.icPassport,
        icLicenses: payload.icLicenses,
        icMilitary: payload.icMilitary,
        nickname: payload.nickname,
        level: String(payload.level),
        experience: payload.experience,
        motivation: payload.motivation,
        charter: payload.charter,
        course: payload.course,
        violations: payload.violations,
        workbook: payload.workbook,
        sent: true
      };
      finish(app, true);
    }).catch(function () {
      localFallback();
    });
  });

  $('#downloadReport').addEventListener('click', function () {
    if (currentApp) downloadApplication(currentApp);
  });

  $('#newApplication').addEventListener('click', function () {
    form.reset();
    motivationCounter.textContent = '0 / 600';
    Object.keys(fields).forEach(function (key) { clearFieldError(fields[key].el); });
    formSuccess.hidden = true;
    form.hidden = false;
    currentApp = null;
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    fields.icName.el.focus({ preventScroll: true });
  });

  renderApplications();

  /* Если пользователь вошёл в аккаунт — подставляем его ник в заявление */
  if (window.FSBAuth) {
    window.FSBAuth.onChange(function (user) {
      var nickEl = $('#fNickname');
      if (user && nickEl && !nickEl.value.trim()) nickEl.value = user.username;
    });
  }

  /* ------------------------------------------------------------------------
     Фон героя: частицы и связи
     ------------------------------------------------------------------------ */
  var canvas = $('#heroCanvas');
  if (canvas && canvas.getContext && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    (function () {
      var ctx = canvas.getContext('2d');
      var w = 0, h = 0, pts = [], raf = null, visible = true, dpr = 1;

      function resize() {
        var rect = canvas.parentElement.getBoundingClientRect();
        w = Math.max(1, rect.width);
        h = Math.max(1, rect.height);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var count = Math.max(24, Math.min(64, Math.floor(w * h / 24000)));
        pts = [];
        for (var i = 0; i < count; i++) {
          pts.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.22,
            vy: (Math.random() - 0.5) * 0.22,
            r: Math.random() * 1.3 + 0.4
          });
        }
      }

      function draw() {
        ctx.clearRect(0, 0, w, h);
        var link = 140;
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -20) p.x = w + 20;
          if (p.x > w + 20) p.x = -20;
          if (p.y < -20) p.y = h + 20;
          if (p.y > h + 20) p.y = -20;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(150, 190, 255, .55)';
          ctx.fill();

          for (var j = i + 1; j < pts.length; j++) {
            var b = pts[j];
            var dx = p.x - b.x, dy = p.y - b.y;
            var d2 = dx * dx + dy * dy;
            if (d2 < link * link) {
              var alpha = 0.15 * (1 - Math.sqrt(d2) / link);
              ctx.strokeStyle = 'rgba(110, 160, 235, ' + alpha.toFixed(3) + ')';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }

      function loop() {
        draw();
        raf = requestAnimationFrame(loop);
      }

      function start() {
        if (raf === null && visible && !document.hidden) raf = requestAnimationFrame(loop);
      }
      function stop() {
        if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
      }

      resize();
      start();

      var resizeTimer = null;
      window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () { resize(); draw(); }, 150);
      });

      if ('IntersectionObserver' in window) {
        var heroObserver = new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible) start(); else stop();
        }, { threshold: 0.02 });
        heroObserver.observe(canvas.parentElement);
      }

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop(); else start();
      });
    })();
  }

  /* ------------------------------------------------------------------------
     Законы: фильтры, поиск, карточки
     ------------------------------------------------------------------------ */
  var lawsState = { cat: 'Все', query: '' };
  var lawsFilterEl = $('#lawsFilter');
  var lawsGridEl = $('#lawsGrid');
  var lawsSearchEl = $('#lawsSearch');
  var lawsEmptyEl = $('#lawsEmpty');

  function renderLawsFilter() {
    var cats = ['Все'];
    LAW_CATEGORY_ORDER.forEach(function (c) {
      if (LAWS.some(function (l) { return l.category === c; })) cats.push(c);
    });
    lawsFilterEl.innerHTML = cats.map(function (c) {
      return '<button class="chip' + (lawsState.cat === c ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (lawsState.cat === c) + '" data-law-cat="' + escapeHtml(c) + '">' + escapeHtml(c) + '</button>';
    }).join('');
  }

  function renderLaws() {
    var tokens = lawsState.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var list = LAWS.filter(function (l) {
      var okCat = lawsState.cat === 'Все' || l.category === lawsState.cat;
      var okQuery = tokens.every(function (t) { return l._search.indexOf(t) !== -1; });
      return okCat && okQuery;
    });
    lawsGridEl.innerHTML = list.map(function (l, i) {
      return '' +
        '<article class="law-card reveal" style="--d:' + (i % 3) * 60 + 'ms">' +
          '<div class="law-card__top"><span class="badge">' + escapeHtml(l.category) + '</span></div>' +
          '<h3 class="law-card__title">' + escapeHtml(l.title) + '</h3>' +
          '<p class="law-card__desc">' + escapeHtml(l.description) + '</p>' +
          '<ul class="law-card__tags">' + l.tags.map(function (t) { return '<li>' + escapeHtml(t) + '</li>'; }).join('') + '</ul>' +
          '<div class="law-card__meta">' +
            '<span>' + l.articles + ' ст.</span>' +
            (l.chapters ? '<span>' + l.chapters + ' разд.</span>' : '') +
            '<span>~' + l.readMin + ' мин</span>' +
          '</div>' +
          '<div class="law-card__foot">' +
            '<button class="link-btn" type="button" data-law="' + l.id + '">Читать ' + iconSvg('arrow') + '</button>' +
            (l.forumUrl
              ? '<a class="law-card__forum" href="' + escapeHtml(l.forumUrl) + '" target="_blank" rel="noopener">Форум ' + iconSvg('external') + '</a>'
              : '<span class="law-card__forum">Свод законов</span>') +
          '</div>' +
        '</article>';
    }).join('');
    if (lawsEmptyEl) lawsEmptyEl.hidden = list.length > 0;
    observeReveals();
  }

  if (lawsFilterEl && lawsGridEl) {
    lawsFilterEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-law-cat]');
      if (!btn) return;
      lawsState.cat = btn.getAttribute('data-law-cat');
      renderLawsFilter();
      renderLaws();
    });
    if (lawsSearchEl) {
      lawsSearchEl.addEventListener('input', function () {
        lawsState.query = lawsSearchEl.value || '';
        renderLaws();
      });
    }
    renderLawsFilter();
    renderLaws();
  }

  /* ------------------------------------------------------------------------
     Google Форма (ссылка на неё добавляется в GOOGLE_FORM_URL)
     ------------------------------------------------------------------------ */
  var GOOGLE_FORM_URL = '';
  var googleFormBtn = $('#googleFormBtn');
  if (googleFormBtn) {
    googleFormBtn.addEventListener('click', function () {
      if (GOOGLE_FORM_URL) {
        window.open(GOOGLE_FORM_URL, '_blank', 'noopener');
      } else {
        showToast('Google Форма ещё не создана. Запустите tools/create_exam_form.gs в Google Аккаунте и вставьте ссылку в GOOGLE_FORM_URL.');
      }
    });
  }
  if (GOOGLE_FORM_URL && $('#googleFormHint')) {
    $('#googleFormHint').innerHTML = 'Google Форма открывается в новой вкладке: 35 вопросов, поля «ВК ID» и «Игровой ник», без сбора e-mail. ' +
      '<a href="' + escapeHtml(GOOGLE_FORM_URL) + '" target="_blank" rel="noopener">Прямая ссылка</a>.';
  }

  /* ------------------------------------------------------------------------
     Запуск наблюдателей после отрисовки карточек
     ------------------------------------------------------------------------ */
  observeReveals();
})();
