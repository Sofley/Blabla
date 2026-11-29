import { state, save, getContent, currentDay } from './store.js';
import { screen, header, rerender } from './core.js';
import { t } from './i18n.js';
import { esc, ICON, toast } from './util.js';
import { runJs, runPython, checkJsSyntax, pythonLoaded } from './services.js';

const PL = [['java', 'Java'], ['py', 'Python'], ['cpp', 'C++'], ['js', 'JavaScript']];

// ---------------- IT list ----------------
export function it() {
  const c = getContent();
  const cur = currentDay();
  const weeks = Array.from({ length: 9 }, (_, i) => i + 1);
  const html = `${header('IT: 60 дней', '', '<span class="small muted">Одна тема — одна задача на 4 языках</span>')}
  <div class="stack" style="max-width:640px;margin:0 auto">
    <div class="grid2">
      <a class="btn" href="#sandbox">Песочница</a>
      <a class="btn" href="#trace">Код по шагам</a>
      <a class="btn" href="#project">Проект: визитка</a>
      <a class="btn" href="#security">Безопасность</a>
    </div>
    ${weeks.map((w) => {
      const days = c.it.filter((x) => (w < 9 ? Math.ceil(x.d / 7) === w && x.d <= 56 : x.d > 56));
      if (!days.length) return '';
      return `<div class="card"><div class="h3" style="margin-bottom:4px">${w < 9 ? `Неделя ${w}` : 'Финальный проект'}</div>
      ${days.map((x) => {
        const st = state.it[x.d] || {};
        const n = PL.filter(([k]) => st[k]).length;
        const done = !!(state.days[x.d] || {}).it;
        return `<a class="check ${done ? 'done' : ''}" href="#itday/${x.d}" style="text-decoration:none;color:inherit;${x.d === cur ? 'background:var(--accent-soft);margin:0 -10px;padding-inline:10px;border-radius:10px' : ''}">
          <span style="width:30px;flex:none;font-weight:700">${x.d}</span>
          <span class="grow"><div class="t">${esc(x.title)}</div><div class="s">${esc(x.task)}</div></span>
          <span class="badge ${n === 4 ? 'ok' : n ? 'warn' : ''}">${n}/4</span></a>`;
      }).join('')}</div>`;
    }).join('')}
  </div>`;
  screen('it', html, {}, {}, { tab: 'it' });
}

