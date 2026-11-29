// Runs Python with Pyodide in a separate thread. Needs the internet on first use.
const BASE = 'https://cdn.jsdelivr.net/npm/pyodide@0.29.5/';
let py = null;

async function init() {
  postMessage({ type: 'status', text: 'Загружаю Python (≈12 МБ, только при первом запуске)…' });
  importScripts(BASE + 'pyodide.js');
  py = await loadPyodide({ indexURL: BASE });
  py.setStdout({ batched: (s) => postMessage({ type: 'log', text: s }) });
  py.setStderr({ batched: (s) => postMessage({ type: 'err', text: s }) });
  py.setStdin({ stdin: () => null });
  postMessage({ type: 'ready' });
}

onmessage = async (e) => {
  try {
    if (!py) await init();
    await py.runPythonAsync(e.data);
  } catch (err) {
    const msg = String((err && err.message) || err);
    const lines = msg.trim().split('\n');
    postMessage({ type: 'err', text: lines.slice(-3).join('\n') });
  }
  postMessage({ type: 'done' });
};
