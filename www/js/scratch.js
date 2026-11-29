// Scratch-style block programming for children: tap blocks to build a
// program, press the flag, watch the robot on a 3D-tilted stage.
// (Scratch is a free language from the MIT Media Lab; this is a small
// practice studio with its own character, not the official editor.)
import { state, save, getContent } from './store.js';
import { screen, header, rerender } from './core.js';
import { esc, toast, ICON } from './util.js';
import { speak } from './services.js';

// ---------- blocks ----------
const CATS = {
  motion: ['Движение', '#3B82F6'], looks: ['Внешность', '#8B5CF6'], sound: ['Звук', '#DB2777'],
  pen: ['Перо', '#059669'], control: ['Управление', '#D97706'], vars: ['Переменные', '#EA580C'],
};
const N = (name, def) => ({ name, type: 'num', def });
const T = (name, def) => ({ name, type: 'text', def });
export const BLOCKS = {
  move: { cat: 'motion', parts: ['идти', N('n', 10), 'шагов'] },
  turnR: { cat: 'motion', parts: ['повернуть ↻ на', N('d', 15), '°'] },
  turnL: { cat: 'motion', parts: ['повернуть ↺ на', N('d', 15), '°'] },
  goto: { cat: 'motion', parts: ['перейти в x:', N('x', 0), 'y:', N('y', 0)] },
  glide: { cat: 'motion', parts: ['плыть', N('s', 1), 'с в x:', N('x', 100), 'y:', N('y', 0)] },
  point: { cat: 'motion', parts: ['смотреть в направлении', N('d', 90)] },
  bounce: { cat: 'motion', parts: ['если на краю, оттолкнуться'] },
  say: { cat: 'looks', parts: ['сказать', T('t', 'Привет!'), N('s', 2), 'с'] },
  color: { cat: 'looks', parts: ['изменить цвет на', N('n', 25)] },
  size: { cat: 'looks', parts: ['размер', N('n', 100), '%'] },
  note: { cat: 'sound', parts: ['сыграть ноту', N('n', 60), 'на', N('s', 0.3), 'с'] },
  penDown: { cat: 'pen', parts: ['опустить перо'] },
  penUp: { cat: 'pen', parts: ['поднять перо'] },
  clear: { cat: 'pen', parts: ['стереть всё'] },
  wait: { cat: 'control', parts: ['ждать', N('s', 1), 'с'] },
  repeat: { cat: 'control', parts: ['повторить', N('n', 4), 'раз'], c: true },
  forever: { cat: 'control', parts: ['повторять всегда'], c: true },
  ifEdge: { cat: 'control', parts: ['если касается края, то'], c: true },
  setVar: { cat: 'vars', parts: ['задать счёт =', N('n', 0)] },
  changeVar: { cat: 'vars', parts: ['изменить счёт на', N('n', 1)] },
  sayVar: { cat: 'vars', parts: ['сказать счёт', N('s', 1), 'с'] },
};
const newNode = (op) => ({ op, a: Object.fromEntries(BLOCKS[op].parts.filter((p) => typeof p === 'object').map((p) => [p.name, p.def])), ...(BLOCKS[op].c ? { body: [] } : {}) });