export function itday(params) {
  const c = getContent();
  const d = Number(params[0]) || currentDay();
  const x = c.it.find((y) => y.d === d);
  if (!x) return it();
  const st = state.it[d] || {};
  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    ${header(`День ${d}: ${esc(x.title)}`, '#it')}
    <div class="card stack-s"><span class="label">Задача дня</span><span style="line-height:1.5">${esc(x.task)}</span>
      ${x.review ? `<span class="small muted">Повтор: ${esc(x.review)} — используйте это в решении</span>` : ''}</div>
    <div class="card"><div class="label" style="margin-bottom:4px">Решено на языках</div>
      ${PL.map(([k, l]) => `<label class="check ${st[k] ? 'done' : ''}"><input type="checkbox" data-ch="lang" data-k="${k}" ${st[k] ? 'checked' : ''}><span class="grow"><span class="t">${l}</span></span></label>`).join('')}
      <div class="small muted" style="margin-top:6px">Галочка за день ставится, когда задача работает на всех 4 языках и в решении есть тема из «Повтора».</div>
    </div>
    <div class="grid2">
      <a class="btn primary" href="#sandbox/js/${d}">Решать на JavaScript</a>
      <a class="btn" href="#sandbox/py/${d}">Решать на Python</a>
    </div>
    ${d === 9 ? '<a class="btn" href="#trace">Разбор этой задачи по шагам</a>' : ''}
    <div class="grid2"><a class="btn" href="#itday/${Math.max(1, d - 1)}">← День ${Math.max(1, d - 1)}</a><a class="btn" href="#itday/${Math.min(60, d + 1)}">День ${Math.min(60, d + 1)} →</a></div>
  </div>`;
  screen('itday', html, {
    lang: (el) => {
      const s = state.it[d] || (state.it[d] = {});
      s[el.dataset.k] = el.checked;
      const all = PL.every(([k]) => s[k]);
      (state.days[d] || (state.days[d] = {})).it = all;
      save();
      if (all) toast('День по IT выполнен');
      rerender();
    },
  }, {}, { tab: 'it', keepScroll: true });
}

// ---------------- step-by-step trace (day 9) ----------------
const CODE = {
  java: ['int[] batches = {120, 250, 80, 300};', 'int total = 0;', 'for (int kg : batches) {', '    total += kg;', '}', 'System.out.println("Всего: " + total + " кг");', 'System.out.println("Среднее: " + (double) total / batches.length + " кг");'],
  py: ['batches = [120, 250, 80, 300]', 'total = 0', 'for kg in batches:', '    total += kg', 'print(f"Всего: {total} кг")', 'print(f"Среднее: {total / len(batches)} кг")'],
  cpp: ['std::vector<int> batches = {120, 250, 80, 300};', 'int total = 0;', 'for (int kg : batches) {', '    total += kg;', '}', 'std::cout << "Всего: " << total << " кг\\n";', 'std::cout << "Среднее: " << static_cast<double>(total) / batches.size() << " кг\\n";'],
  js: ['const batches = [120, 250, 80, 300];', 'let total = 0;', 'for (const kg of batches) {', '  total += kg;', '}', 'console.log(`Всего: ${total} кг`);', 'console.log(`Среднее: ${total / batches.length} кг`);'],
};
const TRACE = [
  { l: 1, total: null, kg: null, idx: -1, out: 0, msg: 'Создан список batches: 4 партии малины в кг.' },
  { l: 2, total: 0, kg: null, idx: -1, out: 0, msg: 'Переменная total = 0 — здесь будем копить сумму.' },
  { l: 3, total: 0, kg: 120, idx: 0, out: 0, msg: 'Цикл берёт первую партию: kg = 120.' },
  { l: 4, total: 120, kg: 120, idx: 0, out: 0, msg: 'total = 0 + 120 = 120' },
  { l: 3, total: 120, kg: 250, idx: 1, out: 0, msg: 'Следующая партия: kg = 250.' },
  { l: 4, total: 370, kg: 250, idx: 1, out: 0, msg: 'total = 120 + 250 = 370' },
  { l: 3, total: 370, kg: 80, idx: 2, out: 0, msg: 'Следующая партия: kg = 80.' },
  { l: 4, total: 450, kg: 80, idx: 2, out: 0, msg: 'total = 370 + 80 = 450' },
  { l: 3, total: 450, kg: 300, idx: 3, out: 0, msg: 'Последняя партия: kg = 300.' },
  { l: 4, total: 750, kg: 300, idx: 3, out: 0, msg: 'total = 450 + 300 = 750. Партии закончились — выходим из цикла.' },
  { l: 5, total: 750, kg: 300, idx: -1, out: 1, msg: 'Печатаем сумму.' },
  { l: 6, total: 750, kg: 300, idx: -1, out: 2, msg: 'Среднее = 750 / 4 = 187.5. В Java и C++ нужно привести к double, иначе дробь потеряется.' },
];
const TR = { lang: 'py', step: 0 };
export function trace() {
  const s = TRACE[TR.step];
  const map = TR.lang === 'py' ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 6, 7];
  const active = map[s.l - 1];
  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    ${header('Код по шагам', '#it', '<span class="small muted">День 9 · цикл for · общий вес партий</span>')}
    <div class="seg" style="grid-template-columns:repeat(4,1fr)">${PL.map(([k, l]) => `<button data-act="lang" data-v="${k}" class="${TR.lang === k ? 'on' : ''}">${l === 'JavaScript' ? 'JS' : l}</button>`).join('')}</div>
    <div class="dark-card" style="padding:10px 0"><div class="code">${CODE[TR.lang].map((line, i) => `<div class="cline ${i + 1 === active ? 'on' : ''}"><span class="n">${i + 1}</span><span>${esc(line)}</span></div>`).join('')}</div></div>
    <div class="dark-card stack-s">
      <span class="tiny" style="font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#A3A8C3">Что происходит в памяти</span>
      <div class="row" style="font-family:var(--mono)"><span class="tiny" style="width:64px;color:#A3A8C3">batches</span><div class="cells grow">${[120, 250, 80, 300].map((v, i) => `<span class="${i === s.idx ? 'on' : ''}">${v}</span>`).join('')}</div></div>
      <div class="grid2" style="font-family:var(--mono);font-size:14px"><span style="padding:8px 10px;border-radius:10px;background:#1B2042">kg = <b style="color:#FCD34D">${s.kg ?? '—'}</b></span><span style="padding:8px 10px;border-radius:10px;background:#1B2042">total = <b style="color:#A5B4FC">${s.total ?? '—'}</b></span></div>
      <span class="small" style="color:#D3D6E6;line-height:1.4">${esc(s.msg)}</span>
    </div>
    <div class="out">${['Всего: 750 кг', 'Среднее: 187.5 кг'].slice(0, s.out).map(esc).join('\n') || '<span style="color:#7F85A3">Вывод появится здесь</span>'}</div>
    <div class="row"><button class="btn" data-act="back">Назад</button><button class="btn primary grow" data-act="next">${TR.step === TRACE.length - 1 ? 'Готово' : 'Шаг ▸'}</button><button class="btn" data-act="reset">Сброс</button></div>
    <span class="small muted" style="text-align:center">Шаг ${TR.step + 1} из ${TRACE.length}</span>
  </div>`;
  screen('trace', html, {
    lang: (el) => { TR.lang = el.dataset.v; rerender(); },
    next: () => { TR.step = Math.min(TRACE.length - 1, TR.step + 1); rerender(); },
    back: () => { TR.step = Math.max(0, TR.step - 1); rerender(); },
    reset: () => { TR.step = 0; rerender(); },
  }, {}, { tab: 'it', keepScroll: true });
}

