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

// Relative luminance (0..1) of an "rgb(r, g, b)" or "#rrggbb" colour.
function luminance(c) {
  let ch;
  if (c.startsWith('#')) { const n = parseInt(c.slice(1, 7), 16); ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  else ch = (c.match(/\d+(\.\d+)?/g) || [255, 255, 255]).slice(0, 3).map(Number);
  const [r, g, b] = ch.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
// Average brightness of a background photo, measured once and cached.
const photoLum = new Map();
function measurePhoto(url) {
  if (photoLum.has(url)) return photoLum.get(url);
  photoLum.set(url, null);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = 24; c.height = 24;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, 24, 24);
    const d = g.getImageData(0, 0, 24, 24).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += luminance(`rgb(${d[i]}, ${d[i + 1]}, ${d[i + 2]})`);
    photoLum.set(url, sum / (d.length / 4));
    applyLook();
  };
  img.src = url;
  return null;
}

export function applyLook(name = currentName) {
  const s = state.settings;
  const root = document.documentElement;
  const bg = document.getElementById('bg');
  const themeId = name === 'splash' ? 'none' : activeTheme(name);
  const theme = THEMES.find((x) => x.id === themeId) || THEMES[0];
  const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const bright = 1 + s.br / 100;
  root.style.setProperty('--op', String(Math.max(0.2, Math.min(1, s.op / 100))));

  // 1) Draw the background and estimate how dark it is.
  let color = SWATCHES[s.bg] ? SWATCHES[s.bg].c : SWATCHES[0].c;
  const plain = themeId === 'none' && !s.bgPhoto;
  if (plain && s.bg !== 5 && (s.theme === 'dark' || (s.theme === 'auto' && sysDark))) color = '#151A33';
  bg.innerHTML = '';
  bg.style.backgroundImage = '';
  bg.style.filter = '';
  const layer = themeId !== 'none' ? themeLayer(themeId, true) : null;
  let lum;
  if (layer) {
    bg.style.background = layer.bg;
    bg.innerHTML = layer.html;
    bg.style.filter = `brightness(${bright})`;
    lum = (theme.dark ? 0.06 : 0.75) * bright;
  } else if (s.bgPhoto) {
    bg.style.background = '#000';
    bg.innerHTML = `<div class="pat" style="background:url('${s.bgPhoto}') center/cover;filter:blur(${s.blur}px) brightness(${bright});transform:scale(${s.blur ? 1.08 : 1})"></div>`;
    const m = measurePhoto(s.bgPhoto);
    lum = m === null ? 0.3 : m * bright;
  } else {
    const c = mix(color, s.br);
    bg.style.background = c;
    lum = luminance(c);
  }
  const bgDark = lum < 0.28;

  // 2) Text follows the background: "auto" picks light text on a dark
  //    background and dark text on a light one. A forced theme that clashes
  //    with the background gets a soft veil over the background instead.
  const dark = s.theme === 'dark' ? true : s.theme === 'light' ? false : bgDark;
  root.classList.toggle('dark', dark);
  root.classList.toggle('veil-light', !dark && bgDark);
  root.classList.toggle('veil-dark', dark && !bgDark);
  if (dark !== bgDark) root.style.setProperty('--op', String(Math.max(0.88, s.op / 100)));
  root.style.setProperty('--bg', getComputedStyle(bg).backgroundColor);
}

export function greetingKey() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 18 ? 'day' : 'evening';
}