// ---------- text view of a program (bridge to "real" code) ----------
function toCode(list, ind = '  ') {
  const q = (v) => JSON.stringify(String(v));
  return list.map((b) => {
    const a = b.a || {};
    const inner = b.body ? `\n${toCode(b.body, ind + '  ')}\n${ind}}` : '';
    switch (b.op) {
      case 'move': return `${ind}move(${a.n});`;
      case 'turnR': return `${ind}turnRight(${a.d});`;
      case 'turnL': return `${ind}turnLeft(${a.d});`;
      case 'goto': return `${ind}goTo(${a.x}, ${a.y});`;
      case 'glide': return `${ind}glide(${a.s}, ${a.x}, ${a.y});`;
      case 'point': return `${ind}pointInDirection(${a.d});`;
      case 'bounce': return `${ind}bounceOnEdge();`;
      case 'say': return `${ind}say(${q(a.t)}, ${a.s});`;
      case 'color': return `${ind}changeColor(${a.n});`;
      case 'size': return `${ind}setSize(${a.n});`;
      case 'note': return `${ind}playNote(${a.n}, ${a.s});`;
      case 'penDown': return `${ind}penDown();`;
      case 'penUp': return `${ind}penUp();`;
      case 'clear': return `${ind}clear();`;
      case 'wait': return `${ind}wait(${a.s});`;
      case 'repeat': return `${ind}for (let i = 0; i < ${a.n}; i++) {${inner}`;
      case 'forever': return `${ind}while (true) {${inner}`;
      case 'ifEdge': return `${ind}if (touchingEdge()) {${inner}`;
      case 'setVar': return `${ind}score = ${a.n};`;
      case 'changeVar': return `${ind}score += ${a.n};`;
      case 'sayVar': return `${ind}say(score, ${a.s});`;
      default: return '';
    }
  }).join('\n');
}

// ---------- stage & interpreter ----------
const W = 480;
const H = 360;
const sprite = { x: 0, y: 0, dir: 90, size: 100, hue: 235, pen: false, say: '', vars: { score: 0 } };
let trails = [];
let running = false;
let stopFlag = false;
let rafOn = false;
let audioCtx = null;
const reset = () => { Object.assign(sprite, { x: 0, y: 0, dir: 90, size: 100, hue: 235, pen: false, say: '', vars: { score: 0 } }); trails = []; };

function drawRobot(g, x, y, t) {
  const r = 26 * (sprite.size / 100);
  const bob = Math.sin(t / 300) * 2;
  g.save();
  g.translate(x, y + bob);
  // shadow on the floor
  g.save(); g.scale(1, 0.35); g.beginPath(); g.arc(0, (r + 14 - bob) / 0.35, r * 0.9, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fill(); g.restore();
  g.rotate(((sprite.dir - 90) * Math.PI) / 180);
  // antenna
  g.strokeStyle = `hsl(${sprite.hue}, 45%, 30%)`; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, -r); g.lineTo(0, -r - 12); g.stroke();
  g.beginPath(); g.arc(0, -r - 14, 4, 0, Math.PI * 2); g.fillStyle = '#FBBF24'; g.fill();
  // body with a light from the top-left (pseudo 3D)
  const grad = g.createRadialGradient(-r * 0.4, -r * 0.5, r * 0.2, 0, 0, r * 1.1);
  grad.addColorStop(0, `hsl(${sprite.hue}, 90%, 78%)`);
  grad.addColorStop(1, `hsl(${sprite.hue}, 70%, 40%)`);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
  // face plate and eyes looking forward (to the right = direction)
  g.beginPath(); g.ellipse(r * 0.25, -r * 0.05, r * 0.62, r * 0.45, 0, 0, Math.PI * 2); g.fillStyle = '#0F172A'; g.fill();
  const blink = (Math.floor(t / 2600) % 7 === 0 && t % 2600 < 140) ? 0.15 : 1;
  for (const ey of [-r * 0.18, r * 0.12]) { g.beginPath(); g.ellipse(r * 0.45, ey, r * 0.11, r * 0.13 * blink, 0, 0, Math.PI * 2); g.fillStyle = '#67E8F9'; g.fill(); }
  g.restore();
}

