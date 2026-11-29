import { state, save, getContent, currentDay, streak, dayData, isTestDay, weekOf, markWord, dueWords, learnedCount, findWord, wordWithNotes, isoDay } from './store.js';
import { screen, header, go, rerender, greetingKey } from './core.js';
import { t, setLang } from './i18n.js';
import { esc, ICON, toast } from './util.js';
import { avatarHTML } from './visuals.js';
import { speak, openUrl } from './services.js';

export const LANGS = [['uz', 'UZ', "O'zbek"], ['en', 'EN', 'English'], ['tr', 'TR', 'Türkçe'], ['ar', 'AR', 'العربية'], ['zh', 'ZH', '中文']];

function wordValue(word, code) {
  const v = word[code];
  if (!v) return '';
  if (code === 'ar') return `<span class="ar">${esc(v)}</span> <span class="muted small">${esc(word.arT || '')}</span>`;
  if (code === 'zh') return `<span class="zh">${esc(v)}</span> <span class="muted small">${esc(word.zhT || '')}</span>`;
  return esc(v);
}

function exampleBlock(e) {
  return `<div class="stack-s small" style="line-height:1.5">
    <b>«${esc(e.ru)}»</b>
    <span>${esc(e.en)} · ${esc(e.tr)} · ${esc(e.uz)}</span>
    <span><span class="ar">${esc(e.ar)}</span> <span class="muted">${esc(e.arT)}</span></span>
    <span><span class="zh">${esc(e.zh)}</span> <span class="muted">${esc(e.zhT)}</span></span>
  </div>`;
}

// ---------------- splash ----------------
export function splash() {
  const qs = getContent().quotes;
  const day = currentDay();
  const q = qs[(day - 1) % qs.length];
  const W = Math.min(window.innerWidth, 520);
  const cx = W / 2;
  const cy = 230;
  const chars = ['Я', 'A', 'ş', 'ع', '中', '{}'];
  const nodes = chars.map((ch, i) => {
    const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
    const x = Math.round(cx + Math.cos(a) * 115);
    const y = Math.round(cy + Math.sin(a) * 115);
    const font = ch === 'ع' ? 'var(--ar)' : ch === '中' ? 'var(--zh)' : ch === '{}' ? 'var(--mono)' : 'var(--font)';
    return { ch, x, y, font, sx: Math.round(Math.cos(a) * 260) + 'px', sy: Math.round(Math.sin(a) * 320) + 'px', delay: (0.1 * i).toFixed(1) };
  });
  const origClass = q.script === 'ar' ? 'ar' : q.script === 'zh' ? 'zh' : 'serif';
  const html = `<div class="splash" style="padding-top:var(--top)">
    <svg class="lines" width="${window.innerWidth}" height="480" aria-hidden="true" style="left:${(window.innerWidth - W) / 2}px">
      ${nodes.map((n) => `<line x1="${cx}" y1="${cy}" x2="${n.x}" y2="${n.y}" stroke="#6366F1" stroke-width="1.5" stroke-linecap="round"/>`).join('')}
    </svg>
    <div style="position:absolute;left:${(window.innerWidth - W) / 2}px;top:0;width:${W}px;height:480px">
      ${nodes.map((n) => `<span class="node" style="left:${n.x - 24}px;top:${n.y - 24}px;font-family:${n.font};--sx:${n.sx};--sy:${n.sy};animation-delay:${n.delay}s">${esc(n.ch)}</span>`).join('')}
      <span class="logo" style="left:${cx - 40}px;top:${cy - 40}px">${ICON.logo}</span>
      <div class="up" style="position:absolute;left:0;right:0;top:60px;text-align:center;animation-delay:2s"><span style="font-size:22px;font-weight:700">LinguaCode</span></div>
    </div>
    <div style="position:absolute;left:24px;right:24px;top:410px;max-width:520px;margin:0 auto" class="stack-s">
      <span class="up label" style="color:#A5B4FC;animation-delay:2.4s">Цитата дня · день ${day} из 60</span>
      ${q.orig ? `<span class="up ${origClass}" style="font-size:${q.script === 'ar' ? 24 : 18}px;line-height:1.5;color:#C7D2FE;animation-delay:2.5s;${q.script === 'ar' ? 'text-align:right' : 'font-style:italic'}">${esc(q.orig)}</span>` : ''}
      <span class="up serif" style="font-size:20px;line-height:1.4;font-style:italic;color:#fff;animation-delay:2.6s">«${esc(q.text)}»</span>
      <span class="up small" style="color:#C4C8DC;animation-delay:3s">— ${esc(q.who)}</span>
      <div class="up" style="margin-top:6px;padding:12px 14px;border-radius:14px;background:#151A36;border:1px solid #262C58;animation-delay:3.4s">
        <div style="font-size:12px;font-weight:700;color:#FCD34D;margin-bottom:4px">Притча</div>
        <div class="small" style="line-height:1.45;color:#D3D6E6">${esc(q.parable)}</div>
      </div>
    </div>
    <div style="position:absolute;left:24px;right:24px;bottom:calc(var(--bottom) + 28px)" class="stack">
      <div style="height:4px;border-radius:2px;background:#1F2447;overflow:hidden"><div class="fill"></div></div>
      <div class="row">
        <button class="btn" data-act="replay" style="background:transparent;color:#E6E8F2;border-color:#2E3460">${esc(t('replay'))}</button>
        <button class="btn primary grow" data-act="start" style="background:#6366F1;color:#fff">${esc(t('start'))}</button>
      </div>
    </div>
  </div>`;
  clearTimeout(splash.timer);
  const next = () => { sessionStorage.setItem('lcSplash', '1'); go(state.profile ? '#home' : '#login'); };
  splash.timer = setTimeout(() => { if (location.hash === '#splash') next(); }, 6000);
  screen('splash', html, {
    start: () => { clearTimeout(splash.timer); next(); },
    replay: () => { clearTimeout(splash.timer); rerender(); },
  }, {}, { full: true });
}

