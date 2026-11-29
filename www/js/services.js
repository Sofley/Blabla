// Speech, app/content updates, and code runners.
import { plugin, toast } from './util.js';
import { state, save, getContent, setContent } from './store.js';

// ---------- speech ----------
// 1) Recorded neural voice (Piper, files in www/audio) — natural pronunciation, offline.
// 2) The phone's speech engine for anything not recorded (e.g. Uzbek, own notes).
const VOICE = { ru: 'ru-RU', uz: 'uz-UZ', en: 'en-US', tr: 'tr-TR', ar: 'ar-SA', zh: 'zh-CN' };
export function speechText(text) {
  let t = String(text ?? '').trim();
  if (!/[.!?。！？؟]$/.test(t)) t = t.split(/\/|,|،/)[0].trim();
  return t;
}
export function speechKey(lang, text) {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(`${lang}|${text}`)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
let audioIndex = null;
async function recorded(lang, text) {
  if (!audioIndex) {
    audioIndex = fetch('audio/index.json').then((r) => (r.ok ? r.json() : { files: [] })).then((j) => new Set(j.files || [])).catch(() => new Set());
  }
  const key = speechKey(lang, text);
  return (await audioIndex).has(key) ? `audio/${key}.ogg` : null;
}
let player = null;
export async function speak(text, lang, button) {
  const phrase = speechText(text);
  if (!phrase) return;
  if (player) { player.pause(); player = null; }
  document.querySelectorAll('.say.playing').forEach((b) => b.classList.remove('playing'));
  const url = await recorded(lang, phrase);
  if (url) {
    try {
      player = new Audio(url);
      if (button) { button.classList.add('playing'); player.onended = () => button.classList.remove('playing'); }
      await player.play();
      return;
    } catch (_) { if (button) button.classList.remove('playing'); /* fall back to the speech engine */ }
  }
  const code = VOICE[lang] || 'ru-RU';
  const tts = plugin('TextToSpeech');
  if (tts) {
    try {
      const { languages } = await tts.getSupportedLanguages().catch(() => ({ languages: [] }));
      if (languages.length && !languages.some((l) => l.toLowerCase().startsWith(lang))) {
        toast('Нет голоса для этого языка: Настройки Android → Синтез речи → установить язык');
        return;
      }
      await tts.speak({ text: phrase, lang: code, rate: 0.85 });
    } catch (e) {
      toast('Озвучка не сработала: проверьте синтез речи в настройках Android');
    }
    return;
  }
  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(phrase);
    u.lang = code;
    u.rate = 0.85;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } else {
    toast('Озвучка недоступна на этом устройстве');
  }
}

// ---------- updates ----------
export const REPO = 'Sofley/Blabla';
export const BRANCH = 'linguacode';
const TAG = 'lc-v';
const CONTENT_URL = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/www/data/content.json`;

export function cmpVer(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}

export async function appVersion() {
  const App = plugin('App');
  if (App) {
    try { return (await App.getInfo()).version; } catch (_) { /* fall back */ }
  }
  return window.LC_VERSION || '1.0.0';
}

export async function checkApp(force = false) {
  if (!navigator.onLine) return state.update.app;
  if (!force && Date.now() - state.update.checkedAt < 6 * 3600e3) return state.update.app;
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=30`, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
  if (!r.ok) throw new Error('GitHub ' + r.status);
  const list = await r.json();
  const rel = list.find((x) => !x.draft && !x.prerelease && String(x.tag_name).startsWith(TAG));
  const cur = await appVersion();
  state.update.app = null;
  if (rel) {
    const v = rel.tag_name.slice(TAG.length);
    const apk = (rel.assets || []).find((a) => a.name.endsWith('.apk'));
    if (apk && cmpVer(v, cur) > 0) state.update.app = { version: v, url: apk.browser_download_url, notes: rel.body || '', page: rel.html_url };
  }
  state.update.checkedAt = Date.now();
  save();
  return state.update.app;
}