function draw(t = performance.now()) {
  const cv = document.getElementById('stage');
  if (!cv) return false;
  const g = cv.getContext('2d');
  // sky + floor grid
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#E0F2FE'); sky.addColorStop(1, '#F5F3FF');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(99,102,241,0.12)'; g.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y <= H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // pen trails
  g.lineCap = 'round';
  for (const s of trails) { g.strokeStyle = s.c; g.lineWidth = 4; g.beginPath(); g.moveTo(s.x1 + W / 2, H / 2 - s.y1); g.lineTo(s.x2 + W / 2, H / 2 - s.y2); g.stroke(); }
  const px = sprite.x + W / 2;
  const py = H / 2 - sprite.y;
  drawRobot(g, px, py, t);
  if (sprite.say) {
    g.font = '600 16px Inter, sans-serif';
    const tw = Math.min(220, g.measureText(sprite.say).width + 20);
    const bx = Math.min(W - tw - 6, Math.max(6, px + 18));
    const by = Math.max(6, py - 78);
    g.fillStyle = '#fff'; g.strokeStyle = '#94A3B8'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(bx, by, tw, 32, 14); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(bx + 14, by + 32); g.lineTo(px + 6, py - 34); g.lineTo(bx + 28, by + 32); g.fill();
    g.fillStyle = '#0F172A'; g.fillText(sprite.say, bx + 10, by + 21, tw - 16);
  }
  g.fillStyle = 'rgba(15,23,42,0.55)'; g.font = '12px JetBrains Mono, monospace';
  g.fillText(`x:${Math.round(sprite.x)} y:${Math.round(sprite.y)} ↑${Math.round(sprite.dir)}°  счёт:${sprite.vars.score}`, 8, H - 8);
  return true;
}
function loop() {
  if (!draw()) { rafOn = false; return; }
  requestAnimationFrame(loop);
}
function ensureLoop() { if (!rafOn) { rafOn = true; requestAnimationFrame(loop); } }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class Stop extends Error {}
const check = () => { if (stopFlag || !location.hash.startsWith('#scratch')) throw new Stop(); };
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const touchingEdge = () => { const r = 26 * (sprite.size / 100); return Math.abs(sprite.x) > W / 2 - r || Math.abs(sprite.y) > H / 2 - r; };
function lineTo(x, y) {
  if (sprite.pen) trails.push({ x1: sprite.x, y1: sprite.y, x2: x, y2: y, c: `hsl(${sprite.hue}, 75%, 50%)` });
  sprite.x = x; sprite.y = y;
}
async function moveSteps(n) {
  const steps = Math.max(1, Math.min(24, Math.ceil(Math.abs(n) / 8)));
  const rad = (sprite.dir * Math.PI) / 180;
  for (let i = 0; i < steps; i++) {
    check();
    lineTo(sprite.x + (n / steps) * Math.sin(rad), sprite.y + (n / steps) * Math.cos(rad));
    await sleep(16);
  }
}
function playNote(midi, sec) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const gn = audioCtx.createGain();
    o.type = 'triangle';
    o.frequency.value = 440 * 2 ** ((num(midi) - 69) / 12);
    gn.gain.setValueAtTime(0.25, audioCtx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + Math.max(0.05, sec));
    o.connect(gn).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + Math.max(0.05, sec));
  } catch (_) { /* no audio */ }
}
async function exec(list) {
  for (const b of list) {
    check();
    const a = b.a || {};
    switch (b.op) {
      case 'move': await moveSteps(num(a.n)); break;
      case 'turnR': sprite.dir = (sprite.dir + num(a.d)) % 360; await sleep(80); break;
      case 'turnL': sprite.dir = (sprite.dir - num(a.d) + 360) % 360; await sleep(80); break;
      case 'goto': lineTo(num(a.x), num(a.y)); await sleep(60); break;
      case 'glide': {
        const x0 = sprite.x; const y0 = sprite.y; const ms = Math.max(50, num(a.s) * 1000); const t0 = performance.now();
        for (;;) { check(); const k = Math.min(1, (performance.now() - t0) / ms); lineTo(x0 + (num(a.x) - x0) * k, y0 + (num(a.y) - y0) * k); if (k >= 1) break; await sleep(16); }
        break;
      }
      case 'point': sprite.dir = num(a.d); await sleep(60); break;
      case 'bounce': {
        const r = 26 * (sprite.size / 100);
        if (Math.abs(sprite.x) > W / 2 - r) { sprite.dir = (360 - sprite.dir) % 360; sprite.x = Math.sign(sprite.x) * (W / 2 - r); }
        if (Math.abs(sprite.y) > H / 2 - r) { sprite.dir = (540 - sprite.dir) % 360; sprite.y = Math.sign(sprite.y) * (H / 2 - r); }
        break;
      }
      case 'say': sprite.say = String(a.t); await sleep(num(a.s) * 1000); check(); sprite.say = ''; break;
      case 'color': sprite.hue = (sprite.hue + num(a.n)) % 360; await sleep(60); break;
      case 'size': sprite.size = Math.max(20, Math.min(300, num(a.n))); await sleep(60); break;
      case 'note': playNote(a.n, num(a.s)); await sleep(num(a.s) * 1000); break;
      case 'penDown': sprite.pen = true; break;
      case 'penUp': sprite.pen = false; break;
      case 'clear': trails = []; break;
      case 'wait': await sleep(num(a.s) * 1000); break;
      case 'repeat': for (let i = 0; i < Math.min(500, num(a.n)); i++) { await exec(b.body); await sleep(0); } break;
      case 'forever': for (;;) { await exec(b.body); await sleep(16); } // ends with Stop
      case 'ifEdge': if (touchingEdge()) await exec(b.body); break;
      case 'setVar': sprite.vars.score = num(a.n); break;
      case 'changeVar': sprite.vars.score += num(a.n); break;
      case 'sayVar': sprite.say = String(sprite.vars.score); await sleep(num(a.s) * 1000); check(); sprite.say = ''; break;
      default: break;
    }
  }
}
export async function runProgram(list, onEnd) {
  stopFlag = true;
  while (running) await sleep(20);
  stopFlag = false;
  running = true;
  reset();
  ensureLoop();
  try { await exec(list); } catch (e) { if (!(e instanceof Stop)) toast('Ошибка в программе: ' + e.message); }
  running = false;
  sprite.say = sprite.say && stopFlag ? '' : sprite.say;
  if (onEnd) onEnd();
}
export function stopProgram() { stopFlag = true; }