// ---------------- login ----------------
let showRestore = false;
export function login() {
  const ui = state.settings.ui;
  const html = `<div class="stack" style="max-width:520px;margin:0 auto">
    <div style="width:56px;height:56px;border-radius:16px;background:#4338CA;display:flex;align-items:center;justify-content:center;margin-top:24px">${ICON.logo}</div>
    <h1 class="h1">LinguaCode</h1>
    <p class="muted" style="margin:0;line-height:1.5">5 языков и 4 языка программирования — по плану, каждый день. Все данные хранятся на этом телефоне.</p>
    <div class="row wrap">${['Привет', 'Salom', 'Hello', 'Merhaba'].map((x) => `<span class="chip">${x}</span>`).join('')}<span class="chip ar">مرحبا</span><span class="chip zh">你好</span></div>
    <label class="field">${esc(t('name'))}<input type="text" id="f-name" autocomplete="name" maxlength="40" placeholder="Саидахрор"></label>
    <label class="field">${esc(t('email'))}<input type="email" id="f-email" autocomplete="email" maxlength="80" placeholder="name@mail.com"></label>
    <button class="btn primary" data-act="create">${esc(t('create'))}</button>
    <button class="btn" data-act="toggleRestore">${esc(t('restore'))}</button>
    ${showRestore ? `<div class="card stack-s"><span class="small muted">Вставьте код резервной копии из «Профиль → Резервная копия».</span><textarea id="f-backup" placeholder="Код копии"></textarea><button class="btn" data-act="restore">Восстановить</button></div>` : ''}
    <div class="stack-s"><span class="small muted">${esc(t('uiLang'))}</span>
      <div class="seg" style="grid-template-columns:repeat(3,1fr)">
        ${[['ru', 'Русский'], ['en', 'English'], ['ar', 'العربية']].map(([k, l]) => `<button data-act="ui" data-v="${k}" class="${ui === k ? 'on' : ''}">${l}</button>`).join('')}
      </div>
    </div>
  </div>`;
  screen('login', html, {
    create: () => {
      const name = document.getElementById('f-name').value.trim();
      const email = document.getElementById('f-email').value.trim();
      if (!name) { toast('Введите имя'); document.getElementById('f-name').focus(); return; }
      state.profile = { name, email, avatar: 'ar1', photo: null, status: 'Учусь каждый день', statusColor: '#15803D', created: isoDay() };
      state.startDate = isoDay();
      save();
      go('#home');
    },
    toggleRestore: () => { showRestore = !showRestore; rerender(); },
    restore: async () => {
      try {
        const { importBackup } = await import('./store.js');
        importBackup(document.getElementById('f-backup').value);
        toast('Прогресс восстановлен');
        location.hash = '#home';
        location.reload();
      } catch (e) { toast('Код не подошёл — проверьте, что скопирован целиком'); }
    },
    ui: (el) => { state.settings.ui = el.dataset.v; save(); setLang(el.dataset.v); rerender(); },
  });
}

