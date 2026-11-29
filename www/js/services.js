// Speech, app/content updates, and code runners.
import { plugin, toast } from './util.js';
import { state, save, getContent, setContent } from './store.js';

// ---------- speech ----------
const VOICE = { ru: 'ru-RU', uz: 'uz-UZ', en: 'en-US', tr: 'tr-TR', ar: 'ar-SA', zh: 'zh-CN' };
export async function speak(text, lang) {
  const phrase = String(text).split(/[\/,]/)[0].trim();
  if (!phrase) return;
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
self.prompt = () => null;
onmessage = async (e) => {
  try { await (0, eval)('(async () => {\\n' + e.data + '\\n})()'); }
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

export function runJs(code, onLine, timeoutMs = 5000) {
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
    w.postMessage(code);
  });
}

let py = null;
let pyReady = false;
export function pythonLoaded() { return pyReady; }
export function runPython(code, onLine) {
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
    py.postMessage(code);
  });
}
