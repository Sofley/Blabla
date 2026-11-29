import { state, save, getContent, currentDay, learnedCount, exportBackup, exportBackupJSON, importBackup, isoDay, device, saveDevice, logout, deleteAccount, currentAccountId, checkPin, setPin, validPin } from './store.js';
import { screen, header, rerender, applyLook, SWATCHES } from './core.js';
import { t, setLang } from './i18n.js';
import { esc, toast, fileToDataURL, ICON, saveFile, pickTextFile, printHtml } from './util.js';
import { avatarHTML, AVATARS, AVATAR_GROUPS, THEMES, themeLayer } from './visuals.js';
import { appVersion, checkApp, checkContent, openUrl } from './services.js';

const WIDGETS = [
  ['word', 'Слово дня', '5 языков на главном экране'],
  ['plan', 'План на сегодня', 'галочки: слова, код, повтор'],
  ['streak', 'Серия и прогресс', 'день из 60, понятия, темы'],
  ['code', 'Быстрый вход в IT', 'тема дня одним касанием'],
  ['safe', 'Совет по безопасности', 'урок недели'],
];

let version = '';
appVersion().then((v) => { version = v; });

// ---------------- settings ----------------
export function settings() {
  const s = state.settings;
  const c = getContent();
  const online = navigator.onLine;
  const upd = state.update.app;
  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    ${header(esc(t('screen')), '#home')}
    <div class="stack-s"><span class="small muted" style="font-weight:600">${esc(t('background'))}</span>
      <div class="swatches">
        ${SWATCHES.map((x, i) => `<button data-act="bg" data-v="${i}" aria-label="${esc(x.name)}" class="${!s.bgPhoto && s.themeBg === 'none' && s.bg === i ? 'on' : ''}" style="background:${x.c}"></button>`).join('')}
        <label class="iconbtn" style="height:40px;width:auto;border-style:dashed;cursor:pointer" aria-label="Своё фото"><input type="file" accept="image/*" data-ch="photo" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg></label>
      </div>
      ${s.bgPhoto ? '<button class="btn small" data-act="noPhoto">Убрать фото с фона</button>' : ''}
    </div>
    <div class="card stack">
      <label class="stack-s"><span class="between small"><b>Яркость фона</b><span class="muted">${s.br === 0 ? 'обычная' : (s.br > 0 ? '+' : '') + s.br + '%'}</span></span>
        <input type="range" min="-40" max="40" step="5" value="${s.br}" data-in="br"><span class="between tiny muted"><span>Темнее</span><span>Светлее</span></span></label>
      <label class="stack-s"><span class="between small"><b>Непрозрачность виджетов</b><span class="muted">${s.op}%</span></span>
        <input type="range" min="20" max="100" step="5" value="${s.op}" data-in="op"><span class="between tiny muted"><span>Прозрачнее</span><span>Плотнее</span></span></label>
      <label class="stack-s"><span class="between small"><b>Размытие фото на фоне</b><span class="muted">${s.blur} px</span></span>
        <input type="range" min="0" max="20" step="2" value="${s.blur}" data-in="blur"></label>
    </div>
    <a class="card link between" href="#themes"><span><span class="h3">${esc(t('themes'))}</span><br><span class="small muted">IT, арабский, китайский, узбекский, турецкий, английский</span></span>${ICON.chev}</a>
    <div class="stack-s"><span class="small muted" style="font-weight:600">${esc(t('theme'))}</span>
      <div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]].map(([k, l]) => `<button data-act="theme" data-v="${k}" class="${s.theme === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
      <span class="tiny muted" style="line-height:1.4">${s.theme === 'auto' ? 'Текст сам становится светлым на тёмном фоне и тёмным на светлом.' : 'Если фон не подходит к теме, он слегка приглушается, чтобы текст читался.'}</span></div>
    <div class="card" style="padding:4px 16px"><div class="label" style="padding:10px 0 2px">${esc(t('widgets'))}</div>
      ${WIDGETS.map(([k, l, sub]) => `<div class="between" style="min-height:52px;border-top:1px solid var(--line)"><span><b style="font-size:15px">${esc(l)}</b><br><span class="tiny muted">${esc(sub)}</span></span><button class="switch" data-act="widget" data-k="${k}" aria-pressed="${s.widgets[k] ? 'true' : 'false'}" aria-label="${esc(l)}"></button></div>`).join('')}
    </div>
    <div class="stack-s"><span class="small muted" style="font-weight:600">${esc(t('uiLang'))}</span>
      <div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['ru', 'Русский'], ['en', 'English'], ['ar', 'العربية']].map(([k, l]) => `<button data-act="ui" data-v="${k}" class="${s.ui === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="card stack-s">
      <div class="between"><span class="h3">${esc(t('offlineSync'))}</span><span class="badge ${online ? 'ok' : 'warn'}"><span class="dot"></span>${esc(t(online ? 'online' : 'offline'))}</span></div>
      <span class="small muted" style="line-height:1.45">${online ? 'Уроки, тесты и консоль JavaScript работают и без интернета. При подключении приложение само проверяет новые версии и обновления контента.' : 'Нет сети. Всё сохранено на телефоне и продолжает работать; Python и проверка обновлений ждут интернета.'}</span>
      <div class="between small"><span>Версия приложения</span><b>${esc(version || window.LC_VERSION)}</b></div>
      <div class="between small"><span>Версия контента</span><b>${c.version}</b></div>
      ${upd ? `<div class="banner"><div class="grow small"><b>${esc(t('update', { v: upd.version }))}</b></div><button class="btn" data-act="download">${esc(t('download'))}</button></div>` : ''}
      <button class="btn" data-act="checkUpd" ${online ? '' : 'disabled'}>${esc(t('checkUpdates'))}</button>
    </div>
    <div class="card stack-s">
      <span class="h3">План</span>
      <span class="small muted">Сейчас: день ${currentDay()} из 60 (начало: ${esc(state.startDate || '—')})</span>
      <label class="field small">Перейти к дню<select data-ch="day">${['auto', ...Array.from({ length: 60 }, (_, i) => i + 1)].map((v) => `<option value="${v}" ${(state.dayOverride || 'auto') == v ? 'selected' : ''}>${v === 'auto' ? 'по календарю' : 'день ' + v}</option>`).join('')}</select></label>
      <button class="btn small" data-act="restart">Начать план заново с сегодняшнего дня</button>
    </div>
  </div>`;
  screen('settings', html, {
    bg: (el) => { s.bg = Number(el.dataset.v); s.bgPhoto = null; s.themeBg = 'none'; save(); rerender(); },
    noPhoto: () => { s.bgPhoto = null; save(); rerender(); },
    photo: async (el) => {
      const f = el.files[0];
      if (!f) return;
      try { s.bgPhoto = await fileToDataURL(f, 1280, 0.8); s.themeBg = 'none'; save(); rerender(); }
      catch (_) { toast('Не удалось открыть фото'); }
    },
    theme: (el) => { s.theme = el.dataset.v; save(); rerender(); },
    widget: (el) => { s.widgets[el.dataset.k] = !s.widgets[el.dataset.k]; save(); rerender(); },
    ui: (el) => { s.ui = el.dataset.v; device.ui = s.ui; saveDevice(); save(); setLang(s.ui); rerender(); },
    download: () => openUrl(upd.url),
    checkUpd: async () => {
      toast('Проверяю…');
      try {
        const cv = await checkContent(true);
        const a = await checkApp(true);
        toast(a ? `Доступна версия ${a.version}` : cv ? `Контент обновлён до версии ${cv}` : 'У вас последняя версия');
      } catch (e) { toast('Не удалось проверить: ' + e.message); }
      rerender();
    },
    day: (el) => { state.dayOverride = el.value === 'auto' ? null : Number(el.value); save(); rerender(); },
    restart: () => { if (confirm('Начать план с дня 1 сегодня? Отметки и карточки сохранятся.')) { state.startDate = isoDay(); state.dayOverride = null; save(); rerender(); } },
  }, {
    br: (el) => { s.br = Number(el.value); save(); applyLook(); el.closest('label').querySelector('.muted').textContent = s.br === 0 ? 'обычная' : (s.br > 0 ? '+' : '') + s.br + '%'; },
    op: (el) => { s.op = Number(el.value); save(); applyLook(); el.closest('label').querySelector('.muted').textContent = s.op + '%'; },
    blur: (el) => { s.blur = Number(el.value); save(); applyLook(); el.closest('label').querySelector('.muted').textContent = s.blur + ' px'; },
  }, { keepScroll: true });
}

// ---------------- themes ----------------
export function themes() {
  const s = state.settings;
  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    ${header(esc(t('themes')), '#settings')}
    <label class="card between" style="cursor:pointer"><span><b>Менять фон автоматически</b><br><span class="small muted">в IT-разделах — код-дождь, в остальных — выбранный фон</span></span><input type="checkbox" data-ch="auto" ${s.autoTheme ? 'checked' : ''}></label>
    <div class="grid2">
      ${THEMES.map((th) => {
        const layer = themeLayer(th.id, false);
        const bgc = layer ? layer.bg : (SWATCHES[s.bg] || SWATCHES[0]).c;
        const ink = th.dark ? '#FFFFFF' : '#151827';
        return `<button class="tile ${s.themeBg === th.id ? 'on' : ''}" data-act="pick" data-v="${th.id}" style="background:${bgc};color:${ink}">${layer ? layer.html : ''}<span class="lbl">${esc(th.label)}</span></button>`;
      }).join('')}
    </div>
    <span class="small muted">Яркость, прозрачность виджетов и размытие из «Экрана и виджетов» работают поверх любого фона.</span>
  </div>`;
  screen('themes', html, {
    pick: (el) => { s.themeBg = el.dataset.v; save(); rerender(); },
    auto: (el) => { s.autoTheme = el.checked; save(); },
  }, {}, { keepScroll: true });
}

