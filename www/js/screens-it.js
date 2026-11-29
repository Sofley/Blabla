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
    <a class="card link row" href="#scratch/learn" style="gap:14px;background:linear-gradient(135deg,#FEF3C7,#E0E7FF);color:#1E1B4B">
      <span style="font-size:34px" aria-hidden="true">🧩</span>
      <span class="grow"><span class="h3" style="color:#1E1B4B">Scratch для детей</span><br><span class="small" style="color:#3730A3">Программы из блоков: робот на сцене, голосовые объяснения, мини-студия</span></span>${ICON.chev}</a>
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
// Examples are shown next to the editor; the learner types the code himself.
const EXAMPLES = {
  js: [
    ['Цикл: сумма партий', 'const batches = [120, 250, 80, 300];\nlet total = 0;\nfor (const kg of batches) {\n  total += kg;\n}\nconsole.log(`Всего: ${total} кг`);'],
    ['Ввод и условие', 'const name = prompt("Как вас зовут?");\nconst kg = Number(prompt("Сколько кг в партии?"));\nif (kg >= 200) {\n  console.log(`${name}, большая партия: ${kg} кг`);\n} else {\n  console.log(`${name}, малая партия: ${kg} кг`);\n}'],
    ['Функция', 'function cost(price, kg) {\n  return price * kg;\n}\nconsole.log("К оплате:", cost(2.5, 300), "$");'],
  ],
  py: [
    ['Цикл: сумма партий', 'batches = [120, 250, 80, 300]\ntotal = 0\nfor kg in batches:\n    total += kg\nprint(f"Всего: {total} кг")'],
    ['Ввод и условие', 'name = input("Как вас зовут? ")\nkg = int(input("Сколько кг в партии? "))\nif kg >= 200:\n    print(f"{name}, большая партия: {kg} кг")\nelse:\n    print(f"{name}, малая партия: {kg} кг")'],
    ['Функция', 'def cost(price, kg):\n    return price * kg\n\nprint("К оплате:", cost(2.5, 300), "$")'],
  ],
  java: [
    ['Цикл: сумма партий', 'public class Main {\n    public static void main(String[] args) {\n        int[] batches = {120, 250, 80, 300};\n        int total = 0;\n        for (int kg : batches) {\n            total += kg;\n        }\n        System.out.println("Всего: " + total + " кг");\n    }\n}'],
    ['Ввод и условие', 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        System.out.print("Сколько кг в партии? ");\n        int kg = in.nextInt();\n        if (kg >= 200) {\n            System.out.println("Большая партия: " + kg + " кг");\n        } else {\n            System.out.println("Малая партия: " + kg + " кг");\n        }\n    }\n}'],
    ['Функция', 'public class Main {\n    static double cost(double price, int kg) {\n        return price * kg;\n    }\n\n    public static void main(String[] args) {\n        System.out.println("К оплате: " + cost(2.5, 300) + " $");\n    }\n}'],
  ],
  cpp: [
    ['Цикл: сумма партий', '#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> batches = {120, 250, 80, 300};\n    int total = 0;\n    for (int kg : batches) {\n        total += kg;\n    }\n    std::cout << "Всего: " << total << " кг\\n";\n    return 0;\n}'],
    ['Ввод и условие', '#include <iostream>\n\nint main() {\n    int kg;\n    std::cout << "Сколько кг в партии? ";\n    std::cin >> kg;\n    if (kg >= 200) {\n        std::cout << "Большая партия: " << kg << " кг\\n";\n    } else {\n        std::cout << "Малая партия: " << kg << " кг\\n";\n    }\n    return 0;\n}'],
    ['Функция', '#include <iostream>\n\ndouble cost(double price, int kg) {\n    return price * kg;\n}\n\nint main() {\n    std::cout << "К оплате: " << cost(2.5, 300) << " $\\n";\n    return 0;\n}'],
  ],
};
const COMMENT = { js: '//', py: '#', java: '//', cpp: '//' };
let out = [];
let running = false;
const SB = { ex: 0, showEx: true };
export function sandbox(params) {
  const lang = ['js', 'py', 'java', 'cpp'].includes(params[0]) ? params[0] : state.sandbox.lang || 'js';
  const day = Number(params[1]) || 0;
  state.sandbox.lang = lang;
  const c = getContent();
  const task = day ? c.it.find((x) => x.d === day) : null;
  const key = task ? `code_${lang}_${day}` : `code_${lang}`;
  const cm = COMMENT[lang];
  const code = state.sandbox[key] ?? (task ? `${cm} День ${day}: ${task.title}\n${cm} ${task.task}\n${cm} Напишите решение ниже — пример есть над редактором.\n\n` : `${cm} Напишите код здесь. Пример — над редактором.\n\n`);
  const canRun = lang === 'js' || lang === 'py';
  const ex = EXAMPLES[lang][Math.min(SB.ex, EXAMPLES[lang].length - 1)];
  const html = `<div class="stack" style="max-width:720px;margin:0 auto">
    ${header('Песочница', task ? `#itday/${day}` : '#it', `<span class="small muted">${task ? `День ${day}: ${esc(task.title)}` : 'Смотрите пример и пишите код сами'}</span>`)}
    <div class="seg" style="grid-template-columns:repeat(4,1fr)">${PL.map(([k, l]) => `<button data-act="lang" data-v="${k}" class="${lang === k ? 'on' : ''}">${l === 'JavaScript' ? 'JS' : l}</button>`).join('')}</div>
    <div class="card stack-s" style="padding:12px">
      <div class="between"><span class="label">Пример</span><button class="btn small" data-act="toggleEx">${SB.showEx ? 'Скрыть' : 'Показать'}</button></div>
      ${SB.showEx ? `<div class="row wrap">${EXAMPLES[lang].map(([title], i) => `<button class="chip ${i === SB.ex ? 'on' : ''}" data-act="ex" data-n="${i}">${esc(title)}</button>`).join('')}</div>
      <pre class="example">${esc(ex[1])}</pre>
      <span class="tiny muted">Наберите код сами в редакторе ниже — так он запоминается. Меняйте числа и тексты, смотрите, что выйдет.</span>` : ''}
    </div>
    <textarea class="editor" id="ed" data-in="code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Ваш код">${esc(code)}</textarea>
    ${canRun ? `<label class="field small">Ввод данных для ${lang === 'js' ? 'prompt()' : 'input()'} — каждая строка — один ответ<textarea id="stdin" data-in="stdin" rows="2" placeholder="Например:\nАли\n250" style="min-height:64px;font-family:var(--mono)">${esc(state.sandbox.stdin || '')}</textarea></label>
      <div class="row"><button class="btn" data-act="check">Синтаксис</button><button class="btn primary grow" data-act="run" ${running ? 'disabled' : ''}>${running ? 'Выполняется…' : esc(t('run'))}</button><button class="btn" data-act="clear">Очистить</button></div>`
      : `<div class="card small" style="line-height:1.45">Запуск ${lang === 'java' ? 'Java' : 'C++'} на телефоне пока недоступен: для него нужен компилятор. Пишите код здесь — он сохраняется, — разбирайте его в «Коде по шагам» или запускайте на компьютере. Ту же задачу запустите на JavaScript или Python.</div>`}
    <span class="label">Консоль</span>
    <div class="out" id="out" aria-live="polite">${out.length ? out.map(([tp, tx]) => `<div class="${tp === 'err' ? 'err' : tp === 'in' ? 'in' : ''}">${esc(tx)}</div>`).join('') : '<span style="color:#7F85A3">Здесь появится результат программы</span>'}</div>
    ${lang === 'py' && !pythonLoaded() ? '<span class="tiny muted">Python загружается из интернета при первом запуске (~12 МБ). JavaScript работает и без сети.</span>' : ''}
  </div>`;
  const saveCode = (v) => { state.sandbox[key] = v; save(); };
  const print = (type, text) => {
    out.push([type, text]);
    const el = document.getElementById('out');
    if (el) el.innerHTML = out.map(([tp, tx]) => `<div class="${tp === 'err' ? 'err' : tp === 'in' ? 'in' : ''}">${esc(tx)}</div>`).join('');
  };
  const stdin = () => (document.getElementById('stdin') ? document.getElementById('stdin').value : '');
  screen('sandbox', html, {
    lang: (el) => { out = []; SB.ex = 0; location.hash = `#sandbox/${el.dataset.v}${day ? '/' + day : ''}`; },
    ex: (el) => { SB.ex = Number(el.dataset.n); rerender(); },
    toggleEx: () => { SB.showEx = !SB.showEx; rerender(); },
    clear: () => { out = []; rerender(); },
    check: () => {
      const v = document.getElementById('ed').value;
      if (lang === 'js') { const err = checkJsSyntax(v); out = [[err ? 'err' : 'log', err || 'Синтаксис в порядке']]; rerender(); }
      else { out = []; running = true; rerender(); runPython(`import ast\nast.parse(${JSON.stringify(v)})\nprint("Синтаксис в порядке")`, print).then(() => { running = false; rerender(); }); }
    },
    run: async () => {
      const v = document.getElementById('ed').value;
      saveCode(v);
      const input = stdin();
      out = [];
      running = true;
      rerender();
      if (lang === 'js') {
        const err = checkJsSyntax(v);
        if (err) print('err', err);
        else await runJs(v, print, 5000, input);
      } else {
        await runPython(v, print, input);
      }
      running = false;
      if (!out.length) out.push(['log', '(программа ничего не вывела — добавьте console.log или print)']);
      rerender();
    },
  }, {
    code: (el) => { clearTimeout(sandbox.t); sandbox.t = setTimeout(() => saveCode(el.value), 400); },
    stdin: (el) => { state.sandbox.stdin = el.value; clearTimeout(sandbox.s); sandbox.s = setTimeout(save, 400); },
  }, { tab: 'it', keepScroll: true });
  const ed = document.getElementById('ed');
  ed.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); const st = ed.selectionStart; ed.setRangeText('  ', st, ed.selectionEnd, 'end'); }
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
// New projects start almost empty: the learner writes the site himself,
// looking at the sample ("Образец") for each file.
const BLANK = {
  html: '<!doctype html>\n<html lang="ru">\n<head>\n  <meta charset="utf-8">\n  <title>Моя визитка</title>\n</head>\n<body>\n  <!-- Шаг 1: напишите здесь заголовок, фото, разделы «Обо мне», «Услуги», «Контакты». Подсмотрите в «Образце». -->\n\n</body>\n</html>\n',
  css: '/* Шаг 7: стили. Начните с body { font-family: system-ui; } и смотрите «Образец». */\n',
  js: '// Шаги 2–6 и 11: текст из переменных, приветствие, списки, контакты, тёмная тема.\n// Пишите код здесь, «Образец» — подсказка.\n',
};
const PRJ = { tab: 'html', open: false, sample: false, full: false };
let consoleLines = [];
function previewDoc(code, withShim = true) {
  const shim = `<script>try{localStorage.getItem('x')}catch(e){const m={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}})}
(function(){var send=function(t,a){try{parent.postMessage({lcConsole:1,type:t,text:Array.prototype.map.call(a,function(x){if(typeof x==='string')return x;try{return JSON.stringify(x)}catch(e){return String(x)}}).join(' ')},'*')}catch(e){}};
['log','info','warn'].forEach(function(k){var o=console[k];console[k]=function(){send('log',arguments);o&&o.apply(console,arguments)}});
var oe=console.error;console.error=function(){send('err',arguments);oe&&oe.apply(console,arguments)};
window.addEventListener('error',function(e){if(e.message)send('err',[e.message+(e.lineno?' (строка '+e.lineno+')':'')])});
window.alert=function(m){send('log',['alert: '+m])};})();
document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&!t.dataset.ph){t.dataset.ph=1;t.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#c7d2fe"/><text x="60" y="66" font-size="14" text-anchor="middle" fill="#312e81" font-family="sans-serif">фото</text></svg>')}},true);<\/script>`;
  const js = code.js.replace(/<\/script/gi, '<\\/script');
  let html = code.html.replace(/<link[^>]+href=["']style\.css["'][^>]*>/i, '').replace(/<script[^>]+src=["']script\.js["'][^>]*><\/script>/i, '');
  const pre = withShim ? shim : '';
  html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${pre}<style>${code.css}</style></head>`) : `${pre}<style>${code.css}</style>${html}`;
  html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `<script>${js}<\/script></body>`) : `${html}<script>${js}<\/script>`;
  return html;
}
const sameCode = (a, b) => a && b && a.html === b.html && a.css === b.css && a.js === b.js;
function renderConsole() {
  const el = document.getElementById('pcons');
  if (el) el.innerHTML = consoleLines.length ? consoleLines.map(([tp, tx]) => `<div class="${tp === 'err' ? 'err' : ''}">${esc(tx)}</div>`).join('') : '<span style="color:#7F85A3">console.log и ошибки вашего сайта появятся здесь</span>';
}
window.addEventListener('message', (e) => {
  const pv = document.getElementById('pv');
  if (!pv || e.source !== pv.contentWindow || !e.data || !e.data.lcConsole) return;
  consoleLines.push([e.data.type, e.data.text]);
  if (consoleLines.length > 200) consoleLines.shift();
  renderConsole();
});
export function project() {
  const c = getContent();
  // An untouched sample from version 1.0 becomes a blank project.
  if (!state.code || sameCode(state.code, STARTER)) { state.code = { ...BLANK }; save(); }
  const code = state.code;
  const done = c.project.filter((p) => state.project[p.n]).length;
  const html = `<div class="stack" style="max-width:760px;margin:0 auto">
    ${header('Проект: сайт-визитка', '#it', `<span class="small muted">Пишете сами · шагов выполнено: ${done} из ${c.project.length}</span>`)}
    <details class="card" id="steps" ${PRJ.open ? 'open' : ''}><summary class="between"><span class="h3">Шаги проекта</span>${ICON.chev}</summary>
      <div style="margin-top:8px">${c.project.map((p) => `<label class="check ${state.project[p.n] ? 'done' : ''}"><input type="checkbox" data-ch="step" data-n="${p.n}" ${state.project[p.n] ? 'checked' : ''}><span class="grow"><div class="t">Шаг ${p.n} (день ${p.day}). ${esc(p.title)}</div><div class="s">${esc(p.task)}</div><div class="s" style="color:var(--warn)">Подсказка: ${esc(p.hint)}</div></span></label>`).join('')}</div>
    </details>
    <div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['html', 'index.html'], ['css', 'style.css'], ['js', 'script.js']].map(([k, l]) => `<button data-act="tab" data-v="${k}" class="${PRJ.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="card stack-s" style="padding:12px">
      <div class="between"><span class="label">Образец: ${PRJ.tab === 'html' ? 'index.html' : PRJ.tab === 'css' ? 'style.css' : 'script.js'}</span><button class="btn small" data-act="sample">${PRJ.sample ? 'Скрыть' : 'Показать'}</button></div>
      ${PRJ.sample ? `<pre class="example" style="max-height:260px">${esc(STARTER[PRJ.tab])}</pre><span class="tiny muted">Наберите похожий код в редакторе ниже со своим именем, текстом и контактами.</span>` : '<span class="tiny muted">Подсмотрите, как написать этот файл, а потом наберите свой вариант.</span>'}
    </div>
    <textarea class="editor" id="ped" data-in="code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Ваш код ${PRJ.tab}">${esc(code[PRJ.tab])}</textarea>
    <button class="btn primary" data-act="run">${esc(t('run'))}</button>
    <div class="btns"><button class="btn" data-act="full">На весь экран</button><button class="btn" data-act="copy">Копировать код</button></div>
    <span class="label">Ваш сайт</span>
    <div class="pv-wrap ${PRJ.full ? 'full' : ''}" id="pvwrap">
      ${PRJ.full ? '<button class="btn small pv-close" data-act="full">Закрыть</button>' : ''}
      <iframe class="preview" id="pv" sandbox="allow-scripts" title="Предпросмотр сайта"></iframe>
    </div>
    <span class="label">Консоль сайта</span>
    <div class="out" id="pcons" aria-live="polite"></div>
    <div class="row"><button class="btn small" data-act="clearFile">Очистить ${PRJ.tab === 'html' ? 'index.html' : PRJ.tab === 'css' ? 'style.css' : 'script.js'}</button><span class="tiny muted grow">Фото подключатся на настоящем сайте; здесь вместо них заглушка.</span></div>
  </div>`;
  const run = () => { consoleLines = []; renderConsole(); document.getElementById('pv').srcdoc = previewDoc(state.code); };
  screen('project', html, {
    tab: (el) => { PRJ.tab = el.dataset.v; rerender(); },
    sample: () => { PRJ.sample = !PRJ.sample; rerender(); },
    run: () => { save(); run(); toast('Сайт обновлён'); },
    full: () => { PRJ.full = !PRJ.full; rerender(); },
    clearFile: () => { if (confirm('Очистить этот файл? Ваш код в нём пропадёт.')) { state.code[PRJ.tab] = BLANK[PRJ.tab]; save(); rerender(); } },
    copy: async () => {
      try { await navigator.clipboard.writeText(previewDoc(state.code, false)); toast('Код сайта скопирован'); }
      catch (_) { toast('Не удалось скопировать'); }
    },
    step: (el) => { state.project[el.dataset.n] = el.checked; save(); },
  }, {
    code: (el) => { state.code[PRJ.tab] = el.value; clearTimeout(project.t); project.t = setTimeout(save, 400); },
  }, { tab: 'it', keepScroll: true });
  run();
  document.getElementById('steps').addEventListener('toggle', (e) => { PRJ.open = e.target.open; });
  const ed = document.getElementById('ped');
  ed.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); const st = ed.selectionStart; ed.setRangeText('  ', st, ed.selectionEnd, 'end'); }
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