export async function checkContent(force = false) {
  if (!navigator.onLine) return 0;
  if (!force && Date.now() - state.update.contentCheckedAt < 3 * 3600e3) return 0;
  const r = await fetch(`${CONTENT_URL}?t=${Date.now()}`, { cache: 'no-store' });
  state.update.contentCheckedAt = Date.now();
  save();
  if (!r.ok) throw new Error('content ' + r.status);
  const next = await r.json();
  if (next && Array.isArray(next.weeks) && next.version > getContent().version) {
    setContent(next);
    return next.version;
  }
  return 0;
}

export async function openUrl(url) {
  const B = plugin('Browser');
  if (B) {
    try { await B.open({ url }); return; } catch (_) { /* fall back */ }
  }
  window.open(url, '_blank', 'noopener');
}

// ---------- code runners ----------
const JS_WORKER = `
const fmt = (x) => { if (typeof x === 'string') return x; if (x === undefined) return 'undefined';
  if (typeof x === 'function') return x.toString(); try { return JSON.stringify(x); } catch (e) { return String(x); } };
const out = (type, a) => postMessage({ type, text: a.map(fmt).join(' ') });
console.log = (...a) => out('log', a); console.info = console.log; console.warn = (...a) => out('log', a);
console.error = (...a) => out('err', a); console.table = (x) => out('log', [x]);
let lines = [];
self.prompt = (msg) => {
  if (msg !== undefined && msg !== '') out('log', [msg]);
  const v = lines.length ? lines.shift() : null;
  out('in', [v === null ? '(нет данных — заполните поле «Ввод данных»)' : '> ' + v]);
  return v;
};
onmessage = async (e) => {
  lines = String(e.data.input || '').split(/\\r?\\n/).filter((x, i, a) => !(i === a.length - 1 && x === ''));
  try { await (0, eval)('(async () => {\\n' + e.data.code + '\\n})()'); }
  catch (err) { out('err', [(err && err.name ? err.name + ': ' : '') + (err && err.message ? err.message : String(err))]); }
  postMessage({ type: 'done' });
};`;

export function checkJsSyntax(code) {
  try {
    // Compiles without running.
    new Function('return (async () => {\n' + code + '\n})');
    return null;
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
}

export function runJs(code, onLine, timeoutMs = 5000, input = '') {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([JS_WORKER], { type: 'text/javascript' }));
    const w = new Worker(url);
    const stop = (reason) => {
      clearTimeout(timer);
      w.terminate();
      URL.revokeObjectURL(url);
      if (reason) onLine('err', reason);
      resolve();
    };
    const timer = setTimeout(() => stop(`Остановлено: программа работает дольше ${timeoutMs / 1000} с (бесконечный цикл?)`), timeoutMs);
    w.onmessage = (e) => (e.data.type === 'done' ? stop() : onLine(e.data.type, e.data.text));
    w.onerror = (e) => { e.preventDefault(); stop(e.message || 'Ошибка'); };
    w.postMessage({ code, input });
  });
}

let py = null;
let pyReady = false;
export function pythonLoaded() { return pyReady; }
export function runPython(code, onLine, input = '') {
  return new Promise((resolve) => {
    if (!py) py = new Worker('js/pyworker.js');
    const timeoutMs = pyReady ? 20000 : 120000;
    const timer = setTimeout(() => {
      const msg = pyReady ? 'Остановлено: программа работает дольше 20 с' : 'Python не загрузился: нужен интернет при первом запуске';
      py.terminate();
      py = null;
      pyReady = false;
      onLine('err', msg);
      resolve();
    }, timeoutMs);
    py.onmessage = (e) => {
      const { type, text } = e.data;
      if (type === 'ready') { pyReady = true; return; }
      if (type === 'done') { clearTimeout(timer); resolve(); return; }
      onLine(type, text);
    };
    py.postMessage({ code, input });
  });
}