// ---------------- sandbox ----------------
const TEMPLATES = {
  js: '// JavaScript — работает без интернета\nconst batches = [120, 250, 80, 300];\nlet total = 0;\nfor (const kg of batches) {\n  total += kg;\n}\nconsole.log(`Всего: ${total} кг`);\n',
  py: '# Python — при первом запуске нужен интернет\nbatches = [120, 250, 80, 300]\ntotal = 0\nfor kg in batches:\n    total += kg\nprint(f"Всего: {total} кг")\n',
  java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, Milan Agro!");\n    }\n}\n',
  cpp: '#include <iostream>\n\nint main() {\n    std::cout << "Hello, Milan Agro!\\n";\n    return 0;\n}\n',
};
let out = [];
let running = false;
export function sandbox(params) {
  const lang = ['js', 'py', 'java', 'cpp'].includes(params[0]) ? params[0] : state.sandbox.lang || 'js';
  const day = Number(params[1]) || 0;
  state.sandbox.lang = lang;
  const c = getContent();
  const task = day ? c.it.find((x) => x.d === day) : null;
  const key = `code_${lang}`;
  let code = state.sandbox[key];
  if (!code) code = TEMPLATES[lang];
  if (task && !state.sandbox[`${key}_${day}`]) code = (lang === 'py' || lang === 'js' ? `${lang === 'py' ? '#' : '//'} День ${day}: ${task.title}\n${lang === 'py' ? '#' : '//'} ${task.task}\n\n` : '') + TEMPLATES[lang];
  if (task && state.sandbox[`${key}_${day}`]) code = state.sandbox[`${key}_${day}`];
  const canRun = lang === 'js' || lang === 'py';
  const html = `<div class="stack" style="max-width:720px;margin:0 auto">
    ${header('Песочница', task ? `#itday/${day}` : '#it', `<span class="small muted">${task ? `День ${day}: ${esc(task.title)}` : 'Пишите код и запускайте'}</span>`)}
    <div class="seg" style="grid-template-columns:repeat(4,1fr)">${PL.map(([k, l]) => `<button data-act="lang" data-v="${k}" class="${lang === k ? 'on' : ''}">${l === 'JavaScript' ? 'JS' : l}</button>`).join('')}</div>
    <textarea class="editor" id="ed" data-in="code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Код">${esc(code)}</textarea>
    ${canRun ? `<div class="row"><button class="btn" data-act="check">Синтаксис</button><button class="btn primary grow" data-act="run" ${running ? 'disabled' : ''}>${running ? 'Выполняется…' : esc(t('run'))}</button><button class="btn" data-act="clear">Очистить</button></div>`
      : `<div class="card small" style="line-height:1.45">Запуск ${lang === 'java' ? 'Java' : 'C++'} прямо на телефоне появится в следующих версиях через сервер. Пока пишите код здесь — он сохраняется, — а работу программы смотрите в «Коде по шагам» или запускайте на компьютере.</div>`}
    <div class="out" id="out" aria-live="polite">${out.length ? out.map(([tp, tx]) => `<div class="${tp === 'err' ? 'err' : ''}">${esc(tx)}</div>`).join('') : '<span style="color:#7F85A3">Вывод программы</span>'}</div>
    ${lang === 'py' && !pythonLoaded() ? '<span class="tiny muted">Python загружается из интернета при первом запуске (~12 МБ). JavaScript работает и без сети.</span>' : ''}
    ${lang === 'js' ? '<span class="tiny muted">Ввод с клавиатуры (prompt) в песочнице отключён — задайте данные в переменных.</span>' : ''}
  </div>`;
  const saveCode = (v) => { state.sandbox[task ? `${key}_${day}` : key] = v; save(); };
  const print = (type, text) => {
    out.push([type, text]);
    const el = document.getElementById('out');
    if (el) el.innerHTML = out.map(([tp, tx]) => `<div class="${tp === 'err' ? 'err' : ''}">${esc(tx)}</div>`).join('');
  };
  screen('sandbox', html, {
    lang: (el) => { out = []; location.hash = `#sandbox/${el.dataset.v}${day ? '/' + day : ''}`; },
    clear: () => { out = []; rerender(); },
    check: () => {
      const v = document.getElementById('ed').value;
      if (lang === 'js') { const err = checkJsSyntax(v); out = [[err ? 'err' : 'log', err || 'Синтаксис в порядке']]; rerender(); }
      else { out = []; running = true; rerender(); runPython(`import ast\nast.parse(${JSON.stringify(v)})\nprint("Синтаксис в порядке")`, print).then(() => { running = false; rerender(); }); }
    },
    run: async () => {
      const v = document.getElementById('ed').value;
      saveCode(v);
      out = [];
      running = true;
      rerender();
      if (lang === 'js') {
        const err = checkJsSyntax(v);
        if (err) print('err', err);
        else await runJs(v, print);
      } else {
        await runPython(v, print);
      }
      running = false;
      if (!out.length) out.push(['log', '(программа ничего не вывела)']);
      rerender();
    },
  }, {
    code: (el) => { clearTimeout(sandbox.t); sandbox.t = setTimeout(() => saveCode(el.value), 400); },
  }, { tab: 'it', keepScroll: true });
  const ed = document.getElementById('ed');
  ed.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); const s = ed.selectionStart; ed.setRangeText('  ', s, ed.selectionEnd, 'end'); }
  });
}

