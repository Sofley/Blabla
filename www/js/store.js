// Local data. Several people can share one phone: each account has its own
// progress and settings (key lc.user.<id>) and a 4-digit PIN. Nothing leaves
// the device unless the user saves a backup file.
const ACC_KEY = 'lc.accounts.v1';
const DEV_KEY = 'lc.device.v1';
const OLD_KEY = 'lc.state.v1';
const CONTENT_KEY = 'lc.content.v1';
const SESSION_KEY = 'lc.active';
export const INTERVALS = [1, 2, 4, 7, 14, 30];

const DEFAULTS = {
  profile: null,
  settings: {
    bg: 0, theme: 'auto', ui: 'ru', br: 0, op: 92, blur: 0,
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
  scratch: null, // { prog: [...blocks], done: { conceptId: true } }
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
const readJSON = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? fallback; } catch (_) { return fallback; } };
const userKey = (id) => `lc.user.${id}`;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---- device-level settings (language of the login screen) ----
export const device = readJSON(DEV_KEY, { ui: 'ru' });
export function saveDevice() { localStorage.setItem(DEV_KEY, JSON.stringify(device)); }

// ---- accounts ----
let accounts = readJSON(ACC_KEY, []);
function saveAccounts() { localStorage.setItem(ACC_KEY, JSON.stringify(accounts)); }

// One-time migration from the single-user version 1.0.0.
(function migrate() {
  const old = readJSON(OLD_KEY, null);
  if (!old || accounts.length) return;
  if (old.profile) {
    const id = newId();
    localStorage.setItem(userKey(id), JSON.stringify(old));
    accounts.push({ id, name: old.profile.name, avatar: old.profile.avatar, photo: old.profile.photo || null, pin: null, created: old.profile.created || old.startDate });
    saveAccounts();
  }
  localStorage.removeItem(OLD_KEY);
}());

export function listAccounts() { return accounts.map((a) => ({ ...a })); }
export function getAccount(id) { return accounts.find((a) => a.id === id) || null; }

async function hashPin(id, pin) {
  const text = `linguacode:${id}:${pin}`;
  if (globalThis.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 0x811c9dc5;
  for (const ch of new TextEncoder().encode(text)) { h ^= ch; h = Math.imul(h, 0x01000193) >>> 0; }
  return 'f' + h.toString(16);
}
export const validPin = (pin) => /^\d{4}$/.test(String(pin));

export async function createAccount(name, pin) {
  if (!validPin(pin)) throw new Error('PIN должен состоять из 4 цифр');
  const id = newId();
  const data = structuredClone(DEFAULTS);
  data.settings.ui = device.ui;
  data.profile = { name, email: '', avatar: 'ar1', photo: null, status: 'Учусь каждый день', statusColor: '#15803D', created: isoDay() };
  data.startDate = isoDay();
  localStorage.setItem(userKey(id), JSON.stringify(data));
  accounts.push({ id, name, avatar: 'ar1', photo: null, pin: await hashPin(id, pin), created: isoDay() });
  saveAccounts();
  return id;
}
export async function checkPin(id, pin) {
  const a = getAccount(id);
  return !!a && !!a.pin && a.pin === await hashPin(id, pin);
}
export async function setPin(id, pin) {
  const a = getAccount(id);
  if (!a || !validPin(pin)) throw new Error('bad pin');
  a.pin = await hashPin(id, pin);
  saveAccounts();
}
export function deleteAccount(id) {
  accounts = accounts.filter((a) => a.id !== id);
  saveAccounts();
  localStorage.removeItem(userKey(id));
  if (activeId === id) logout();
}

// ---- the signed-in user's state ----
export const state = structuredClone(DEFAULTS);
let activeId = null;
export function currentAccountId() { return activeId; }

function loadInto(id) {
  const data = merge(DEFAULTS, readJSON(userKey(id), {}));
  // 1.1.2: text colour follows the background by default.
  if (!data.settings.lookV2) { if (data.settings.theme === 'light') data.settings.theme = 'auto'; data.settings.lookV2 = true; }
  if (data.profile && !data.profile.status) Object.assign(data.profile, { status: 'Учусь каждый день', statusColor: '#15803D' });
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, data);
}
export function login(id) {
  if (!getAccount(id)) return false;
  activeId = id;
  loadInto(id);
  sessionStorage.setItem(SESSION_KEY, id);
  return true;
}
export function logout() {
  activeId = null;
  sessionStorage.removeItem(SESSION_KEY);
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, structuredClone(DEFAULTS));
}
// Stay signed in while the app is open; a fresh start asks for the PIN again.
(function resume() {
  const id = sessionStorage.getItem(SESSION_KEY);
  if (id && getAccount(id)) login(id);
}());

export function save() {
  if (!activeId) return;
  const write = () => localStorage.setItem(userKey(activeId), JSON.stringify(state));
  try {
    write();
  } catch (e) {
    // Storage full (usually a large photo): drop the photos and try again.
    state.settings.bgPhoto = null;
    if (state.profile) state.profile.photo = null;
    try { write(); } catch (_) { /* give up quietly */ }
    window.dispatchEvent(new CustomEvent('lc-toast', { detail: 'Память заполнена: фото не сохранено' }));
  }
  const a = getAccount(activeId);
  if (a && state.profile) {
    const next = { name: state.profile.name, avatar: state.profile.avatar, photo: state.profile.photo || null };
    if (a.name !== next.name || a.avatar !== next.avatar || a.photo !== next.photo) { Object.assign(a, next); saveAccounts(); }
  }
}

// ---- backups ----
// File backup: JSON with the account (including its PIN hash) and all progress.
export function exportBackupJSON() {
  const a = getAccount(activeId);
  return JSON.stringify({ app: 'LinguaCode', format: 2, date: isoDay(), account: a, state }, null, 1);
}
// Short text code (version 1 format) — progress only, for copying into a chat.
export function exportBackup() {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}
// Accepts a backup file (JSON) or a text code. Returns the restored account id.
export function importBackup(text) {
  const raw = String(text).trim();
  let data;
  let acc = null;
  if (raw.startsWith('{')) {
    const j = JSON.parse(raw);
    if (j.app === 'LinguaCode' && j.state) { data = j.state; acc = j.account || null; } else data = j;
  } else {
    data = JSON.parse(decodeURIComponent(escape(atob(raw))));
  }
  if (!data || typeof data !== 'object' || !('settings' in data) || !data.profile) throw new Error('bad backup');
  let id = acc && acc.id;
  const existing = id ? getAccount(id) : null;
  if (!id) id = newId();
  const meta = { id, name: data.profile.name, avatar: data.profile.avatar, photo: data.profile.photo || null, pin: acc ? acc.pin || null : null, created: (acc && acc.created) || data.startDate };
  if (existing) Object.assign(existing, meta); else accounts.push(meta);
  saveAccounts();
  localStorage.setItem(userKey(id), JSON.stringify(merge(DEFAULTS, data)));
  if (activeId === id) loadInto(id);
  return id;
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
