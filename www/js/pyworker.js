// Runs Python with Pyodide in a separate thread. Needs the internet on first use.
const BASE = 'https://cdn.jsdelivr.net/npm/pyodide@0.29.5/';
let py = null;
let lines = [];

async function init() {
  postMessage({ type: 'status', text: 'Загружаю Python (≈12 МБ, только при первом запуске)…' });
  importScripts(BASE + 'pyodide.js');
  py = await loadPyodide({ indexURL: BASE });
  py.setStdout({ batched: (s) => postMessage({ type: 'log', text: s }) });
  py.setStderr({ batched: (s) => postMessage({ type: 'err', text: s }) });
  // input(): answers come from the "Ввод данных" field, one line each.
  py.setStdin({
    stdin: () => {
      const v = lines.length ? lines.shift() : null;
      postMessage({ type: 'in', text: v === null ? '(нет данных — заполните поле «Ввод данных»)' : '> ' + v });
      return v === null ? null : v;
    },
  });
  postMessage({ type: 'ready' });
}

onmessage = async (e) => {
  const job = typeof e.data === 'string' ? { code: e.data, input: '' } : e.data;
  lines = String(job.input || '').split(/\r?\n/).filter((x, i, a) => !(i === a.length - 1 && x === ''));
  try {
    if (!py) await init();
    await py.runPythonAsync(job.code);
  } catch (err) {
    const msg = String((err && err.message) || err);
    const ls = msg.trim().split('\n');
    postMessage({ type: 'err', text: ls.slice(-3).join('\n') });
  }
  postMessage({ type: 'done' });
};