// ---------------- project: business card site ----------------
const STARTER = {
  html: `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Имя Фамилия — визитка</title>
</head>
<body>
  <header class="hero">
    <img src="img/photo.jpg" alt="Фото" class="avatar">
    <h1>Имя Фамилия</h1>
    <p id="intro"></p>
    <p id="greeting"></p>
    <button id="theme-toggle" type="button">Тёмная тема</button>
  </header>
  <main>
    <section><h2>Обо мне</h2><p>2–3 предложения о себе.</p></section>
    <section><h2>Чем я занимаюсь</h2><ul id="services-list"></ul></section>
    <section><h2>Контакты</h2><ul id="contacts-list"></ul></section>
  </main>
</body>
</html>`,
  css: `:root { --bg: #f7f7fb; --text: #16181f; --card: #ffffff; --accent: #3b3fbf; }
body.dark { --bg: #11131c; --text: #e8e9f1; --card: #1b1e2b; --accent: #8b90ff; }
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: var(--bg); color: var(--text); line-height: 1.5; }
.hero { text-align: center; padding: 32px 16px 16px; }
.avatar { width: 120px; height: 120px; border-radius: 50%; object-fit: cover; background: #c7d2fe; }
main { max-width: 760px; margin: 0 auto; padding: 0 16px 32px; }
section { background: var(--card); border-radius: 16px; padding: 16px 20px; margin-bottom: 12px; }
a { color: var(--accent); }`,
  js: `// Шаг 2: текст из переменных
const fullName = "Имя Фамилия";
const jobTitle = "менеджер по производству";
document.getElementById("intro").textContent = \`Меня зовут \${fullName}, я \${jobTitle}.\`;

// Шаг 3: приветствие по времени суток
const hour = new Date().getHours();
let greeting = "Добрый вечер!";
if (hour < 12) greeting = "Доброе утро!";
else if (hour < 18) greeting = "Добрый день!";
document.getElementById("greeting").textContent = greeting;

// Шаг 4: услуги из массива
const services = ["Шоковая заморозка ягод", "Экспорт и ВЭД", "Переговоры с клиентами"];
for (const s of services) {
  const li = document.createElement("li");
  li.textContent = s;
  document.getElementById("services-list").appendChild(li);
}

// Шаг 5: контакты
const contacts = [
  { label: "Телефон", href: "tel:+998000000000" },
  { label: "Instagram", href: "https://instagram.com/username" },
  { label: "Telegram", href: "https://t.me/username" }
];
for (const c of contacts) {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.href = c.href;
  a.textContent = c.label;
  if (c.href.startsWith("https://")) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
  li.appendChild(a);
  document.getElementById("contacts-list").appendChild(li);
}

// Шаг 11: тёмная тема
document.getElementById("theme-toggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
});`,
};
const PRJ = { tab: 'html', open: false };
function previewDoc(code, withShim = true) {
  const shim = `<script>try{localStorage.getItem('x')}catch(e){const m={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}})}
document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&!t.dataset.ph){t.dataset.ph=1;t.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#c7d2fe"/><text x="60" y="66" font-size="14" text-anchor="middle" fill="#312e81" font-family="sans-serif">фото</text></svg>')}},true);<\/script>`;
  const js = code.js.replace(/<\/script/gi, '<\\/script');
  let html = code.html.replace(/<link[^>]+href=["']style\.css["'][^>]*>/i, '').replace(/<script[^>]+src=["']script\.js["'][^>]*><\/script>/i, '');
  const pre = withShim ? shim : '';
  html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${pre}<style>${code.css}</style></head>`) : `${pre}<style>${code.css}</style>${html}`;
  html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `<script>${js}<\/script></body>`) : `${html}<script>${js}<\/script>`;
  return html;
}
export function project() {
  const c = getContent();
  if (!state.code) state.code = { ...STARTER };
  const code = state.code;
  const done = c.project.filter((p) => state.project[p.n]).length;
  const html = `<div class="stack" style="max-width:760px;margin:0 auto">
    ${header('Проект: сайт-визитка', '#it', `<span class="small muted">JavaScript · шагов выполнено: ${done} из ${c.project.length}</span>`)}
    <details class="card" id="steps" ${PRJ.open ? 'open' : ''}><summary class="between"><span class="h3">Шаги проекта</span>${ICON.chev}</summary>
      <div style="margin-top:8px">${c.project.map((p) => `<label class="check ${state.project[p.n] ? 'done' : ''}"><input type="checkbox" data-ch="step" data-n="${p.n}" ${state.project[p.n] ? 'checked' : ''}><span class="grow"><div class="t">Шаг ${p.n} (день ${p.day}). ${esc(p.title)}</div><div class="s">${esc(p.task)}</div><div class="s" style="color:var(--warn)">Подсказка: ${esc(p.hint)}</div></span></label>`).join('')}</div>
    </details>
    <div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['html', 'index.html'], ['css', 'style.css'], ['js', 'script.js']].map(([k, l]) => `<button data-act="tab" data-v="${k}" class="${PRJ.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <textarea class="editor" id="ped" data-in="code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Код ${PRJ.tab}">${esc(code[PRJ.tab])}</textarea>
    <div class="row"><button class="btn primary grow" data-act="run">${esc(t('run'))}</button><button class="btn" data-act="copy">Копировать сайт</button><button class="btn" data-act="reset">Образец</button></div>
    <span class="label">Живой предпросмотр</span>
    <iframe class="preview" id="pv" sandbox="allow-scripts" title="Предпросмотр сайта"></iframe>
    <span class="tiny muted">Ваши фото подключатся на настоящем сайте; здесь вместо них заглушка.</span>
  </div>`;
  screen('project', html, {
    tab: (el) => { PRJ.tab = el.dataset.v; rerender(); },
    run: () => { document.getElementById('pv').srcdoc = previewDoc(state.code); },
    reset: () => { if (confirm('Вернуть образец кода? Ваши изменения в этом проекте пропадут.')) { state.code = { ...STARTER }; save(); rerender(); } },
    copy: async () => {
      try { await navigator.clipboard.writeText(previewDoc(state.code, false)); toast('Код сайта скопирован'); }
      catch (_) { toast('Не удалось скопировать'); }
    },
    step: (el) => { state.project[el.dataset.n] = el.checked; save(); },
  }, {
    code: (el) => { state.code[PRJ.tab] = el.value; clearTimeout(project.t); project.t = setTimeout(save, 400); },
  }, { tab: 'it', keepScroll: true });
  document.getElementById('pv').srcdoc = previewDoc(code);
  document.getElementById('steps').addEventListener('toggle', (e) => { PRJ.open = e.target.open; });
  const ed = document.getElementById('ped');
  ed.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); const s = ed.selectionStart; ed.setRangeText('  ', s, ed.selectionEnd, 'end'); }
  });
}

