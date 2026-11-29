// Local state: profile, settings and progress live on the device (localStorage).
const KEY = 'lc.state.v1';
const CONTENT_KEY = 'lc.content.v1';
export const INTERVALS = [1, 2, 4, 7, 14, 30];

const DEFAULTS = {
  profile: null,
  settings: {
    bg: 0, theme: 'light', ui: 'ru', br: 0, op: 92, blur: 0,
    bgPhoto: null, themeBg: 'none', autoTheme: true,
    widgets: { streak: true, word: true, plan: true, code: true, safe: true },
  },
  startDate: null,
  dayOverride: null,
  days: {},      // "5": { lang: true, it: true }
  words: {},     // "5:2": { box: 2, due: "2026-12-04" }
  notes: {},     // "5:2": { uz: "...", en: "..." } — own translations
  examples: {},  // "5": "text"
  tests: {},     // "1": { score, total, date }
  it: {},        // "9": { java: true, py: true, cpp: false, js: true }
  sec: {},       // "3": true
  secList: {},   // "0": true
  project: {},   // "4": true
  code: null,    // project code { html, css, js }
  sandbox: { lang: 'js', js: null, py: null },
  update: { app: null, checkedAt: 0, contentCheckedAt: 0 },
};

function merge(base, extra) {
  if (!extra || typeof extra !== 'object' || Array.isArray(extra)) return extra === undefined ? base : extra;
  const out = Array.isArray(base) ? [] : { ...base };
  for (const k of Object.keys(extra)) {
    out[k] = base && typeof base[k] === 'object' && base[k] !== null && !Array.isArray(base[k]) ? merge(base[k], extra[k]) : extra[k];
  }
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? merge(DEFAULTS, JSON.parse(raw)) : structuredClone(DEFAULTS);
  } catch (e) {
    return structuredClone(DEFAULTS);
  }
}

export const state = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    // Storage full (usually a large photo): drop the photos and try again.
    state.settings.bgPhoto = null;
    if (state.profile) state.profile.photo = null;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* give up quietly */ }
    window.dispatchEvent(new CustomEvent('lc-toast', { detail: 'Память заполнена: фото не сохранено' }));
  }
}

export function exportBackup() {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}

export function importBackup(code) {
  const data = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
  if (!data || typeof data !== 'object' || !('settings' in data)) throw new Error('bad backup');
  const next = merge(DEFAULTS, data);
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, next);
  save();
}

export function resetAll() {
  localStorage.removeItem(KEY);
  location.hash = '#login';
  location.reload();
}

// ---- dates ----
export function isoDay(d = new Date()) {
  const t = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return t.toISOString().slice(0, 10);
}
export function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return isoDay(d);
}
export function currentDay() {
  if (state.dayOverride) return state.dayOverride;
  if (!state.startDate) return 1;
  const ms = new Date(isoDay() + 'T12:00:00') - new Date(state.startDate + 'T12:00:00');
  return Math.max(1, Math.min(60, Math.floor(ms / 86400000) + 1));
}
export function streak() {
  let n = 0;
  for (let d = currentDay(); d >= 1; d--) {
    const x = state.days[d];
    if (x && (x.lang || x.it)) n++;
    else if (d !== currentDay()) break;
  }
  return n;
}

// ---- spaced repetition ----
export function markWord(id, known) {
  const w = state.words[id] || { box: 0 };
  w.box = known ? Math.min(INTERVALS.length - 1, (w.seen ? w.box + 1 : 1)) : 0;
  w.seen = true;
  w.due = addDays(isoDay(), INTERVALS[w.box]);
  state.words[id] = w;
  save();
}
export function dueWords() {
  const today = isoDay();
  return Object.entries(state.words).filter(([, w]) => w.due && w.due <= today).map(([id]) => id);
}
export function learnedCount() {
  return Object.values(state.words).filter((w) => w.seen).length;
}

// ---- content ----
let content = null;
export async function loadContent() {
  const bundled = await fetch('data/content.json').then((r) => r.json());
  content = bundled;
  try {
    const cached = JSON.parse(localStorage.getItem(CONTENT_KEY) || 'null');
    if (cached && cached.version > bundled.version) content = cached;
  } catch (_) { /* ignore broken cache */ }
  return content;
}
export function getContent() { return content; }
export function setContent(next) {
  content = next;
  localStorage.setItem(CONTENT_KEY, JSON.stringify(next));
}

export function weekOf(day) { return Math.min(8, Math.ceil(day / 7)); }
export function dayData(day) {
  for (const w of content.weeks) {
    const d = w.days.find((x) => x.d === day);
    if (d) return { week: w, day: d };
  }
  return null;
}
export function isTestDay(day) { return day % 7 === 0 || day > 56; }
export function findWord(ru) {
  for (const w of content.weeks) for (const d of w.days) {
    const i = d.words.findIndex((x) => x.ru === ru);
    if (i >= 0) return { ...d.words[i], id: `${d.d}:${i}` };
  }
  return null;
}
export function wordWithNotes(id, word) {
  return { ...word, ...Object.fromEntries(Object.entries(state.notes[id] || {}).filter(([k, v]) => v && !word[k])) };
}
