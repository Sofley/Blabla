// Screen rendering, navigation and the look (background, theme, opacity).
import { state } from './store.js';
import { t } from './i18n.js';
import { ICON, esc } from './util.js';
import { themeLayer, THEMES } from './visuals.js';

export const SWATCHES = [
  { name: 'Светло-серый', c: '#F4F5FA' }, { name: 'Песочный', c: '#FFF3DF' }, { name: 'Мятный', c: '#E3F4EA' },
  { name: 'Лавандовый', c: '#ECE6FA' }, { name: 'Небесный', c: '#DFEEFB' }, { name: 'Ночной', c: '#151A33' },
];
const IT_SCREENS = new Set(['it', 'itday', 'trace', 'sandbox', 'project', 'security']);

let actions = {};
let inputs = {};
let currentName = '';
let rerenderFn = null;

const view = () => document.getElementById('view');

export function go(hash) {
  if (location.hash === hash) rerender();
  else location.hash = hash;
}
export function rerender() { if (rerenderFn) rerenderFn(); }
export function setRerender(fn) { rerenderFn = fn; }
export function currentScreen() { return currentName; }

/** Draws a screen. acts: { name: (el, event) => void }, ins: { name: (el, event) => void } */
export function screen(name, html, acts = {}, ins = {}, opts = {}) {
  currentName = name;
  actions = acts;
  inputs = ins;
  const v = view();
  const keepScroll = opts.keepScroll ? v.scrollTop : 0;
  v.className = opts.full ? 'full' : '';
  v.innerHTML = html;
  v.scrollTop = keepScroll;
  drawTabbar(opts.tab);
  applyLook(name);
}

export function header(title, backHref, extra = '') {
  return `<div class="header">
    ${backHref ? `<a class="iconbtn" href="${backHref}" aria-label="${esc(t('back'))}">${ICON.back}</a>` : ''}
    <div class="grow"><h1 class="h2">${title}</h1>${extra}</div>
  </div>`;
}

export function initDelegation() {
  const v = view();
  v.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && v.contains(el) && actions[el.dataset.act]) {
      e.preventDefault();
      actions[el.dataset.act](el, e);
    }
  });
  const onInput = (e) => {
    const el = e.target.closest('[data-in]');
    if (el && inputs[el.dataset.in]) inputs[el.dataset.in](el, e);
  };
  v.addEventListener('input', onInput);
  v.addEventListener('change', (e) => {
    const el = e.target.closest('[data-ch]');
    if (el && actions[el.dataset.ch]) actions[el.dataset.ch](el, e);
  });
}

function drawTabbar(active) {
  const bar = document.getElementById('tabbar');
  if (!active) { bar.hidden = true; return; }
  bar.hidden = false;
  const items = [
    ['home', '#home', ICON.home], ['langs', '#lesson', ICON.book], ['it', '#it', ICON.code],
    ['tests', '#tests', ICON.test], ['profile', '#profile', ICON.user],
  ];
  bar.innerHTML = items.map(([k, href, icon]) => `<a href="${href}" class="${k === active ? 'on' : ''}" ${k === active ? 'aria-current="page"' : ''}>${icon}<span>${esc(t(k))}</span></a>`).join('');
}

function mix(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const target = amt >= 0 ? 255 : 0;
  const k = Math.abs(amt) / 100;
  return `rgb(${ch.map((c) => Math.round(c + (target - c) * k)).join(', ')})`;
}

export function activeTheme(name = currentName) {
  const s = state.settings;
  if (s.autoTheme && IT_SCREENS.has(name)) return 'it';
  return s.themeBg || 'none';
}

export function applyLook(name = currentName) {
  const s = state.settings;
  const root = document.documentElement;
  const bg = document.getElementById('bg');
  const themeId = name === 'splash' ? 'none' : activeTheme(name);
  const theme = THEMES.find((x) => x.id === themeId) || THEMES[0];
  const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  let dark = s.theme === 'dark' || (s.theme === 'auto' && sysDark);
  if (themeId !== 'none') dark = theme.dark;
  else if (!s.bgPhoto && s.bg === 5) dark = true;
  root.classList.toggle('dark', dark);
  root.style.setProperty('--op', String(Math.max(0.2, Math.min(1, s.op / 100))));

  let color = SWATCHES[s.bg] ? SWATCHES[s.bg].c : SWATCHES[0].c;
  if (s.theme === 'dark' && s.bg !== 5) color = '#151A33';
  if (s.theme === 'auto' && sysDark && s.bg !== 5) color = '#151A33';
  bg.innerHTML = '';
  bg.style.backgroundImage = '';
  bg.style.filter = '';
  const bright = 1 + s.br / 100;
  const layer = themeId !== 'none' ? themeLayer(themeId, true) : null;
  if (layer) {
    bg.style.background = layer.bg;
    bg.innerHTML = layer.html;
    bg.style.filter = `brightness(${bright})`;
  } else if (s.bgPhoto) {
    bg.style.background = '#000';
    bg.innerHTML = `<div class="pat" style="background:url('${s.bgPhoto}') center/cover;filter:blur(${s.blur}px) brightness(${bright});transform:scale(${s.blur ? 1.08 : 1})"></div>`;
  } else {
    bg.style.background = mix(color, s.br);
  }
  root.style.setProperty('--bg', getComputedStyle(bg).backgroundColor);
}

export function greetingKey() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 18 ? 'day' : 'evening';
}