// ---------------- home ----------------
export function home() {
  const c = getContent();
  const d = currentDay();
  const dd = dayData(d);
  const s = state.settings;
  const wdg = s.widgets;
  const p = state.profile;
  const today = state.days[d] || {};
  const due = dueWords().length;
  const itDays = Object.values(state.days).filter((x) => x.it).length;
  const secDone = Object.values(state.sec).filter(Boolean).length;
  const secNext = c.security.find((x) => x.week <= weekOf(d) && !state.sec[x.n]);
  const firstWord = dd && dd.day.words[0];
  const itd = c.it.find((x) => x.d === d);
  const online = navigator.onLine;
  const upd = state.update.app;
  const plan = [
    { id: 'lang', done: !!today.lang, title: isTestDay(d) ? `Тест недели ${weekOf(d)}` : t('planLang'), sub: dd ? `${dd.day.words.map((x) => x.ru).join(', ')}${dd.day.review.length ? ` · повтор: ${dd.day.review.slice(0, 3).join(', ')}` : ''}` : '', href: `#lesson/${d}` },
    { id: 'it', done: !!today.it, title: t('planIt'), sub: itd ? `${itd.title}: Java → Python → C++ → JavaScript` : '', href: `#itday/${d}` },
    { id: 'rev', done: due === 0, title: t('planReview'), sub: due ? `${due} карточек по графику` : 'на сегодня всё повторено', href: '#review', noCheck: true },
  ];
  if (secNext) plan.push({ id: 'sec', done: false, title: t('planSec'), sub: `Урок ${secNext.n}: ${secNext.title}`, href: '#security', noCheck: true });

  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    <div class="between">
      <div class="stack-s" style="gap:2px">
        <span class="row small muted" style="gap:8px">${esc(t(greetingKey()))}
          <span class="badge ${online ? 'ok' : 'warn'}"><span class="dot"></span>${esc(t(online ? 'online' : 'offline'))}</span></span>
        <span class="h2">${esc(p.name)}</span>
      </div>
      <div class="row">
        <a class="iconbtn" href="#settings" aria-label="${esc(t('screen'))}">${ICON.grid}</a>
        <a href="#profile" aria-label="${esc(t('profile'))}" style="display:flex">${avatarHTML(p.avatar, 44, p.photo)}</a>
      </div>
    </div>
    ${upd ? `<div class="banner"><div class="grow small"><b>${esc(t('update', { v: upd.version }))}</b><br>Установка поверх текущей — прогресс сохранится</div><button class="btn" data-act="download">${esc(t('download'))}</button></div>` : ''}
    ${wdg.streak ? `<a class="card link stack-s" href="#plan">
      <div class="between"><span class="h3">${esc(t('dayOf', { n: d }))}</span><span class="small" style="color:var(--warn);font-weight:600">${esc(t('series', { n: streak() }))}</span></div>
      <div class="bar"><i style="width:${Math.round((d / 60) * 100)}%"></i></div>
      <div class="grid3">
        <div><div class="h2">${learnedCount()}</div><div class="tiny muted">${esc(t('concepts'))}</div></div>
        <div><div class="h2">${itDays}</div><div class="tiny muted">${esc(t('itTopics'))}</div></div>
        <div><div class="h2">${secDone}</div><div class="tiny muted">${esc(t('secLessons'))}</div></div>
      </div></a>` : ''}
    ${wdg.word && firstWord ? `<a class="card link stack-s" href="#lesson/${d}">
      <div class="between"><span class="label">${esc(t('wordOfDay'))}</span><span class="tiny muted">${esc(t('tapToLearn'))}</span></div>
      <span class="big-word" style="font-size:28px">${esc(firstWord.ru)}</span>
      ${firstWord.en ? `<div class="grid2 small">${LANGS.map(([k, L]) => `<span><b class="tiny muted" style="margin-inline-end:6px">${L}</b>${wordValue(firstWord, k)}</span>`).join('')}</div>` : `<span class="small muted">Перевод этих слов придёт с обновлением контента — или впишите свой на уроке.</span>`}
    </a>` : ''}
    ${wdg.plan ? `<div class="card"><div class="label" style="margin-bottom:6px">${esc(t('todayPlan'))}</div>
      ${plan.map((x) => `<div class="check ${x.done ? 'done' : ''}">
        ${x.noCheck ? `<span style="width:22px;flex:none;text-align:center;color:${x.done ? 'var(--ok)' : 'var(--muted)'}">${x.done ? '✓' : '•'}</span>` : `<input type="checkbox" data-ch="mark" data-k="${x.id}" ${x.done ? 'checked' : ''} aria-label="${esc(x.title)}">`}
        <a href="${x.href}" class="grow" style="text-decoration:none;color:inherit"><div class="t">${esc(x.title)}</div><div class="s">${esc(x.sub)}</div></a></div>`).join('')}
    </div>` : ''}
    ${wdg.code ? `<a class="dark-card between" href="#itday/${d}" style="text-decoration:none">
      <span class="stack-s" style="gap:2px"><span class="tiny" style="color:#A3A8C3">${esc(t('console'))} · День ${d}</span><span style="font-family:var(--mono);font-size:14px">${esc(itd ? itd.title : '')}</span></span>
      <span style="width:22px;height:22px">${ICON.play}</span></a>` : ''}
    ${wdg.safe && secNext ? `<a class="card link stack-s" href="#security"><span class="label">${esc(t('safeTip'))}</span><span class="h3">${esc(secNext.title)}</span><span class="small muted" style="line-height:1.45">${esc(secNext.text)}</span></a>` : ''}
    <div class="grid2">
      <a class="btn" href="#plan">${esc(t('allPlan'))}</a>
      <a class="btn" href="#review">${esc(t('review'))}${due ? ` · ${due}` : ''}</a>
      <a class="btn" href="#project">Проект: визитка</a>
      <a class="btn" href="#security">${esc(t('security'))}</a>
    </div>
  </div>`;
  screen('home', html, {
    download: () => openUrl(upd.url),
    mark: (el) => {
      const x = state.days[d] || (state.days[d] = {});
      x[el.dataset.k] = el.checked;
      save();
      rerender();
    },
  }, {}, { tab: 'home', keepScroll: true });
}

// ---------------- plan ----------------
export function plan() {
  const c = getContent();
  const cur = currentDay();
  const html = `${header(esc(t('allPlan')), '#home', `<span class="small muted">Сегодня: день ${cur}. Нажмите на день, чтобы открыть урок.</span>`)}
  <div class="stack" style="max-width:640px;margin:0 auto">
  ${c.weeks.map((w) => `<div class="card"><div class="h3" style="margin-bottom:4px">Неделя ${w.n}. ${esc(w.title)}</div>
    ${[...w.days.map((x) => x.d), w.n * 7].map((d) => {
      const dd = w.days.find((x) => x.d === d);
      const it = c.it.find((x) => x.d === d);
      const st = state.days[d] || {};
      return `<div class="check ${st.lang && st.it ? 'done' : ''}" style="${d === cur ? 'background:var(--accent-soft);margin:0 -10px;padding-inline:10px;border-radius:10px' : ''}">
        <span style="width:30px;flex:none;font-weight:700">${d}</span>
        <a class="grow" href="#lesson/${d}" style="text-decoration:none;color:inherit"><div class="t">${dd ? esc(dd.topic) : `Тест недели ${w.n}`}</div><div class="s">${it ? 'IT: ' + esc(it.title) : ''}</div></a>
        <span class="row tiny muted" style="gap:6px"><span class="badge ${st.lang ? 'ok' : ''}">Я</span><span class="badge ${st.it ? 'ok' : ''}">IT</span></span>
      </div>`;
    }).join('')}</div>`).join('')}
  <div class="card"><div class="h3">Дни 57–60. Итоговое закрепление</div>
    ${[57, 58, 59, 60].map((d) => { const it = c.it.find((x) => x.d === d); const st = state.days[d] || {}; return `<div class="check ${st.lang && st.it ? 'done' : ''}"><span style="width:30px;font-weight:700">${d}</span><a class="grow" href="${d === 59 ? '#test/final' : `#itday/${d}`}" style="text-decoration:none;color:inherit"><div class="t">${d === 59 ? 'Итоговый тест' : d === 60 ? 'Деловое письмо и рассказ о себе' : 'Повторение недель ' + (d === 57 ? '1–4' : '5–8')}</div><div class="s">IT: ${esc(it.title)}</div></a></div>`; }).join('')}
  </div></div>`;
  screen('plan', html, {}, {}, { tab: 'langs' });
}

// ---------------- lesson ----------------
const L = { day: 0, idx: 0, tab: 'ex', finished: false };
export function lesson(params) {
  const d = Number(params[0]) || currentDay();
  if (isTestDay(d)) return go(d > 56 ? (d === 59 ? '#test/final' : '#review') : `#test/${weekOf(d)}`);
  if (L.day !== d) Object.assign(L, { day: d, idx: 0, tab: 'ex', finished: false });
  const dd = dayData(d);
  if (!dd) return go('#plan');
  const { week, day } = dd;
  const words = day.words;
  if (L.finished || L.idx >= words.length) return lessonDone(d, dd);
  const id = `${d}:${L.idx}`;
  const word = wordWithNotes(id, words[L.idx]);
  const own = state.notes[id] || {};
  const reviewWords = day.review.map((ru) => findWord(ru)).filter(Boolean);
  const tabs = [['ex', 'Примеры'], ['rev', 'Повтор'], ['gr', 'Грамматика']];
  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    <div class="header" style="margin:0">
      <a class="iconbtn" href="#plan" aria-label="${esc(t('back'))}">${ICON.back}</a>
      <div class="grow stack-s" style="gap:6px"><span class="small muted">День ${d} · ${esc(day.topic)} · слово ${L.idx + 1} из ${words.length}</span>
        <div class="bar" style="height:6px"><i style="width:${Math.round(((L.idx + 1) / words.length) * 100)}%"></i></div></div>
    </div>
    <div class="card stack-s">
      <div class="between"><span class="big-word">${esc(word.ru)}</span>
        <button class="iconbtn" data-act="say" data-l="ru" data-t="${esc(word.ru)}" aria-label="Озвучить по-русски" style="border-radius:22px">${ICON.speaker}</button></div>
      ${word.note ? `<span class="small muted" style="line-height:1.45">${esc(word.note)}</span>` : ''}
      <div class="list">
        ${LANGS.map(([k, Lb]) => {
          const has = !!words[L.idx][k];
          const val = has ? wordValue(words[L.idx], k) : '';
          return `<div class="wordrow"><b class="tiny muted">${Lb}</b>
            <span>${has ? val : `<input type="text" data-in="note" data-k="${k}" value="${esc(own[k] || '')}" placeholder="впишите свой перевод" aria-label="Перевод: ${Lb}" ${k === 'ar' ? 'dir="rtl"' : ''}>`}</span>
            ${k !== 'uz' && (has || own[k]) ? `<button class="iconbtn" data-act="say" data-l="${k}" data-t="${esc(words[L.idx][k] || own[k])}" aria-label="Озвучить: ${Lb}" style="width:38px;height:38px;border-radius:19px">${ICON.speaker}</button>` : '<span></span>'}</div>`;
        }).join('')}
      </div>
    </div>
    <div class="seg" style="grid-template-columns:repeat(3,1fr)">${tabs.map(([k, l]) => `<button data-act="tab" data-v="${k}" class="${L.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="card">
      ${L.tab === 'ex' ? (day.examples.length ? day.examples.map(exampleBlock).join('<hr style="border:0;border-top:1px solid var(--line);margin:12px 0">') : '<span class="small muted">Составьте 3 своих примера с этим словом: бытовой, рабочий и устойчивое выражение.</span>') : ''}
      ${L.tab === 'rev' ? (reviewWords.length ? `<div class="small muted" style="margin-bottom:6px">Используйте эти слова в своих примерах:</div>${reviewWords.map((r) => `<div class="small" style="padding:4px 0"><b>${esc(r.ru)}</b> — ${r.en ? `${esc(r.en)} · ${esc(r.tr)} · <span class="ar">${esc(r.ar)}</span> · <span class="zh">${esc(r.zh)}</span>` : '<span class="muted">перевод в уроке</span>'}</div>`).join('')}` : '<span class="small muted">Первый день — повторять пока нечего.</span>') : ''}
      ${L.tab === 'gr' ? `<div class="stack-s small" style="line-height:1.45"><div><b>EN:</b> ${esc(week.grammar.en)}</div><div><b>TR:</b> ${esc(week.grammar.tr)}</div><div><b>AR:</b> ${esc(week.grammar.ar)}</div><div><b>ZH:</b> ${esc(week.grammar.zh)}</div></div>` : ''}
    </div>
    <div class="btns">
      <button class="btn" data-act="again">${esc(t('repeat'))}</button>
      <button class="btn primary" data-act="know">${esc(t('know'))}</button>
    </div>
  </div>`;
  screen('lesson', html, {
    say: (el) => speak(el.dataset.t, el.dataset.l),
    tab: (el) => { L.tab = el.dataset.v; rerender(); },
    know: () => { markWord(id, true); L.idx++; rerender(); },
    again: () => { markWord(id, false); L.idx++; rerender(); },
  }, {
    note: (el) => {
      const n = state.notes[id] || (state.notes[id] = {});
      n[el.dataset.k] = el.value.trim();
      save();
    },
  }, { tab: 'langs' });
}

function lessonDone(d, dd) {
  const st = state.days[d] || {};
  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    ${header(`День ${d} пройден`, '#plan', `<span class="small muted">${esc(dd.day.topic)} · ${dd.day.words.length} понятий</span>`)}
    <div class="card stack-s">
      <span class="h3">Закрепите примерами</span>
      <span class="small muted" style="line-height:1.45">Напишите 3 примера на каждое слово, используя слова из «Повтора». Потом отметьте день.</span>
      <textarea data-in="ex" placeholder="Мои примеры…">${esc(state.examples[d] || '')}</textarea>
    </div>
    <label class="card row" style="cursor:pointer"><input type="checkbox" data-ch="mark" ${st.lang ? 'checked' : ''}><span class="grow"><b>День ${d} выполнен</b><br><span class="small muted">карточки, примеры и повтор</span></span></label>
    <div class="btns"><button class="btn" data-act="again">Пройти снова</button><a class="btn primary" href="#lesson/${d + 1}">${esc(t('next'))}</a></div>
  </div>`;
  screen('lesson', html, {
    again: () => { L.idx = 0; L.finished = false; rerender(); },
    mark: (el) => { (state.days[d] || (state.days[d] = {})).lang = el.checked; save(); toast(el.checked ? 'День отмечен' : 'Отметка снята'); },
  }, { ex: (el) => { state.examples[d] = el.value; save(); } }, { tab: 'langs' });
}

// ---------------- review ----------------
const R = { queue: null, show: false };
export function review() {
  if (!R.queue) R.queue = dueWords();
  const c = getContent();
  const id = R.queue[0];
  let body;
  if (!id) {
    R.queue = null;
    body = `<div class="card stack-s"><span class="h3">На сегодня всё повторено</span><span class="small muted" style="line-height:1.45">Карточки возвращаются через 1, 2, 4, 7, 14 и 30 дней. Выучено понятий: ${learnedCount()}.</span><a class="btn primary" href="#lesson/${currentDay()}">К уроку дня</a></div>`;
  } else {
    const [d, i] = id.split(':').map(Number);
    const dd = dayData(d);
    const word = dd && wordWithNotes(id, dd.day.words[i]);
    body = word ? `<div class="card stack-s"><span class="small muted">Осталось: ${R.queue.length}</span><span class="big-word">${esc(word.ru)}</span>
      ${R.show ? `<div class="list">${LANGS.map(([k, Lb]) => `<div class="wordrow"><b class="tiny muted">${Lb}</b><span>${word[k] ? (dd.day.words[i][k] ? wordValue(dd.day.words[i], k) : esc(word[k])) : '<span class="muted small">—</span>'}</span><span></span></div>`).join('')}</div>` : '<span class="small muted">Вспомните перевод на 5 языков, затем откройте ответ.</span>'}
    </div>
    ${R.show ? `<div class="btns"><button class="btn" data-act="again">${esc(t('repeat'))}</button><button class="btn primary" data-act="know">${esc(t('know'))}</button></div>` : '<button class="btn primary" data-act="show">Показать ответ</button>'}` : '';
    if (!word) { R.queue.shift(); return review(); }
  }
  void c;
  screen('review', `<div class="stack" style="max-width:640px;margin:0 auto">${header(esc(t('review')), '#home')}${body}</div>`, {
    show: () => { R.show = true; rerender(); },
    know: () => { markWord(id, true); R.queue.shift(); R.show = false; rerender(); },
    again: () => { markWord(id, false); R.queue.push(R.queue.shift()); R.show = false; rerender(); },
  }, {}, { tab: 'langs' });
}

// ---------------- tests ----------------
export function tests() {
  const c = getContent();
  const rows = [...c.weeks.map((w) => ({ id: String(w.n), title: `Неделя ${w.n}. ${w.title}` })), { id: 'final', title: 'Итоговый тест (день 59)' }];
  const html = `${header(esc(t('tests')), '', '<span class="small muted">Слова, переводы и предложения по пройденным темам</span>')}
  <div class="stack" style="max-width:640px;margin:0 auto">
    ${rows.map((r) => { const s = state.tests[r.id]; return `<a class="card link between" href="#test/${r.id}"><span class="grow"><span class="h3">${esc(r.title)}</span><br><span class="small muted">${s ? `Результат: ${s.score} из ${s.total} · ${s.date}` : 'Ещё не пройден'}</span></span>${s ? `<span class="badge ${s.score / s.total >= 0.8 ? 'ok' : 'warn'}">${Math.round((s.score / s.total) * 100)}%</span>` : ICON.chev}</a>`; }).join('')}
  </div>`;
  screen('tests', html, {}, {}, { tab: 'tests' });
}

const T = { id: null, qs: [], i: 0, picked: null, score: 0, phase: 'mcq' };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function buildQuestions(weekId) {
  const c = getContent();
  const upto = weekId === 'final' ? 8 : Number(weekId);
  const pool = [];
  for (const w of c.weeks) {
    if (w.n > upto) break;
    w.days.forEach((d) => d.words.forEach((x, i) => {
      const full = wordWithNotes(`${d.d}:${i}`, x);
      if (full.en && full.tr) pool.push({ ...full, week: w.n });
    }));
  }
  const own = pool.filter((x) => weekId === 'final' || x.week === upto);
  const base = own.length >= 4 ? own : pool;
  if (pool.length < 4) return [];
  const langs = ['en', 'tr', 'ar', 'zh', 'uz'].filter((k) => base.every((x) => x[k]));
  return shuffle([...base]).slice(0, 10).map((x, n) => {
    const k = langs[n % langs.length] || 'en';
    const wrong = shuffle(pool.filter((y) => y.ru !== x.ru && y[k])).slice(0, 3).map((y) => y[k]);
    return { ru: x.ru, k, answer: x[k], options: shuffle([x[k], ...wrong]) };
  });
}

export function test(params) {
  const id = params[0] || String(weekOf(currentDay()));
  const c = getContent();
  const week = c.weeks.find((w) => String(w.n) === id);
  if (T.id !== id) Object.assign(T, { id, qs: buildQuestions(id), i: 0, picked: null, score: 0, phase: 'mcq' });
  if (!T.qs.length) T.phase = 'sent';
  const names = { en: 'английский', tr: 'турецкий', ar: 'арабский', zh: 'китайский', uz: 'узбекский' };
  let body;
  if (T.phase === 'mcq') {
    const q = T.qs[T.i];
    body = `<div class="small muted">Вопрос ${T.i + 1} из ${T.qs.length} · правильно: ${T.score}</div>
      <div class="bar" style="height:6px"><i style="width:${Math.round((T.i / T.qs.length) * 100)}%"></i></div>
      <div class="stack-s"><span class="small muted">Переведите на ${names[q.k]}</span><span class="big-word">«${esc(q.ru)}»</span></div>
      <div class="stack-s">${q.options.map((o, n) => {
        let cls = '';
        if (T.picked !== null && o === q.answer) cls = 'right';
        else if (T.picked === n) cls = 'wrong';
        return `<button class="opt ${cls}" data-act="pick" data-n="${n}"><span class="${q.k === 'ar' ? 'ar' : q.k === 'zh' ? 'zh' : ''}">${esc(o)}</span><span class="small">${cls === 'right' ? 'верно' : cls === 'wrong' ? 'ваш ответ' : ''}</span></button>`;
      }).join('')}</div>
      ${T.picked !== null ? `<button class="btn primary" data-act="next">${T.i + 1 < T.qs.length ? esc(t('next')) : 'К предложениям'}</button>` : ''}`;
  } else {
    const sent = id === 'final' ? c.weeks.flatMap((w) => w.test.slice(0, 1)).concat(c.weeks.slice(-2).flatMap((w) => w.test.slice(1, 2))) : week.test;
    body = `${T.qs.length ? `<div class="card"><span class="h3">Слова: ${T.score} из ${T.qs.length}</span></div>` : '<div class="card small muted">Для этой недели переводы ещё не загружены — тест состоит из предложений. Впишите переводы слов в уроках, и появятся вопросы.</div>'}
      <div class="card stack-s"><span class="h3">Переведите на все 4 языка</span><span class="small muted" style="line-height:1.45">Письменно или вслух. Отметьте предложения, которые перевели без подсказки. Сверить можно в Reverso Context или со мной.</span>
      ${sent.map((s, n) => `<label class="check"><input type="checkbox" data-ch="sent" data-n="${n}"><span class="grow"><span class="t" style="text-decoration:none;color:var(--ink)">${esc(s)}</span></span></label>`).join('')}</div>
      <button class="btn primary" data-act="finish">Сохранить результат</button>`;
  }
  const title = id === 'final' ? 'Итоговый тест' : `Тест недели ${id}`;
  screen('test', `<div class="stack" style="max-width:640px;margin:0 auto">${header(esc(title), '#tests', week ? `<span class="small muted">${esc(week.title)}</span>` : '')}${body}</div>`, {
    pick: (el) => {
      if (T.picked !== null) return;
      T.picked = Number(el.dataset.n);
      const q = T.qs[T.i];
      if (q.options[T.picked] === q.answer) T.score++;
      rerender();
    },
    next: () => {
      T.picked = null;
      if (T.i + 1 < T.qs.length) T.i++;
      else T.phase = 'sent';
      rerender();
    },
    finish: () => {
      const sentOk = document.querySelectorAll('[data-ch=sent]:checked').length;
      const sentAll = document.querySelectorAll('[data-ch=sent]').length;
      state.tests[id] = { score: T.score + sentOk, total: T.qs.length + sentAll, date: isoDay() };
      if (id !== 'final') { const d = Number(id) * 7; (state.days[d] || (state.days[d] = {})).lang = true; }
      save();
      T.id = null;
      toast('Результат сохранён');
      go('#tests');
    },
  }, {}, { tab: 'tests' });
}