// ---------- rendering helpers ----------
function blockHTML(b, path, editable) {
  const def = BLOCKS[b.op];
  const [, color] = CATS[def.cat];
  const parts = def.parts.map((p) => {
    if (typeof p === 'string') return `<span>${esc(p)}</span>`;
    const v = b.a[p.name];
    return editable
      ? `<input class="bin" data-in="sArg" data-path="${path}" data-k="${p.name}" value="${esc(v)}" ${p.type === 'num' ? 'inputmode="decimal"' : ''} size="${Math.max(2, String(v).length)}" aria-label="${esc(p.name)}">`
      : `<span class="bv">${esc(v)}</span>`;
  }).join(' ');
  const into = editable && def.c ? `<button data-act="sTarget" data-path="${path}" aria-label="Добавлять внутрь">${SC.target === path ? '✓' : '⤵'}</button>` : '';
  const tools = editable ? `<span class="btools">${into}<button data-act="sUp" data-path="${path}" aria-label="Выше">↑</button><button data-act="sDown" data-path="${path}" aria-label="Ниже">↓</button><button data-act="sDel" data-path="${path}" aria-label="Удалить">✕</button></span>` : '';
  const sel = editable && def.c && SC.target === path;
  return `<div class="blk ${def.c ? 'cblk' : ''} ${sel ? 'sel' : ''}" style="--bc:${color}">
    <div class="bhead">${parts}${tools}</div>
    ${def.c ? `<div class="bbody">${b.body.map((x, i) => blockHTML(x, `${path}.${i}`, editable)).join('') || `<div class="bempty">${editable ? 'нажмите ⤵, потом на команду ниже — она попадёт внутрь' : '…'}</div>`}</div><div class="bfoot"></div>` : ''}
  </div>`;
}
function stageHTML() {
  return `<div class="stage3d"><canvas id="stage" width="${W}" height="${H}" aria-label="Сцена: робот Бит выполняет программу"></canvas></div>`;
}
function getList(path) {
  // returns [parentList, index]
  const ids = path.split('.').map(Number);
  let list = state.scratch.prog;
  for (let i = 0; i < ids.length - 1; i++) list = list[ids[i]].body;
  return [list, ids[ids.length - 1]];
}
function nodeAt(path) { const [l, i] = getList(path); return l[i]; }

