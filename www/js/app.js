import { state, loadContent, currentDay, device } from './store.js';
import { setLang } from './i18n.js';
import { initDelegation, setRerender, currentScreen, applyLook } from './core.js';
import { toast, plugin } from './util.js';
import { checkApp, checkContent } from './services.js';
import * as lang from './screens-lang.js';
import * as itScreens from './screens-it.js';
import * as me from './screens-me.js';
import { scratch } from './scratch.js';

const ROUTES = {
  splash: lang.splash, login: lang.login, home: lang.home, plan: lang.plan, lesson: lang.lesson,
  review: lang.review, tests: lang.tests, test: lang.test,
  it: itScreens.it, itday: itScreens.itday, trace: itScreens.trace, sandbox: itScreens.sandbox,
  project: itScreens.project, security: itScreens.security,
  settings: me.settings, themes: me.themes, avatars: me.avatars, profile: me.profile, export: me.exportScreen, scratch,
};

function route() {
  const [name, ...params] = (location.hash.replace(/^#/, '') || '').split('/');
  let target = ROUTES[name] ? name : 'home';
  if (!state.profile && target !== 'splash') target = 'login';
  if (state.profile && target === 'login') target = 'home';
  if (target === 'lesson' && !params[0]) params[0] = String(currentDay());
  const uiLang = state.profile ? state.settings.ui : device.ui;
  if (document.documentElement.lang !== uiLang) setLang(uiLang);
  applyLook();
  const run = () => {
    try { ROUTES[target](params); }
    catch (e) {
      console.error(e);
      document.getElementById('view').innerHTML = `<div class="card" style="margin-top:40px">Что-то пошло не так на этом экране.<br><span class="small muted">${String(e.message).replace(/[<>&]/g, '')}</span><br><a href="#home">На главную</a></div>`;
    }
  };
  setRerender(run);
  run();
}

async function backgroundChecks() {
  if (!navigator.onLine) return;
  try {
    const v = await checkContent();
    if (v) { toast(`Контент обновлён до версии ${v}`); route(); }
  } catch (_) { /* offline or GitHub unavailable — try next time */ }
  try {
    const a = await checkApp();
    if (a && currentScreen() === 'home') route();
  } catch (_) { /* ignore */ }
}

async function main() {
  await loadContent();
  setLang(state.profile ? state.settings.ui : device.ui);
  initDelegation();
  window.addEventListener('hashchange', route);
  window.addEventListener('lc-toast', (e) => toast(e.detail));
  window.addEventListener('online', () => { toast('Интернет есть'); if (['home', 'settings'].includes(currentScreen())) route(); backgroundChecks(); });
  window.addEventListener('offline', () => { toast('Офлайн: всё продолжает работать'); if (['home', 'settings'].includes(currentScreen())) route(); });
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyLook());

  const App = plugin('App');
  if (App) {
    App.addListener('backButton', () => {
      const s = currentScreen();
      if (s === 'home' || s === 'login' || s === 'splash') App.exitApp();
      else if (history.length > 1) history.back();
      else location.hash = '#home';
    });
    App.addListener('resume', () => backgroundChecks());
  }

  if (!sessionStorage.getItem('lcSplash')) location.hash = '#splash';
  else if (!location.hash) location.hash = state.profile ? '#home' : '#login';
  route();
  setTimeout(backgroundChecks, 2500);
}

main();