// ---------------- avatars ----------------
export function avatars() {
  const p = state.profile;
  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    ${header(esc(t('avatar')), '#profile', '<span class="small muted">6 направлений по 3 варианта или своё фото</span>')}
    <label class="btn" style="cursor:pointer"><input type="file" accept="image/*" data-ch="photo" hidden>Своё фото из галереи или камеры</label>
    ${p.photo ? '<button class="btn small" data-act="noPhoto">Убрать фото</button>' : ''}
    ${AVATAR_GROUPS.map(([title, kinds]) => `<div class="stack-s"><span class="label" style="color:var(--muted)">${esc(title)}</span>
      <div class="grid3">${kinds.map((k) => `<button class="av-btn ${!p.photo && p.avatar === k ? 'on' : ''}" data-act="pick" data-v="${k}">${avatarHTML(k, 84)}<span class="tiny muted" style="text-align:center">${esc(AVATARS[k].label)}</span></button>`).join('')}</div></div>`).join('')}
  </div>`;
  screen('avatars', html, {
    pick: (el) => { p.avatar = el.dataset.v; p.photo = null; save(); rerender(); },
    noPhoto: () => { p.photo = null; save(); rerender(); },
    photo: async (el) => {
      const f = el.files[0];
      if (!f) return;
      try { p.photo = await fileToDataURL(f, 400, 0.85); save(); rerender(); } catch (_) { toast('Не удалось открыть фото'); }
    },
  }, {}, { keepScroll: true });
}

// ---------------- profile ----------------
const STATUSES = [['Учусь каждый день', '#15803D'], ['Готовлюсь к тесту', '#B45309'], ['Пишу код', '#4338CA'], ['Не беспокоить', '#B91C1C']];
let tab = 'lang';
let showBackup = false;
let pinMode = false;
export function profile() {
  const c = getContent();
  const p = state.profile;
  const d = currentDay();
  const words = learnedCount();
  const itDone = Object.values(state.days).filter((x) => x.it).length;
  const secDone = Object.values(state.sec).filter(Boolean).length;
  const testsDone = Object.keys(state.tests).length;
  const totalWords = c.weeks.reduce((n, w) => n + w.days.reduce((m, x) => m + x.words.length, 0), 0);
  const rows = {
    lang: [['Понятия выучены', words, totalWords], ['Дни языков отмечены', Object.values(state.days).filter((x) => x.lang).length, 60], ['Тесты пройдены', testsDone, 9]],
    it: ['java', 'py', 'cpp', 'js'].map((k, i) => [['Java', 'Python', 'C++', 'JavaScript'][i], Object.values(state.it).filter((x) => x[k]).length, 60]).concat([['Шаги проекта-визитки', Object.values(state.project).filter(Boolean).length, c.project.length]]),
    sec: [['Уроки безопасности', secDone, c.security.length], ['Чек-лист защиты', Object.values(state.secList).filter(Boolean).length, 7]],
  };
  const ach = [];
  if (Object.keys(state.days).some((k) => Number(k) >= 7 && state.days[k].lang)) ach.push('Первая неделя');
  if (words >= 50) ach.push('50 понятий');
  if (state.secList[1]) ach.push('2FA включена');
  if (state.project[8]) ach.push('Сайт опубликован');
  if (Object.values(state.tests).some((x) => x.total && x.score / x.total >= 0.8)) ach.push('Тест на 80%+');
  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    <div class="row" style="gap:14px">
      <a href="#avatars" aria-label="Сменить аватар" style="position:relative;display:flex">${avatarHTML(p.avatar, 72, p.photo)}</a>
      <div class="grow stack-s" style="gap:4px">
        <input type="text" data-in="name" value="${esc(p.name)}" aria-label="Имя" maxlength="40" style="font-size:20px;font-weight:700;padding:6px 10px">
        <span class="row small"><span class="dot" style="color:${esc(p.statusColor)}"></span>${esc(p.status)}</span>
      </div>
      <a class="iconbtn" href="#settings" aria-label="${esc(t('settings'))}">${ICON.grid}</a>
    </div>
    <div class="card stack-s"><span class="small muted" style="font-weight:600">${esc(t('status'))}</span>
      <input type="text" data-in="status" value="${esc(p.status)}" maxlength="40" aria-label="Свой статус">
      <div class="row wrap">${STATUSES.map(([s, col]) => `<button class="chip" data-act="status" data-v="${esc(s)}" data-c="${col}"><span class="dot" style="color:${col}"></span>${esc(s)}</button>`).join('')}</div>
    </div>
    <div class="grid3">
      <div class="card tight"><div class="h2">${d}</div><div class="tiny muted">день плана</div></div>
      <div class="card tight"><div class="h2">${words}</div><div class="tiny muted">понятий</div></div>
      <div class="card tight"><div class="h2">${itDone}</div><div class="tiny muted">дней по IT</div></div>
    </div>
    <div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['lang', 'Языки'], ['it', 'Код'], ['sec', 'Защита']].map(([k, l]) => `<button data-act="tab" data-v="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="card" style="padding:6px 16px">${rows[tab].map(([n, v, of]) => `<div class="stack-s" style="padding:10px 0;border-top:1px solid var(--line)"><div class="between small"><b>${esc(n)}</b><span class="muted">${v} / ${of}</span></div><div class="bar" style="height:6px"><i style="width:${Math.min(100, Math.round((v / of) * 100))}%"></i></div></div>`).join('')}</div>
    <div class="stack-s"><span class="small muted" style="font-weight:600">Достижения</span><div class="row wrap">${ach.length ? ach.map((a) => `<span class="chip" style="background:var(--accent-soft);color:var(--accent-text);border:0;font-weight:600">${esc(a)}</span>`).join('') : '<span class="small muted">Появятся после первых дней</span>'}</div></div>
    <a class="card link between" href="#export"><span><span class="h3">Экспорт уроков</span><br><span class="small muted">Word или PDF — распечатать и повторять</span></span>${ICON.chev}</a>
    <div class="card stack-s"><span class="h3">${esc(t('backup'))}</span>
      <span class="small muted" style="line-height:1.45">Данные хранятся только на этом телефоне. Сохраните файл копии в «Файлы», Google Диск или «Избранное» Telegram — с ним прогресс восстановится на любом телефоне.</span>
      <div class="btns"><button class="btn primary" data-act="saveBk">Сохранить в файл</button><button class="btn" data-act="openBk">Восстановить из файла</button></div>
      <button class="btn small" data-act="backup">${showBackup ? 'Скрыть текстовый код' : 'Текстовый код копии'}</button>
      ${showBackup ? `<textarea readonly id="bk" style="font-family:var(--mono);font-size:11px;min-height:80px">${esc(exportBackup())}</textarea><button class="btn small" data-act="copyBk">Копировать код</button>` : ''}
    </div>
    <div class="card stack-s"><span class="h3">PIN-код</span>
      ${pinMode ? `<label class="field small">Текущий PIN<input type="password" id="p-old" inputmode="numeric" maxlength="4" autocomplete="current-password"></label>
        <label class="field small">Новый PIN<input type="password" id="p-new" inputmode="numeric" maxlength="4" autocomplete="new-password"></label>
        <div class="btns"><button class="btn" data-act="pinCancel">Отмена</button><button class="btn primary" data-act="pinSave">Сохранить PIN</button></div>`
        : '<button class="btn" data-act="pinEdit">Сменить PIN</button>'}
    </div>
    <span class="small muted">${p.email ? esc(p.email) + ' · ' : ''}аккаунт с ${esc(p.created || state.startDate || '')}</span>
    <button class="btn" data-act="switchUser">Сменить пользователя</button>
    <button class="btn danger" data-act="logout">Удалить мой аккаунт с телефона</button>
  </div>`;
  screen('profile', html, {
    tab: (el) => { tab = el.dataset.v; rerender(); },
    status: (el) => { p.status = el.dataset.v; p.statusColor = el.dataset.c; save(); rerender(); },
    backup: () => { showBackup = !showBackup; rerender(); },
    copyBk: async () => { try { await navigator.clipboard.writeText(exportBackup()); toast('Код скопирован'); } catch (_) { document.getElementById('bk').select(); toast('Выделите и скопируйте код'); } },
    saveBk: async () => {
      try { await saveFile(`LinguaCode-${(p.name || 'user').replace(/[^\p{L}\d]+/gu, '_')}-${isoDay()}.json`, exportBackupJSON(), 'application/json'); }
      catch (e) { toast('Не удалось сохранить файл: ' + (e.message || e)); }
    },
    openBk: async () => {
      const text = await pickTextFile();
      if (!text) return;
      if (!confirm('Заменить текущий прогресс данными из файла?')) return;
      try { importBackup(text); toast('Прогресс восстановлен'); rerender(); } catch (_) { toast('Файл не подошёл'); }
    },
    pinEdit: () => { pinMode = true; rerender(); },
    pinCancel: () => { pinMode = false; rerender(); },
    pinSave: async () => {
      const oldPin = document.getElementById('p-old').value.trim();
      const newPin = document.getElementById('p-new').value.trim();
      if (!(await checkPin(currentAccountId(), oldPin))) { toast('Текущий PIN неверный'); return; }
      if (!validPin(newPin)) { toast('Новый PIN — ровно 4 цифры'); return; }
      await setPin(currentAccountId(), newPin);
      pinMode = false;
      toast('PIN изменён');
      rerender();
    },
    switchUser: () => { logout(); location.hash = '#login'; },
    logout: async () => {
      const pin = prompt('Удалить аккаунт и весь прогресс с этого телефона? Сначала сохраните резервную копию. Для подтверждения введите PIN:');
      if (pin === null) return;
      if (!(await checkPin(currentAccountId(), pin.trim()))) { toast('PIN неверный — аккаунт не удалён'); return; }
      deleteAccount(currentAccountId());
      location.hash = '#login';
    },
  }, {
    name: (el) => { p.name = el.value.trim() || p.name; save(); },
    status: (el) => { p.status = el.value; save(); },
  }, { tab: 'profile', keepScroll: true });
}

// ---------------- export lessons ----------------
const EX = { scope: 'week', week: 0, words: true, examples: true, grammar: true, notes: true, check: true, busy: false };
export function exportScreen() {
  const c = getContent();
  const curWeek = Math.min(8, Math.ceil(currentDay() / 7));
  if (!EX.week) EX.week = curWeek;
  const weeks = EX.scope === 'week' ? [EX.week] : EX.scope === 'done' ? Array.from({ length: curWeek }, (_, i) => i + 1) : c.weeks.map((w) => w.n);
  const opts = [['words', 'Слова и переводы', 'таблица на 6 языков'], ['examples', 'Примеры', 'разговорный и письменный стиль'], ['grammar', 'Грамматика', 'правило и примеры'], ['notes', 'Мои примеры', 'то, что вы писали в уроках'], ['check', 'Лист самопроверки', 'пустая таблица — вписать от руки']];
  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    ${header('Экспорт уроков', '#profile', '<span class="small muted">Распечатайте и повторяйте на бумаге</span>')}
    <div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['week', 'Неделя'], ['done', 'Пройденные'], ['all', 'Весь курс']].map(([k, l]) => `<button data-act="scope" data-v="${k}" class="${EX.scope === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${EX.scope === 'week' ? `<label class="field small">Неделя<select data-ch="week">${c.weeks.map((w) => `<option value="${w.n}" ${w.n === EX.week ? 'selected' : ''}>Неделя ${w.n}. ${esc(w.title)}</option>`).join('')}</select></label>` : `<span class="small muted">Недели: ${weeks.join(', ')}</span>`}
    <div class="card" style="padding:4px 16px">${opts.map(([k, l, sub]) => `<label class="check" style="cursor:pointer"><input type="checkbox" data-ch="opt" data-k="${k}" ${EX[k] ? 'checked' : ''}><span class="grow"><span class="t" style="text-decoration:none;color:var(--ink)">${l}</span><div class="s">${sub}</div></span></label>`).join('')}</div>
    <div class="btns"><button class="btn primary" data-act="docx" ${EX.busy ? 'disabled' : ''}>Word (.docx)</button><button class="btn" data-act="pdf" ${EX.busy ? 'disabled' : ''}>PDF / печать</button></div>
    <span class="small muted" style="line-height:1.45">Word: файл откроется в Word, WPS или Google Документах — его можно отправить или распечатать. PDF: в окне печати выберите принтер или «Сохранить как PDF».</span>
    <span class="small muted" style="line-height:1.45">С 3-й недели в таблице только русские слова и ваши собственные переводы — полные переводы придут с обновлением контента.</span>
  </div>`;
  const make = async (fmt) => {
    EX.busy = true;
    rerender();
    try {
      const { buildDoc, toDocx, toHtml } = await import('./export.js');
      const blocks = buildDoc(weeks, EX);
      const name = `LinguaCode-${weeks.length === 1 ? 'week' + weeks[0] : 'weeks-' + weeks[0] + '-' + weeks[weeks.length - 1]}`;
      if (fmt === 'docx') await saveFile(`${name}.docx`, toDocx(blocks), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      else await printHtml(toHtml(blocks), name);
    } catch (e) {
      toast('Не удалось сделать файл: ' + (e.message || e));
    }
    EX.busy = false;
    rerender();
  };
  screen('export', html, {
    scope: (el) => { EX.scope = el.dataset.v; rerender(); },
    week: (el) => { EX.week = Number(el.value); rerender(); },
    opt: (el) => { EX[el.dataset.k] = el.checked; },
    docx: () => make('docx'),
    pdf: () => make('pdf'),
  }, {}, { tab: 'profile', keepScroll: true });
}