// ---------- screens ----------
const SC = { tab: 'learn', target: null, code: false, cat: 'motion', demo: null };
function ensureState() {
  if (!state.scratch) state.scratch = { prog: [newNode('move'), newNode('say')], done: {} };
  if (!state.scratch.done) state.scratch.done = {};
}

export function scratch(params) {
  ensureState();
  const c = getContent();
  const sc = c.scratch;
  if (params[0] === 'studio') SC.tab = 'studio';
  else if (params[0] === 'learn') SC.tab = 'learn';
  const tabs = `<div class="seg" style="grid-template-columns:1fr 1fr"><button data-act="sTab" data-v="learn" class="${SC.tab === 'learn' ? 'on' : ''}">Учимся</button><button data-act="sTab" data-v="studio" class="${SC.tab === 'studio' ? 'on' : ''}">Мини-студия</button></div>`;
  let body = '';
  if (SC.tab === 'learn') {
    body = `<div class="card stack-s">
        <div class="between"><span class="h3">${esc(sc.intro.title)}</span><button class="say" data-act="sSay" data-t="${esc(sc.intro.text)}" aria-label="Послушать объяснение">${ICON.speaker}</button></div>
        <span class="small" style="line-height:1.55">${esc(sc.intro.text)}</span>
        <span class="tiny muted">Настоящий Scratch бесплатный: scratch.mit.edu в браузере или приложение Scratch для компьютера и планшета.</span>
      </div>
      ${stageHTML()}
      <div class="row"><button class="btn primary grow" data-act="sDemoRun">${SC.demo !== null ? `▶ Демо: ${esc(sc.concepts[SC.demo].title)}` : '▶ Показать демо'}</button><button class="btn" data-act="sStop">■</button></div>
      ${sc.concepts.map((k, i) => `<div class="card stack-s ${SC.demo === i ? 'on-card' : ''}">
        <div class="between"><span class="h3">${i + 1}. ${esc(k.title)}</span><span class="row" style="gap:6px"><button class="say" data-act="sSay" data-t="${esc(k.text)}" aria-label="Послушать: ${esc(k.title)}">${ICON.speaker}</button>${state.scratch.done[k.id] ? '<span class="badge ok">✓</span>' : ''}</span></div>
        <span class="small" style="line-height:1.5">${esc(k.text)}</span>
        <div class="blocks mini">${k.program.map((b, j) => blockHTML(b, String(j), false)).join('')}</div>
        <div class="btns"><button class="btn" data-act="sDemo" data-n="${i}">▶ Смотреть</button><button class="btn" data-act="sOpen" data-n="${i}">В студию</button></div>
      </div>`).join('')}`;
  } else {
    const prog = state.scratch.prog;
    const target = SC.target && nodeAt(SC.target) ? SC.target : null;
    SC.target = target;
    body = `${stageHTML()}
      <div class="row"><button class="btn primary grow" data-act="sRun" style="background:#16A34A;border-color:#16A34A;color:#fff">▶ Флажок</button><button class="btn" data-act="sStop">■ Стоп</button><button class="btn" data-act="sCode">${SC.code ? 'Блоки' : 'Код'}</button></div>
      ${SC.code ? `<div class="card stack-s"><span class="label">Эта программа текстом (похоже на JavaScript)</span><pre class="example">// когда нажат флажок\n${esc(toCode(prog, ''))}</pre><span class="tiny muted">Так блоки превращаются в настоящий код. Сравните с песочницей JavaScript.</span></div>` : ''}
      <div class="card stack-s"><div class="between"><span class="label">Ваша программа</span><button class="btn small" data-act="sClear">Очистить</button></div>
        <div class="blocks">
          <div class="blk hat" style="--bc:#D97706"><div class="bhead"><span>когда нажат</span><span class="flag">⚑</span></div></div>
          ${prog.map((b, i) => blockHTML(b, String(i), true)).join('') || '<div class="bempty">Нажимайте на блоки ниже — они появятся здесь по порядку.</div>'}
        </div>
        ${target ? `<div class="tiny" style="color:var(--warn)">Новые блоки попадут внутрь «${esc(BLOCKS[nodeAt(target).op].parts[0])}». <button class="btn small" data-act="sTarget" data-path="">Готово</button></div>` : ''}
      </div>
      <div class="card stack-s"><span class="label">Блоки — нажмите, чтобы добавить</span>
        <div class="row wrap">${Object.entries(CATS).map(([k, [l, col]]) => `<button class="chip ${SC.cat === k ? 'on' : ''}" data-act="sCat" data-v="${k}" style="${SC.cat === k ? `background:${col};border-color:${col};color:#fff` : `border-color:${col}`}">${l}</button>`).join('')}</div>
        <div class="blocks palette">${Object.entries(BLOCKS).filter(([, d]) => d.cat === SC.cat).map(([op]) => `<button class="pal" data-act="sAdd" data-v="${op}">${blockHTML(newNode(op), '', false)}</button>`).join('')}</div>
      </div>`;
  }
  const html = `<div class="stack" style="max-width:720px;margin:0 auto">
    ${header('Scratch: программирование блоками', '#it', '<span class="small muted">Для детей и для всех, кто начинает с нуля</span>')}
    ${tabs}${body}</div>`;
  const persist = () => { save(); };
  screen('scratch', html, {
    sTab: (el) => { stopProgram(); location.hash = `#scratch/${el.dataset.v}`; },
    sSay: (el) => speak(el.dataset.t, 'ru', el),
    sStop: () => stopProgram(),
    sDemo: (el) => {
      SC.demo = Number(el.dataset.n);
      const k = sc.concepts[SC.demo];
      state.scratch.done[k.id] = true; save();
      rerender();
      document.getElementById('stage').scrollIntoView({ behavior: 'smooth', block: 'center' });
      runProgram(k.program);
    },
    sDemoRun: () => { const k = sc.concepts[SC.demo ?? 0]; SC.demo = SC.demo ?? 0; runProgram(k.program); },
    sOpen: (el) => {
      state.scratch.prog = structuredClone(sc.concepts[Number(el.dataset.n)].program);
      SC.target = null; persist(); location.hash = '#scratch/studio'; window.scrollTo(0, 0);
      toast('Пример в студии — меняйте числа и запускайте флажком');
    },
    sRun: () => { save(); runProgram(state.scratch.prog); },
    sCode: () => { SC.code = !SC.code; rerender(); },
    sCat: (el) => { SC.cat = el.dataset.v; rerender(); },
    sAdd: (el) => {
      const node = newNode(el.dataset.v);
      if (SC.target) nodeAt(SC.target).body.push(node); else state.scratch.prog.push(node);
      if (BLOCKS[node.op].c && !SC.target) SC.target = String(state.scratch.prog.length - 1);
      persist(); rerender();
    },
    sDel: (el) => { const [l, i] = getList(el.dataset.path); l.splice(i, 1); SC.target = null; persist(); rerender(); },
    sUp: (el) => { const [l, i] = getList(el.dataset.path); if (i > 0) { [l[i - 1], l[i]] = [l[i], l[i - 1]]; SC.target = null; persist(); rerender(); } },
    sDown: (el) => { const [l, i] = getList(el.dataset.path); if (i < l.length - 1) { [l[i + 1], l[i]] = [l[i], l[i + 1]]; SC.target = null; persist(); rerender(); } },
    sTarget: (el) => { SC.target = el.dataset.path && SC.target !== el.dataset.path ? el.dataset.path : null; rerender(); },
    sClear: () => { if (confirm('Удалить все блоки программы?')) { state.scratch.prog = []; SC.target = null; persist(); rerender(); } },
  }, {
    sArg: (el) => { const n = nodeAt(el.dataset.path); if (n) { n.a[el.dataset.k] = el.value; el.size = Math.max(2, el.value.length); clearTimeout(scratch.t); scratch.t = setTimeout(save, 400); } },
  }, { tab: 'it', keepScroll: true });
  ensureLoop();
}