// ---------------- security ----------------
const CHECKLIST = [
  'Менеджер паролей, уникальный пароль для почты, банка, Telegram',
  '2FA в почте, Telegram (облачный пароль), WhatsApp, банке',
  'Автообновления на телефоне и компьютере',
  'Бэкап важных файлов по правилу 3-2-1',
  'Новый пароль Wi-Fi и админки роутера',
  'Удалены приложения с лишними разрешениями; APK только из надёжных источников',
  'Правило для завода: смена реквизитов проверяется звонком по известному номеру',
];
export function security() {
  const c = getContent();
  const done = Object.values(state.sec).filter(Boolean).length;
  const html = `<div class="stack" style="max-width:640px;margin:0 auto">
    ${header(esc(t('security')), '#it', `<span class="small muted">Уроков пройдено: ${done} из ${c.security.length} · 3 урока в неделю</span>`)}
    <div class="card small" style="line-height:1.45">Практика — только на своих устройствах и учебных площадках (TryHackMe, PortSwigger Academy, OverTheWire, picoCTF). Доступ к чужим системам без разрешения — уголовное преступление.</div>
    ${Array.from({ length: 8 }, (_, i) => i + 1).map((w) => `<div class="card"><div class="h3" style="margin-bottom:4px">Неделя ${w}</div>
      ${c.security.filter((x) => x.week === w).map((x) => `<label class="check ${state.sec[x.n] ? 'done' : ''}"><input type="checkbox" data-ch="sec" data-n="${x.n}" ${state.sec[x.n] ? 'checked' : ''}><span class="grow"><div class="t">Урок ${x.n}. ${esc(x.title)}</div><div class="s">${esc(x.text)}</div><div class="s"><b>Практика:</b> ${esc(x.practice)}</div></span></label>`).join('')}</div>`).join('')}
    <div class="card"><div class="h3" style="margin-bottom:4px">Чек-лист личной защиты</div>
      ${CHECKLIST.map((x, i) => `<label class="check ${state.secList[i] ? 'done' : ''}"><input type="checkbox" data-ch="list" data-n="${i}" ${state.secList[i] ? 'checked' : ''}><span class="grow"><span class="t">${esc(x)}</span></span></label>`).join('')}</div>
  </div>`;
  screen('security', html, {
    sec: (el) => { state.sec[el.dataset.n] = el.checked; save(); rerender(); },
    list: (el) => { state.secList[el.dataset.n] = el.checked; save(); rerender(); },
  }, {}, { tab: 'it', keepScroll: true });
}
