/* Marvan — логика сайта. Без библиотек. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const S = window.SITE || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* приватный режим */ } },
  };

  // ============================================================
  //  ДАННЫЕ: покрытия и товары
  // ============================================================
  const FINISHES = {
    champagne: { name: 'Матовая шампань', short: 'Шампань', light: '#F1E5CB', mid: '#C4AA82', dark: '#7F6646',
      text: 'Тёплое золото без блеска. Самое универсальное: к чёрной, коньячной и бежевой коже.' },
    nickel: { name: 'Тёмный никель', short: 'Графит', light: '#9C9A96', mid: '#4D4C49', dark: '#1F1E1D',
      text: 'Глубокий графит. Для мужских аксессуаров и минималистичных моделей.' },
    silver: { name: 'Сатиновое серебро', short: 'Серебро', light: '#FAF9F6', mid: '#CFCBC4', dark: '#8A867F',
      text: 'Холодный приглушённый блеск без желтизны. Для серой, синей и белой кожи.' },
    bronze: { name: 'Античная бронза', short: 'Бронза', light: '#B9966F', mid: '#755D46', dark: '#3A2B1F',
      text: 'Патина с ручной брашировкой рельефа. Для винтажных и седельных изделий.' },
  };
  const FINISH_KEYS = Object.keys(FINISHES);

  // Товары приходят с сервера (/api/products) и добавляются через админку.
  let PRODUCTS = [];
  const escHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, forms) => forms[(n % 100 > 10 && n % 100 < 20) ? 2 : [2, 0, 1, 1, 1, 2][Math.min(n % 10, 5)]];
  // Ступени цен — только из данных товара: tiers = [{ from: 50, price: 9000 }]. Ничего не придумываем.
  const tiers = (p) => {
    if (p.price == null) return [{ q: `от ${p.moq}`, v: null }];
    const extra = (Array.isArray(p.tiers) ? p.tiers : []).filter((t) => t && t.from > p.moq).sort((a, b) => a.from - b.from)
      .map((t) => ({ q: `от ${t.from}`, v: t.price ?? null }));
    return [{ q: `от ${p.moq}`, v: p.price }, ...extra, { q: 'крупный опт', v: null }];
  };
  const rub = (n) => n.toLocaleString('ru-RU') + ' ' + (S.currency || 'сум');

  // ============================================================
  //  ИЛЛЮСТРАЦИИ: векторная фурнитура, окрашиваемая в выбранное покрытие
  // ============================================================
  let uid = 0;
  const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z`;
  const ring = (cx, cy, R, r) => `M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 -${2 * R} 0zM${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 -${2 * r} 0z`;

  const SHAPES = {
    clasp: (m, e) => `
      <path d="${rr(40, 66, 160, 108, 54)}" fill="${m}"/>
      <path d="${rr(52, 78, 136, 84, 42)}" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.5"/>
      <path d="${rr(54, 80, 132, 80, 40)}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1"/>
      <g transform="rotate(-18 120 120)">
        <path d="${rr(104, 52, 32, 136, 16)}" fill="${e}" stroke="rgba(0,0,0,.25)"/>
        <path d="${rr(110, 58, 20, 124, 10)}" fill="none" stroke="rgba(255,255,255,.4)"/>
      </g>
      <circle cx="120" cy="120" r="10" fill="${m}" stroke="rgba(0,0,0,.3)"/>
      <circle cx="66" cy="120" r="5" fill="${e}" stroke="rgba(0,0,0,.25)"/>
      <circle cx="174" cy="120" r="5" fill="${e}" stroke="rgba(0,0,0,.25)"/>`,
    zipper: (m, e) => `
      <path d="M90 28h60a6 6 0 0 1 6 7l-8 50a8 8 0 0 1-8 7h-40a8 8 0 0 1-8-7l-8-50a6 6 0 0 1 6-7z" fill="${e}" stroke="rgba(0,0,0,.25)"/>
      <path d="M100 40h40l-5 38h-30z" fill="none" stroke="rgba(255,255,255,.35)"/>
      <path d="${rr(110, 72, 20, 28, 8)}" fill="${m}" stroke="rgba(0,0,0,.3)"/>
      <path d="${rr(100, 92, 40, 128, 20)} ${rr(112, 176, 16, 30, 8)}" fill="${m}" fill-rule="evenodd" stroke="rgba(0,0,0,.18)"/>
      <path d="M108 104v62" stroke="rgba(255,255,255,.5)" stroke-width="2" stroke-linecap="round"/>`,
    lock: (m, e) => `
      <path d="${rr(44, 66, 152, 112, 16)}" fill="${m}"/>
      <path d="${rr(54, 76, 132, 92, 10)}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/>
      <path d="${rr(56, 78, 128, 88, 9)}" fill="none" stroke="rgba(0,0,0,.18)"/>
      <path d="${rr(92, 46, 56, 30, 10)}" fill="${e}" stroke="rgba(0,0,0,.28)"/>
      <path d="M100 56h40" stroke="rgba(255,255,255,.4)" stroke-width="2" stroke-linecap="round"/>
      <circle cx="120" cy="124" r="15" fill="${e}" stroke="rgba(0,0,0,.25)"/>
      <path d="M120 116a5 5 0 0 1 3 9l2 9h-10l2-9a5 5 0 0 1 3-9z" fill="rgba(20,18,16,.6)"/>
      <circle cx="62" cy="84" r="3.5" fill="${e}"/><circle cx="178" cy="84" r="3.5" fill="${e}"/>
      <circle cx="62" cy="160" r="3.5" fill="${e}"/><circle cx="178" cy="160" r="3.5" fill="${e}"/>`,
    snap: (m, e) => `
      <path d="${ring(120, 50, 30, 18)}" fill="${m}" fill-rule="evenodd" stroke="rgba(0,0,0,.15)"/>
      <path d="${rr(108, 76, 24, 16, 6)}" fill="${e}" stroke="rgba(0,0,0,.25)"/>
      <path d="${rr(112, 90, 16, 18, 5)}" fill="${m}" stroke="rgba(0,0,0,.2)"/>
      <path d="${rr(78, 104, 84, 120, 42)} ${rr(94, 122, 52, 84, 26)}" fill="${m}" fill-rule="evenodd" stroke="rgba(0,0,0,.15)"/>
      <path d="${rr(140, 126, 12, 62, 6)}" fill="${e}" stroke="rgba(0,0,0,.3)"/>
      <path d="M90 150v34" stroke="rgba(255,255,255,.55)" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M104 40a18 18 0 0 1 14-8" stroke="rgba(255,255,255,.6)" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    chain: (m, e) => {
      let s = '';
      for (let i = 0; i < 6; i++) {
        const cx = 46 + i * 30, cy = 196 - i * 30, a = -45 + (i % 2 ? 10 : -10);
        s += `<g transform="translate(${cx} ${cy}) rotate(${a})"><path d="${rr(-28, -15, 56, 30, 15)} ${rr(-17, -6, 34, 12, 6)}" fill="${i % 2 ? e : m}" fill-rule="evenodd" stroke="rgba(0,0,0,.22)"/><path d="M-16 -11h32" stroke="rgba(255,255,255,.5)" stroke-width="1.5" stroke-linecap="round"/></g>`;
      }
      return s;
    },
    buckle: (m, e) => `
      <path d="${rr(40, 64, 160, 112, 30)} ${rr(58, 82, 124, 76, 18)}" fill="${m}" fill-rule="evenodd" stroke="rgba(0,0,0,.15)"/>
      <path d="${rr(48, 72, 144, 96, 24)}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/>
      <path d="${rr(52, 112, 112, 14, 7)}" fill="${e}" stroke="rgba(0,0,0,.3)"/>
      <path d="M60 116h90" stroke="rgba(255,255,255,.45)" stroke-width="1.5" stroke-linecap="round"/>
      <path d="${rr(40, 108, 26, 24, 8)}" fill="${e}" stroke="rgba(0,0,0,.25)"/>`,
    dring: (m, e) => `
      <path d="M66 54h44a66 66 0 0 1 0 132h-44z M84 72h26a48 48 0 0 1 0 96h-26z" fill="${m}" fill-rule="evenodd" stroke="rgba(0,0,0,.15)"/>
      <path d="${rr(56, 50, 34, 140, 10)}" fill="${e}" stroke="rgba(0,0,0,.25)"/>
      <path d="M150 84a52 52 0 0 1 10 40" stroke="rgba(255,255,255,.55)" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M68 62v116" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-linecap="round"/>`,
    stud: (m, e) => `
      <path d="M72 106a48 40 0 0 1 96 0z" fill="${m}" stroke="rgba(0,0,0,.18)"/>
      <path d="${rr(68, 102, 104, 14, 7)}" fill="${e}" stroke="rgba(0,0,0,.25)"/>
      <path d="M92 84a30 22 0 0 1 26-14" stroke="rgba(255,255,255,.65)" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M106 116h28l-4 30h-20z" fill="${e}" stroke="rgba(0,0,0,.25)"/>
      <path d="${rr(82, 144, 76, 16, 8)}" fill="${m}" stroke="rgba(0,0,0,.2)"/>
      <path d="${rr(113, 158, 14, 46, 3)}" fill="${e}" stroke="rgba(0,0,0,.25)"/>
      ${[0, 1, 2, 3, 4].map((i) => `<path d="M113 ${166 + i * 8}h14" stroke="rgba(0,0,0,.25)"/>`).join('')}`,
  };

  function drawSvg(shape, finishKey) {
    const f = FINISHES[finishKey]; const id = 'g' + (++uid);
    return `<svg viewBox="0 0 240 240" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${f.mid}"/><stop offset=".32" stop-color="${f.light}"/>
          <stop offset=".58" stop-color="${f.mid}"/><stop offset="1" stop-color="${f.dark}"/>
        </linearGradient>
        <linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${f.light}"/><stop offset=".5" stop-color="${f.mid}"/><stop offset="1" stop-color="${f.dark}"/>
        </linearGradient>
        <radialGradient id="${id}s"><stop offset="0" stop-color="rgba(34,32,30,.22)"/><stop offset="1" stop-color="rgba(34,32,30,0)"/></radialGradient>
      </defs>
      <ellipse cx="120" cy="224" rx="78" ry="9" fill="url(#${id}s)"/>
      ${SHAPES[shape](`url(#${id}m)`, `url(#${id}e)`)}
    </svg>`;
  }
  // Плавная смена покрытия: старая картинка растворяется, новая проявляется
  function swapSvg(host, html) {
    const old = host.firstElementChild;
    if (!old || matchMedia('(prefers-reduced-motion: reduce)').matches) { host.innerHTML = html; return; }
    const wrap = document.createElement('div'); wrap.innerHTML = html; const next = wrap.firstElementChild;
    host.style.position = 'relative';
    Object.assign(next.style, { position: 'absolute', inset: '0', margin: 'auto', opacity: '0', transition: 'opacity .6s cubic-bezier(.22,1,.36,1)' });
    old.style.transition = 'opacity .6s cubic-bezier(.22,1,.36,1)';
    host.appendChild(next);
    requestAnimationFrame(() => requestAnimationFrame(() => { next.style.opacity = '1'; old.style.opacity = '0'; }));
    setTimeout(() => { old.remove(); next.removeAttribute('style'); }, 650);
  }

  function swatches(host, current, onPick) {
    host.innerHTML = FINISH_KEYS.map((k) => `
      <button type="button" class="swatch" role="radio" aria-checked="${k === current}" data-f="${k}" aria-label="${FINISHES[k].name}">
        <span class="swatch__dot" style="background:linear-gradient(135deg,${FINISHES[k].light},${FINISHES[k].mid} 55%,${FINISHES[k].dark})"></span><span>${FINISHES[k].short}</span>
      </button>`).join('');
    const pick = (b) => {
      $$('.swatch', host).forEach((x) => { const on = x === b; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; });
      onPick(b.dataset.f);
    };
    $$('.swatch', host).forEach((x) => { x.tabIndex = x.dataset.f === current ? 0 : -1; });
    host.onclick = (e) => { const b = e.target.closest('.swatch'); if (b) pick(b); };
    host.onkeydown = (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
      const list = $$('.swatch', host).filter((x) => !x.hidden);
      const i = list.indexOf(document.activeElement); if (i < 0) return;
      const next = list[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length];
      e.preventDefault(); next.focus(); pick(next);
    };
  }

  // ============================================================
  //  АНАЛИТИКА: откуда пришёл посетитель и что он делал
  // ============================================================
  // Пути относительные — сайт работает и в корне домена, и в подпапке (GitHub Pages: /blabla/)
  const api = (p) => (S.apiBase || '') + p.replace(/^\//, '');
  // В режиме предпросмотра (window.PREVIEW_PRODUCTS) сервера нет: товары берутся из страницы, заявки не отправляются.
  const isPreview = Array.isArray(window.PREVIEW_PRODUCTS);
  // Есть ли у сайта свой сервер (VPS) или он лежит на GitHub Pages / любом хостинге без сервера.
  // Определяем сами: если /api/products отвечает — сервер есть; иначе каталог берётся из products.json.
  const noBackendHost = S.backend === false || /\.github\.io$/i.test(location.hostname);
  const canFetch = /^https?:$/.test(location.protocol) && !isPreview && !noBackendHost;
  const backendReady = canFetch
    ? fetch(api('/api/products'), { cache: 'no-cache' })
      .then(async (r) => ((r.headers.get('content-type') || '').includes('json') && r.ok ? r.json() : null))
      .catch(() => null)
    : Promise.resolve(null);
  let hasServer = false;
  const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
  const vid = store.get('lh_vid') || (store.set('lh_vid', rid()), store.get('lh_vid', rid()));
  let session; try { session = JSON.parse(sessionStorage.getItem('lh_s')); } catch { /* нет */ }
  if (!session) {
    const q = new URLSearchParams(location.search);
    session = { sid: rid(), ref: document.referrer, utm_source: q.get('utm_source') || '', utm_medium: q.get('utm_medium') || '', utm_campaign: q.get('utm_campaign') || '' };
    try { sessionStorage.setItem('lh_s', JSON.stringify(session)); } catch { /* нет */ }
    if (!store.get('lh_first')) store.set('lh_first', session); // первый источник — для заявки
  }
  const attribution = () => { const f = store.get('lh_first', session); return { ref: f.ref, utm_source: f.utm_source, utm_campaign: f.utm_campaign }; };

  function send(payload) {
    backendReady.then((list) => { if (Array.isArray(list)) sendNow(payload); });
  }
  function sendNow(payload) {
    const body = JSON.stringify({ ...payload, vid, sid: session.sid, ref: session.ref, utm_source: session.utm_source, utm_medium: session.utm_medium, utm_campaign: session.utm_campaign, path: location.pathname, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lang: navigator.language });
    const blob = new Blob([body], { type: 'application/json' });
    if (!(navigator.sendBeacon && navigator.sendBeacon(api('/api/track'), blob))) {
      fetch(api('/api/track'), { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
    }
  }
  function track(name, label) {
    send({ type: 'event', name, label });
    try { if (window.ym && S.analytics?.yandexMetrikaId) window.ym(+S.analytics.yandexMetrikaId, 'reachGoal', name); } catch { /* */ }
    try { if (window.gtag) window.gtag('event', name, { event_label: label }); } catch { /* */ }
  }
  send({ type: 'pageview' });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-track]');
    if (el) track(el.dataset.track, el.dataset.label || '');
  });

  // Внешние счётчики — только если указаны в config.js
  function loadScript(src) { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
  const ymId = S.analytics?.yandexMetrikaId;
  if (ymId) {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); }; window.ym.l = +new Date();
    loadScript('https://mc.yandex.ru/metrika/tag.js');
    window.ym(+ymId, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
  }
  const gaId = S.analytics?.googleAnalyticsId;
  if (gaId) {
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId));
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', gaId);
  }

  // ============================================================
  //  КОНТАКТЫ И СОЦСЕТИ из config.js
  // ============================================================
  const tgUrl = (text) => `https://t.me/${S.telegram}${text ? '?text=' + encodeURIComponent(text) : ''}`;
  $$('.js-tg').forEach((a) => { a.href = tgUrl(`Здравствуйте! Пишу с сайта ${S.brand || 'Marvan'}.`); a.target = '_blank'; a.rel = 'noopener'; });
  $$('.js-tg-nick').forEach((s) => { s.textContent = '@' + S.telegram; });
  $$('.js-phone').forEach((a) => { a.href = 'tel:' + S.phoneHref; a.textContent = S.phone; });
  // Пустые контакты в config.js не показываем
  $$('.js-email').forEach((a) => { if (!S.email) { a.closest('li').hidden = true; return; } a.href = 'mailto:' + S.email; a.textContent = S.email; });
  $$('.js-address').forEach((s) => { if (!S.address) { s.closest('li').hidden = true; return; } s.textContent = S.address; });
  $$('.js-hours').forEach((s) => { s.textContent = S.hours || ''; s.hidden = !S.hours; });
  if (!S.email) { const r = document.querySelector('input[name=channel][value=Email]'); if (r) r.closest('label').hidden = true; }
  $('#year').textContent = new Date().getFullYear();
  $$('.js-box-price').forEach((s) => { s.textContent = rub(S.samplesBoxPrice || 420000); });

  const ICONS = {
    telegram: ['Telegram', '<path d="M21.5 4.3 2.9 11.5c-1 .4-1 1.6.1 1.9l4.6 1.4 1.8 5.6c.2.7 1.1.9 1.6.4l2.6-2.4 4.8 3.5c.6.4 1.4.1 1.6-.6L22.9 5.6c.3-1-.6-1.7-1.4-1.3zM9.6 14.5l8.2-7.2-6.2 8.4-.3 3-1.7-4.2z" fill="currentColor"/>'],
    instagram: ['Instagram', '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor"/>'],
    youtube: ['YouTube', '<rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 9.2v5.6l5-2.8z" fill="currentColor"/>'],
    google: ['Google Карты', '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="10" r="2.4" fill="currentColor"/>'],
  };
  $('#socials').innerHTML = Object.entries(S.socials || {}).filter(([k, url]) => url && ICONS[k]).map(([k, url]) =>
    `<li><a href="${url}" target="_blank" rel="noopener" aria-label="${ICONS[k][0]}" title="${ICONS[k][0]}" data-track="social_click" data-label="${k}"><svg viewBox="0 0 24 24">${ICONS[k][1]}</svg></a></li>`).join('');

  // ============================================================
  //  HERO: смена покрытия меняет тон всей сцены
  // ============================================================
  const heroObj = $('#heroObject');
  heroObj.innerHTML = drawSvg('snap', 'champagne');
  swatches($('#heroSwatches'), 'champagne', (k) => {
    swapSvg(heroObj, drawSvg('snap', k));
    $('.stage').style.setProperty('--tone', FINISHES[k].mid);
    $('#heroFinishName').textContent = FINISHES[k].name;
  });

  // ============================================================
  //  КАТАЛОГ: 0 товаров — каталог скрыт, 1 — крупная карточка, больше — сетка
  // ============================================================
  const grid = $('#grid');
  const placeholderSvg = () => `<svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="112" r="64" fill="none" stroke="#C4AA82" stroke-width="1.5"/><rect x="96" y="70" width="48" height="84" rx="24" fill="none" stroke="#9E825E" stroke-width="2"/><path d="M120 70v24" stroke="#9E825E" stroke-width="2"/><circle cx="120" cy="124" r="6" fill="#9E825E"/></svg>`;
  const demoTag = (p) => (/^images\/demo\//.test(p.photo) ? '<span class="card__demo">Демо-фото</span>' : '');
  const visual = (p, finish) => p.photo
    ? `<img class="card__photo" src="${escHtml(p.photo)}" alt="${escHtml(p.title)}" loading="lazy">${demoTag(p)}`
    : p.draw ? drawSvg(p.draw, finish || p.finish) : placeholderSvg();
  const priceHtml = (p) => p.price == null
    ? '<span class="card__price">Цена по запросу</span>'
    : `<span class="card__price">${rub(p.price)}</span> <span class="card__unit">/ ${escHtml(p.unit)}</span>`;

  function cardHtml(p) {
    return `
    <button class="card reveal" type="button" data-id="${escHtml(p.id)}" data-tags="${escHtml(p.tags.join(' '))}" aria-haspopup="dialog">
      <div class="card__visual${p.photo ? ' card__visual--photo' : ''}">${visual(p)}</div>
      <div class="card__body">
        <span class="card__sku">${escHtml(p.id)}</span>
        <span class="card__title">${escHtml(p.title)}</span>
        <span class="card__use">${escHtml(p.use)}</span>
        <span class="card__desc">${escHtml(p.desc)}</span>
        <span class="card__foot">
          <span>${priceHtml(p)}</span>
          <span class="card__dots" aria-label="${p.finishes.length} ${plural(p.finishes.length, ['покрытие', 'покрытия', 'покрытий'])}">${p.finishes.map((k) => `<i style="background:${FINISHES[k].mid}"></i>`).join('')}</span>
        </span>
        <span class="card__more">Подробнее и цены →</span>
      </div>
    </button>`;
  }

  function renderCatalog() {
    const n = PRODUCTS.length;
    document.body.classList.toggle('no-products', n === 0);
    $('.skip').setAttribute('href', n ? '#catalog' : '#top');
    $('.skip').textContent = n ? 'Перейти к каталогу' : 'Перейти к содержимому';
    $('#factModels').textContent = n;
    $('#factModelsLabel').textContent = plural(n, ['модель', 'модели', 'моделей']) + ' в каталоге';
    if (!n) { grid.innerHTML = ''; return; }
    $('#catalogTitle').textContent = n === 1 ? 'Модель в наличии' : `${n} ${plural(n, ['модель', 'модели', 'моделей'])} — на любое изделие`;
    grid.classList.toggle('grid--single', n === 1);
    grid.innerHTML = PRODUCTS.map(cardHtml).join('');
    $$('.card', grid).forEach((el, i) => { el.style.setProperty('--d', Math.min(i, 6) * 70 + 'ms'); observeReveal(el); });
    // Фильтры: только те категории, в которых есть товары; при одной категории фильтры не нужны
    const used = new Set(PRODUCTS.flatMap((p) => p.tags));
    let visibleChips = 0;
    $$('.chip').forEach((c) => {
      const show = c.dataset.filter === 'all' || used.has(c.dataset.filter);
      c.hidden = !show; if (show && c.dataset.filter !== 'all') visibleChips++;
    });
    $('#filters').hidden = n < 3 || visibleChips < 2;
    // Убираем из корзины позиции, которых больше нет в каталоге
    window.MarvanShop?.prune(new Set(PRODUCTS.map((p) => p.id)));
  }

  // Приводим товар из products.json к полному виду — в файле можно указывать только нужные поля
  function normalizeProduct(p) {
    const finishes = (Array.isArray(p.finishes) ? p.finishes : FINISH_KEYS).filter((k) => FINISHES[k]);
    const fin = finishes.length ? finishes : FINISH_KEYS;
    return {
      use: '', desc: '', unit: 'шт.', moq: 1, draw: '', photo: '', specs: {}, ...p,
      id: String(p.id), title: String(p.title),
      price: p.price === '' || p.price == null || isNaN(+p.price) ? null : +p.price,
      tags: Array.isArray(p.tags) ? p.tags : [],
      finishes: fin, finish: fin.includes(p.finish) ? p.finish : fin[0],
    };
  }
  async function loadProducts() {
    await loadProductsInner();
    $('#formHint').textContent = hasServer
      ? 'Заявка сразу придёт менеджеру в Telegram.'
      : 'Откроется Telegram с готовым текстом заявки — останется нажать «Отправить».';
  }
  async function loadProductsInner() {
    if (isPreview) { PRODUCTS = window.PREVIEW_PRODUCTS.map(normalizeProduct); renderCatalog(); return; }
    const list = await backendReady;
    if (Array.isArray(list)) { hasServer = true; PRODUCTS = list; }
    else {
      try {
        const r = await fetch('products.json', { cache: 'no-cache' });
        const raw = r.ok ? await r.json() : [];
        PRODUCTS = (Array.isArray(raw) ? raw : []).filter((p) => p && p.id && p.title && !p.hidden).map(normalizeProduct);
      } catch { PRODUCTS = []; }
    }
    renderCatalog();
  }

  $('#filters').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    $$('.chip').forEach((c) => { const on = c === b; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', on); });
    const f = b.dataset.filter;
    $$('.card', grid).forEach((c, i) => {
      const show = f === 'all' || c.dataset.tags.split(' ').includes(f);
      c.classList.toggle('is-hidden', !show);
      c.classList.remove('is-entering');
      if (show) { c.style.animationDelay = (i * 40) + 'ms'; void c.offsetWidth; c.classList.add('is-entering'); }
    });
  });

  // ============================================================
  //  КАРТОЧКА ТОВАРА (модальное окно)
  // ============================================================
  const modal = $('#modal');
  let cur = null, curFinish = null;
  function openProduct(id) {
    const p = PRODUCTS.find((x) => x.id === id); if (!p) return;
    cur = p; curFinish = p.finish;
    $('#mSku').textContent = p.id;
    $('#mTitle').textContent = p.title;
    $('#mDesc').textContent = p.desc;
    const specs = { ...(p.use ? { 'Применение': p.use } : {}), ...p.specs, 'Мин. партия': `${p.moq} ${p.unit}`, 'Образец': 'от 1 шт.' };
    $('#mSpecs').innerHTML = Object.entries(specs).map(([k, v]) => `<dt>${escHtml(k)}</dt><dd>${escHtml(v)}</dd>`).join('');
    $('#mTiers').innerHTML = tiers(p).map((t) => `<div class="tier"><b>${t.v ? rub(t.v) : 'по запросу'}</b><span>${escHtml(t.q)} ${escHtml(p.unit)}</span></div>`).join('');
    $('#mObject').innerHTML = p.photo ? `<img class="modal__photo" src="${escHtml(p.photo)}" alt="${escHtml(p.title)}">${demoTag(p)}` : visual(p, curFinish);
    $('#mFinish').textContent = FINISHES[curFinish].name;
    const sw = $('#mSwatches');
    swatches(sw, curFinish, (k) => {
      curFinish = k; $('#mFinish').textContent = FINISHES[k].name; updateProductTg();
      if (!p.photo && p.draw) swapSvg($('#mObject'), drawSvg(p.draw, k));
    });
    // Показываем только покрытия, доступные для этой модели
    $$('.swatch', sw).forEach((b) => { b.hidden = !p.finishes.includes(b.dataset.f); });
    updateProductTg();
    // Количество: не меньше минимальной партии
    const qty = $('#mQty'); qty.min = p.moq || 1; qty.value = p.moq || 1;
    $('#mUnit').textContent = `${p.unit} · мин. ${p.moq}`;
    $('#mBuy').hidden = p.price == null;
    $('#mAsk').hidden = p.price != null;
    updateModalSum();
    modal.showModal();
    document.documentElement.classList.add('is-locked');
    track('product_open', p.id);
  }
  function updateModalSum() {
    const q = Math.max(cur.moq || 1, Math.round(+$('#mQty').value || 0));
    const price = window.MarvanShop ? window.MarvanShop.unitPrice(cur, q) : cur.price;
    $('#mSum').textContent = price == null ? '' : `${q} × ${rub(price)} = ${rub(price * q)}`;
  }
  $('#mQty').addEventListener('input', updateModalSum);
  $$('[data-mq]').forEach((b) => b.addEventListener('click', () => {
    const inp = $('#mQty'); inp.value = Math.max(cur.moq || 1, (Math.round(+inp.value) || 0) + (+b.dataset.mq)); updateModalSum();
  }));
  function updateProductTg() {
    const a = $('.js-tg-product');
    a.href = tgUrl(`Здравствуйте! Интересует ${cur.id} ${cur.title}, покрытие: ${FINISHES[curFinish].name}. Подскажите наличие и цену.`);
    a.target = '_blank'; a.rel = 'noopener';
  }
  grid.addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) openProduct(c.dataset.id); });
  $('#modalClose').addEventListener('click', () => modal.close());
  modal.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('is-locked'); });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
  $('#mBuy').addEventListener('click', () => {
    const q = Math.max(cur.moq || 1, Math.round(+$('#mQty').value || 0));
    window.MarvanShop?.add(cur.id, curFinish, q);
    track('cart_add', cur.id);
    modal.close();
    toast(`${cur.id} — ${q} ${cur.unit} в корзине`, { label: 'Открыть корзину', run: () => window.MarvanShop?.open() });
  });

  const picksText = () => (window.MarvanShop ? window.MarvanShop.summary() : '');

  $('#samplesBtn').addEventListener('click', () => {
    const c = $('#leadForm [name=comment]');
    if (!/бокс/i.test(c.value)) c.value = (`Хочу заказать бокс образцов (${rub(S.samplesBoxPrice || 420000)}). ` + c.value).trim();
    $('#contacts').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => $('#leadForm [name=name]').focus({ preventScroll: true }), 700);
  });

  // ============================================================
  //  ФОРМА ЗАЯВКИ
  // ============================================================
  const form = $('#leadForm');
  const opened = Date.now();
  const status = $('#formStatus');
  // Контакт: телефон (9+ цифр), @ник в Telegram или почта
  const contactOk = (v) => /^\+?[\d\s()-]{9,}$/.test(v) && v.replace(/\D/g, '').length >= 9 || /^@?[a-zA-Z][\w]{4,31}$/.test(v) || /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v);
  const RULES = {
    name: (v) => (v.length < 2 ? 'Имя — минимум 2 буквы' : ''),
    contact: (v) => (!v ? 'Укажите телефон или @ник в Telegram' : contactOk(v) ? '' : 'Телефон +998 90 123-45-67 или ник @username'),
  };
  function setFieldError(inp, msg) {
    const field = inp.closest('.field'); const err = field.querySelector('.err');
    field.classList.toggle('is-invalid', !!msg);
    inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) err.textContent = msg;
  }
  function validate() {
    let first = null;
    for (const name of Object.keys(RULES)) {
      const inp = form.elements[name]; const msg = RULES[name](inp.value.trim());
      setFieldError(inp, msg); if (msg && !first) first = inp;
    }
    const consentOk = form.elements.consent.checked;
    $('.err--consent').classList.toggle('is-shown', !consentOk);
    form.elements.consent.setAttribute('aria-invalid', consentOk ? 'false' : 'true');
    if (first) first.focus(); else if (!consentOk) form.elements.consent.focus();
    return !first && consentOk;
  }
  form.addEventListener('input', (e) => { if (e.target.closest('.field')) setFieldError(e.target, ''); });
  form.elements.consent.addEventListener('change', () => $('.err--consent').classList.remove('is-shown'));

  const leadText = (data) => `Здравствуйте! Заявка с сайта\nИмя: ${data.name}\nКонтакт: ${data.contact}\nОтветить через: ${data.channel}\n${data.items ? 'Позиции:\n' + data.items + '\n' : ''}${data.comment ? 'Комментарий: ' + data.comment : ''}`;
  const mailUrl = (text) => `mailto:${S.email}?subject=${encodeURIComponent('Заявка с сайта')}&body=${encodeURIComponent(text)}`;
  function fallbackHtml(data) {
    const text = leadText(data);
    const mail = S.email ? ` или <a href="${mailUrl(text)}">на почту</a>` : ` или позвоните: <a href="tel:${S.phoneHref}">${escHtml(S.phone)}</a>`;
    return `Не удалось отправить автоматически. Отправьте заявку <a href="${tgUrl(text)}" target="_blank" rel="noopener">в Telegram</a>${mail} — текст уже подставлен.`;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const data = {
      name: form.elements.name.value.trim(), contact: form.elements.contact.value.trim(),
      channel: form.elements.channel.value, items: picksText(), comment: form.elements.comment.value.trim(),
      consent: true, website: form.elements.website.value, elapsed: Date.now() - opened, vid, ...attribution(),
    };
    // Без сервера (GitHub Pages): открываем Telegram или почту клиента с готовым текстом заявки.
    // Сайт ничего не хранит — данные уходят напрямую менеджеру.
    if (!hasServer && !isPreview && data.channel === 'Звонок') {
      status.className = 'form-status is-ok';
      status.innerHTML = `Позвоните нам: <a href="tel:${S.phoneHref}">${escHtml(S.phone)}</a> — или напишите в <a href="${tgUrl(leadText(data))}" target="_blank" rel="noopener">Telegram</a>, текст заявки уже готов.`;
      track('lead_submit', 'call');
      return;
    }
    if (!hasServer && !isPreview) {
      $('#submitBtn').textContent = 'Открыть Telegram ещё раз';
      const text = leadText(data);
      const link = data.channel === 'Email' ? mailUrl(text) : tgUrl(text);
      if (data.channel === 'Email') location.href = link; else window.open(link, '_blank', 'noopener');
      status.className = 'form-status is-ok';
      status.innerHTML = data.channel === 'Email'
        ? `Открылось письмо с готовым текстом заявки — нажмите «Отправить». Не открылось? Напишите на <a href="${mailUrl(text)}">${escHtml(S.email)}</a>.`
        : `Открылся Telegram с готовым текстом заявки — нажмите «Отправить». Не открылся? <a href="${tgUrl(text)}" target="_blank" rel="noopener">Открыть ещё раз</a>.`;
      track('lead_submit', data.channel);
      return;
    }
    const btn = $('#submitBtn'); btn.disabled = true; btn.textContent = 'Отправляем…';
    status.className = 'form-status'; status.textContent = '';
    try {
      if (!hasServer) throw new Error('offline');
      const r = await fetch(api('/api/lead'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) { if (j.error && r.status !== 500) { status.className = 'form-status is-err'; status.textContent = j.error; return; } throw new Error('fail'); }
      status.className = 'form-status is-ok';
      status.textContent = `Спасибо, ${data.name}! Заявка №${j.id} у менеджера — ответим в рабочее время.`;
      track('lead_submit', data.channel);
      form.reset();
    } catch {
      if (isPreview) {
        status.className = 'form-status is-ok';
        status.textContent = `Это предпросмотр: на настоящем сайте заявка ${data.name ? 'от ' + data.name + ' ' : ''}сразу придёт менеджеру в Telegram.`;
        return;
      }
      status.className = 'form-status is-err'; status.innerHTML = fallbackHtml(data);
    } finally { btn.disabled = false; btn.textContent = 'Отправить заявку'; }
  });

  // ============================================================
  //  ПЛАВНЫЕ ПЕРЕХОДЫ: появление блоков и смена цвета страницы
  // ============================================================
  const toastEl = $('#toast'); let tt;
  function toast(msg, action) {
    toastEl.innerHTML = '';
    toastEl.append(document.createTextNode(msg));
    if (action) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'toast__btn'; b.textContent = action.label;
      b.addEventListener('click', () => { toastEl.classList.remove('is-shown'); action.run(); });
      toastEl.append(b);
    }
    toastEl.classList.add('is-shown'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-shown'), action ? 5000 : 2600);
  }

  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  function observeReveal(el) { io.observe(el); }
  $$('.reveal').forEach((el) => {
    const sib = [...el.parentElement.children].filter((x) => x.classList.contains('reveal'));
    el.style.setProperty('--d', Math.min(sib.indexOf(el), 6) * 70 + 'ms');
    io.observe(el);
  });

  // Цвет фона страницы перетекает от секции к секции
  const BG = { hero: '#F6F4F0', catalog: '#ECE7DF', stories: '#F2EEE7', finishes: '#22201E', process: '#F6F4F0', contacts: '#ECE7DF' };
  const bgObs = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const c = BG[en.target.id]; if (!c) return;
    document.body.style.setProperty('--page-bg', c);
    document.body.classList.toggle('on-dark', en.target.id === 'finishes');
    
  }), { rootMargin: '-45% 0px -45% 0px' });
  Object.keys(BG).forEach((id) => { const el = document.getElementById(id); if (el) bgObs.observe(el); });

  const header = $('#header');
  addEventListener('scroll', () => header.classList.toggle('is-scrolled', scrollY > 8), { passive: true });

  const burger = $('#burger'), mnav = $('#mnav');
  const setMenu = (open, focusBurger) => { burger.setAttribute('aria-expanded', open); mnav.hidden = !open; if (!open && focusBurger) burger.focus(); };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  mnav.addEventListener('click', (e) => { if (e.target.closest('a, button')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mnav.hidden) setMenu(false, true); });
  document.addEventListener('click', (e) => { if (!mnav.hidden && !e.target.closest('#mnav, #burger')) setMenu(false); });
  let menuScrollY = 0;
  addEventListener('scroll', () => { if (!mnav.hidden && Math.abs(scrollY - menuScrollY) > 60) setMenu(false); else if (mnav.hidden) menuScrollY = scrollY; }, { passive: true });

  // Покрытия в тёмной секции
  $('#finishGrid').innerHTML = FINISH_KEYS.map((k) => {
    const f = FINISHES[k];
    return `<div class="finish reveal is-in"><div class="finish__plate" style="background:linear-gradient(115deg,${f.dark} 0%,${f.mid} 30%,${f.light} 48%,${f.mid} 62%,${f.dark} 100%)"></div><div class="finish__name">${f.name}</div><p class="finish__text">${f.text}</p></div>`;
  }).join('');

  // ============================================================
  //  НАША ИСТОРИЯ + ИСТОРИЯ ДНЯ
  //  Каждый день — одна история; каждую неделю набор и порядок
  //  перемешиваются заново (одинаково для всех, по московскому времени).
  // ============================================================
  const about = S.about || {};
  $('#aboutTitle').textContent = about.title || '';
  $('#aboutText').innerHTML = (about.text || []).map((t) => `<p>${escHtml(t)}</p>`).join('');

  const POOL = Array.isArray(window.STORIES) ? window.STORIES : [];
  const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const msk = new Date(Date.now() + (S.utcOffset ?? 5) * 3600_000); // читаем через UTC-геттеры = местное время (Ташкент)
  const todayIdx = (msk.getUTCDay() + 6) % 7;     // понедельник = 0
  const monday = new Date(Date.UTC(msk.getUTCFullYear(), msk.getUTCMonth(), msk.getUTCDate() - todayIdx));
  function seededRandom(seed) {                   // mulberry32
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function weekStories() {
    const rnd = seededRandom(Math.floor(monday.getTime() / 86_400_000));
    const order = POOL.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return DAYS.map((_, d) => POOL[order[d % order.length]]);
  }
  if (POOL.length) {
    const week = weekStories();
    const showDay = (d, animate) => {
      const st = week[d]; const body = $('#dailyBody');
      const date = new Date(monday.getTime() + d * 86_400_000);
      const apply = () => {
        $('#dailyType').textContent = st.type;
        $('#dailyTitle').textContent = st.title;
        $('#dailyText').textContent = st.text;
        $('#dailyDate').textContent = d === todayIdx ? 'Сегодня, ' + date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' })
          : date.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
        $$('.daily__day').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.d === d));
        body.classList.remove('is-swapping');
      };
      if (!animate) return apply();
      body.classList.add('is-swapping'); setTimeout(apply, 280);
    };
    // Будущие дни закрыты — завтрашняя история откроется завтра
    $('#dailyWeek').innerHTML = DAYS.map((n, d) => `<button type="button" class="daily__day${d === todayIdx ? ' is-today' : ''}" data-d="${d}" ${d > todayIdx ? 'disabled' : ''} title="${d > todayIdx ? 'Откроется в этот день' : ''}" aria-label="${n}${d === todayIdx ? ', сегодня' : d > todayIdx ? ', откроется позже' : ''}">${n}</button>`).join('');
    $('#dailyWeek').addEventListener('click', (e) => {
      const b = e.target.closest('.daily__day'); if (!b || b.disabled) return;
      showDay(+b.dataset.d, true); track('story_open', DAYS[+b.dataset.d]);
    });
    showDay(todayIdx, false);
  } else {
    $('.daily').hidden = true;
  }

  // Для переключателя состояний в предпросмотре
  window.__lhSetProducts = (list) => { PRODUCTS = list.map(normalizeProduct); renderCatalog(); };
  // Каталог для модуля магазина (shop.js)
  const catalogReady = loadProducts();
  window.MarvanCatalog = {
    ready: catalogReady,
    hasServer: () => hasServer,
    find: (id) => PRODUCTS.find((p) => p.id === id),
    visual: (p, finish) => visual(p, finish),
    FINISHES, tgUrl, toast, track,
  };
})();
