/* Marvan — магазин: корзина, учётная запись, личный кабинет, оформление и оплата заказа.
 *
 * Три режима (выбираются сами):
 *  • server   — у сайта есть свой сервер (server.js): настоящие учётные записи, заказы, оплата;
 *  • demo     — сервера нет, но в config.js включён shop.demo: всё работает, но хранится только
 *               в этом браузере — чтобы посмотреть и проверить путь покупателя;
 *  • telegram — сервера нет и демо выключено: корзина есть, заказ уходит менеджеру в Telegram.
 */
(() => {
  'use strict';
  const S = window.SITE || {};
  const SHOP = S.shop || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch { /* */ } },
  };
  const cat = () => window.MarvanCatalog;
  const money = (n) => Number(n).toLocaleString('ru-RU') + ' ' + (S.currency || 'сум');
  const fmtDate = (t) => new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const STATUS = {
    new: ['Принят', 'is-new'], awaiting_payment: ['Ожидает оплаты', 'is-wait'], paid: ['Оплачен', 'is-paid'],
    shipped: ['Отправлен', 'is-paid'], done: ['Выполнен', 'is-paid'], cancelled: ['Отменён', 'is-off'],
  };
  const PAYMENTS = {
    payme: ['Payme', 'Оплата картой Uzcard, Humo, Visa через Payme'],
    click: ['Click', 'Оплата картой через Click'],
    cash: ['При получении', 'Наличными или картой курьеру / в мастерской'],
    test: ['Тестовая оплата', 'Демо: оплата картой без списания денег'],
  };
  const DELIVERY = {
    tashkent: 'Курьером по Ташкенту',
    uzbekistan: 'По Узбекистану (BTS, Fargo, почта)',
    pickup: 'Самовывоз из мастерской',
  };

  // ============================================================
  //  Цена с учётом ступеней опта: tiers = [{ from: 50, price: 9000 }, ...]
  // ============================================================
  function unitPrice(p, qty) {
    if (p.price == null) return null;
    let price = p.price;
    for (const t of (Array.isArray(p.tiers) ? p.tiers : []).slice().sort((a, b) => a.from - b.from)) {
      if (qty >= t.from && t.price != null) price = t.price;
    }
    return price;
  }

  // ============================================================
  //  КОРЗИНА (в браузере): [{ id, finish, qty }]
  // ============================================================
  const CART_KEY = 'mv_cart';
  let cart = store.get(CART_KEY, []);
  const saveCart = () => { store.set(CART_KEY, cart); renderBadge(); };
  function cartLines() {
    const c = cat(); if (!c) return [];
    return cart.map((it) => {
      const p = c.find(it.id); if (!p) return null;
      const price = unitPrice(p, it.qty);
      return { ...it, p, price, sum: price == null ? null : price * it.qty };
    }).filter(Boolean);
  }
  const cartTotal = () => cartLines().reduce((s, l) => s + (l.sum || 0), 0);
  function addToCart(id, finish, qty) {
    const p = cat()?.find(id); if (!p) return;
    const q = Math.max(p.moq || 1, Math.round(qty || p.moq || 1));
    const ex = cart.find((x) => x.id === id && x.finish === finish);
    if (ex) ex.qty += q; else cart.push({ id, finish, qty: q });
    saveCart(); bump();
  }
  function renderBadge() {
    const n = cart.length;
    $$('.js-cart-count').forEach((b) => { b.textContent = n; b.hidden = !n; });
    $$('.js-cart-btn').forEach((b) => b.setAttribute('aria-label', n ? `Корзина, позиций: ${n}` : 'Корзина пуста'));
  }
  function bump() { $$('.js-cart-btn').forEach((b) => { b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump'); }); }

  // ============================================================
  //  БЭКЕНДЫ: сервер / демо в браузере
  // ============================================================
  async function http(path, opts = {}) {
    const r = await fetch((S.apiBase || '') + path, {
      credentials: 'same-origin', cache: 'no-store',
      headers: opts.body ? { 'Content-Type': 'application/json' } : {}, ...opts,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) throw new Error(j.error || 'Не получилось. Попробуйте ещё раз.');
    return j;
  }
  const ServerApi = {
    mode: 'server',
    payments: ['cash'],
    async init() { const j = await http('api/shop/config'); this.payments = j.payments; return this; },
    async me() { try { return (await http('api/me')).user; } catch { return null; } },
    async register(d) { return (await http('api/auth/register', { method: 'POST', body: JSON.stringify(d) })).user; },
    async login(d) { return (await http('api/auth/login', { method: 'POST', body: JSON.stringify(d) })).user; },
    async logout() { await http('api/auth/logout', { method: 'POST', body: '{}' }); },
    async updateProfile(d) { return (await http('api/me', { method: 'PUT', body: JSON.stringify(d) })).user; },
    async uploadAvatar(data) { return (await http('api/me/avatar', { method: 'POST', body: JSON.stringify({ data }) })).user; },
    async orders() { return (await http('api/orders')).orders; },
    async createOrder(d) { return http('api/orders', { method: 'POST', body: JSON.stringify(d) }); },
    async payTest(id) { return (await http(`api/orders/${encodeURIComponent(id)}/pay-test`, { method: 'POST', body: '{}' })).order; },
  };

  // Демо: «сервер» внутри браузера. Пароль хранится как солёный SHA-256 — но это всё равно только демонстрация.
  const DEMO = { users: 'mv_demo_users', session: 'mv_demo_session', orders: 'mv_demo_orders' };
  const sha = async (s) => {
    if (crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'x' + h;
  };
  const rnd = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
  const publicUser = (u) => u && ({ id: u.id, name: u.name, phone: u.phone, email: u.email || '', city: u.city || '', address: u.address || '', avatar: u.avatar || '', createdAt: u.createdAt });
  const LocalApi = {
    mode: 'demo',
    payments: ['test', 'cash'],
    async init() { return this; },
    users() { return store.get(DEMO.users, []); },
    current() { const id = store.get(DEMO.session, null); return this.users().find((u) => u.id === id) || null; },
    saveUser(u) { const all = this.users().filter((x) => x.id !== u.id); all.push(u); if (!store.set(DEMO.users, all)) throw new Error('Браузер не даёт сохранить данные (приватный режим?)'); },
    async me() { return publicUser(this.current()); },
    async register({ name, phone, password }) {
      const v = validateAccount({ name, phone, password }); if (v) throw new Error(v);
      const ph = normPhone(phone);
      if (this.users().some((u) => u.phone === ph)) throw new Error('Этот номер уже зарегистрирован — войдите');
      const salt = rnd();
      const u = { id: rnd(), name: name.trim(), phone: ph, salt, hash: await sha(salt + password), createdAt: Date.now() };
      this.saveUser(u); store.set(DEMO.session, u.id);
      return publicUser(u);
    },
    async login({ phone, password }) {
      const u = this.users().find((x) => x.phone === normPhone(phone));
      if (!u || u.hash !== await sha(u.salt + password)) throw new Error('Неверный телефон или пароль');
      store.set(DEMO.session, u.id); return publicUser(u);
    },
    async logout() { store.del(DEMO.session); },
    async updateProfile(d) {
      const u = this.current(); if (!u) throw new Error('Войдите заново');
      Object.assign(u, cleanProfile(d)); this.saveUser(u); return publicUser(u);
    },
    async uploadAvatar(data) {
      const u = this.current(); if (!u) throw new Error('Войдите заново');
      u.avatar = data; this.saveUser(u); return publicUser(u);
    },
    async orders() {
      const u = this.current(); if (!u) return [];
      return store.get(DEMO.orders, []).filter((o) => o.userId === u.id).sort((a, b) => b.createdAt - a.createdAt);
    },
    async createOrder(d) {
      const u = this.current(); if (!u) throw new Error('Войдите, чтобы оформить заказ');
      const order = buildOrder(d, (id) => cat().find(id));
      order.userId = u.id; order.id = 'D' + String(Date.now()).slice(-6);
      order.status = d.payment === 'cash' ? 'new' : 'awaiting_payment';
      const all = store.get(DEMO.orders, []); all.push(order); store.set(DEMO.orders, all);
      return { order };
    },
    async payTest(id) {
      const all = store.get(DEMO.orders, []);
      const o = all.find((x) => x.id === id); if (!o) throw new Error('Заказ не найден');
      o.status = 'paid'; o.paidAt = Date.now(); store.set(DEMO.orders, all); return o;
    },
  };

  // Общие правила (те же проверяет сервер — lib/core.js)
  function normPhone(v) {
    let d = String(v || '').replace(/\D/g, '');
    if (d.length === 9) d = '998' + d;
    return d ? '+' + d : '';
  }
  function validateAccount({ name, phone, password }) {
    if (name !== undefined && String(name).trim().length < 2) return 'Имя — минимум 2 буквы';
    const ph = normPhone(phone);
    if (!/^\+\d{11,15}$/.test(ph)) return 'Телефон в формате +998 90 123-45-67';
    if (password !== undefined && String(password).length < 6) return 'Пароль — минимум 6 символов';
    return '';
  }
  const cleanProfile = (d) => ({
    name: String(d.name || '').trim().slice(0, 80), email: String(d.email || '').trim().slice(0, 120),
    city: String(d.city || '').trim().slice(0, 80), address: String(d.address || '').trim().slice(0, 300),
  });
  function buildOrder(d, find) {
    const items = [];
    for (const it of d.items || []) {
      const p = find(it.id); if (!p) throw new Error(`Товара ${it.id} больше нет в каталоге`);
      const qty = Math.round(+it.qty);
      if (!(qty >= (p.moq || 1))) throw new Error(`${p.id}: минимальная партия ${p.moq} ${p.unit}`);
      const price = unitPrice(p, qty);
      if (price == null) throw new Error(`${p.id}: цена по запросу — уточните у менеджера`);
      items.push({ id: p.id, title: p.title, finish: it.finish, qty, unit: p.unit, price, sum: price * qty });
    }
    if (!items.length) throw new Error('Корзина пуста');
    return {
      items, total: items.reduce((s, x) => s + x.sum, 0), currency: S.currency || 'сум',
      payment: d.payment, delivery: d.delivery, contact: d.contact, comment: String(d.comment || '').slice(0, 1000),
      createdAt: Date.now(),
    };
  }

  let api = null;          // выбранный бэкенд или null (режим telegram)
  let user = null;
  const ready = (async () => {
    await cat()?.ready;
    if (cat()?.hasServer()) { try { api = await ServerApi.init(); } catch { api = null; } }
    if (!api && SHOP.demo !== false) api = LocalApi;
    document.documentElement.dataset.shop = api ? api.mode : 'telegram';
    if (api) user = await api.me();
    renderAccountBtn(); renderBadge();
  })();

  // ============================================================
  //  ИНТЕРФЕЙС
  // ============================================================
  const initials = (n) => String(n || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const avatarHtml = (u, cls = '') => (u?.avatar
    ? `<img class="ava ${cls}" src="${esc(u.avatar)}" alt="">`
    : `<span class="ava ava--empty ${cls}" aria-hidden="true">${u ? esc(initials(u.name)) : '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5 19.5c1.4-3.4 4-5 7-5s5.6 1.6 7 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'}</span>`);
  function renderAccountBtn() {
    $$('.js-account-btn').forEach((b) => {
      b.hidden = !api;
      b.innerHTML = avatarHtml(user, 'ava--sm');
      b.setAttribute('aria-label', user ? `Личный кабинет: ${user.name}` : 'Войти или зарегистрироваться');
    });
  }
  const demoNote = () => (api?.mode === 'demo'
    ? '<p class="demo-note">Демо-режим: учётная запись и заказы сохраняются только в этом браузере, деньги не списываются.</p>' : '');

  function openDlg(id) {
    const d = document.getElementById(id);
    if (!d.open) d.showModal();
    document.documentElement.classList.add('is-locked');
    return d;
  }
  function closeDlg(id) { const d = document.getElementById(id); if (d.open) d.close(); }
  document.addEventListener('close', (e) => {
    if (e.target.matches?.('dialog') && !$$('dialog[open]').length) document.documentElement.classList.remove('is-locked');
  }, true);
  document.addEventListener('click', (e) => {
    const d = e.target.closest('dialog.sheet');
    if (d && e.target === d) d.close();
    const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close();
  });

  // ---------- Корзина ----------
  function renderCart() {
    const lines = cartLines();
    const body = $('#cartBody');
    if (!lines.length) {
      body.innerHTML = `<div class="empty-cart"><p class="empty-cart__t">Корзина пуста</p><p class="muted">Откройте товар в каталоге и нажмите «В корзину».</p>
        <a class="btn btn--dark js-needs-products" href="#catalog" data-close>Перейти в каталог</a></div>`;
      $('#cartFoot').hidden = true; return;
    }
    const c = cat();
    body.innerHTML = `<ul class="cart-list">${lines.map((l, i) => `
      <li class="cart-line">
        <div class="cart-line__img">${c.visual(l.p, l.finish)}</div>
        <div class="cart-line__info">
          <span class="cart-line__sku">${esc(l.p.id)} · ${esc(c.FINISHES[l.finish]?.short || '')}</span>
          <span class="cart-line__title">${esc(l.p.title)}</span>
          <span class="cart-line__price">${l.price == null ? 'Цена по запросу' : `${money(l.price)} / ${esc(l.p.unit)}`}</span>
          <div class="qty" role="group" aria-label="Количество ${esc(l.p.title)}">
            <button type="button" data-q="-1" data-i="${i}" aria-label="Меньше" ${l.qty <= (l.p.moq || 1) ? 'disabled' : ''}>−</button>
            <input type="number" inputmode="numeric" min="${l.p.moq || 1}" value="${l.qty}" data-i="${i}" aria-label="Количество">
            <button type="button" data-q="1" data-i="${i}" aria-label="Больше">+</button>
          </div>
          <span class="cart-line__moq">мин. партия ${l.p.moq} ${esc(l.p.unit)}</span>
        </div>
        <div class="cart-line__end">
          <span class="cart-line__sum">${l.sum == null ? '—' : money(l.sum)}</span>
          <button type="button" class="link" data-del="${i}">Убрать</button>
        </div>
      </li>`).join('')}</ul>`;
    const unpriced = lines.filter((l) => l.price == null).length;
    $('#cartTotal').textContent = money(cartTotal());
    $('#cartNote').textContent = (unpriced ? `${unpriced} поз. с ценой по запросу — менеджер уточнит. ` : '') + 'Доставку рассчитает менеджер после заказа.';
    $('#cartFoot').hidden = false;
  }
  $('#cartBody').addEventListener('click', (e) => {
    const q = e.target.closest('[data-q]'), del = e.target.closest('[data-del]');
    if (q) { const it = cart[+q.dataset.i]; const p = cat().find(it.id); it.qty = Math.max(p.moq || 1, it.qty + (+q.dataset.q) * (p.step || 1)); saveCart(); renderCart(); }
    if (del) { cart.splice(+del.dataset.del, 1); saveCart(); renderCart(); }
  });
  $('#cartBody').addEventListener('change', (e) => {
    const inp = e.target.closest('input[data-i]'); if (!inp) return;
    const it = cart[+inp.dataset.i]; const p = cat().find(it.id);
    it.qty = Math.max(p.moq || 1, Math.round(+inp.value || 0)); saveCart(); renderCart();
  });
  function openCart() { renderCart(); openDlg('cartDlg'); cat()?.track('cart_open', String(cart.length)); }
  document.addEventListener('click', (e) => { if (e.target.closest('.js-cart-btn')) openCart(); });
  $('#toCheckout').addEventListener('click', () => { closeDlg('cartDlg'); startCheckout(); });

  // ---------- Вход / регистрация ----------
  let afterAuth = null;
  function openAuth(tab = 'login', note = '') {
    $('#authNote').textContent = note; $('#authNote').hidden = !note;
    $('#authDemo').innerHTML = demoNote();
    setTab(tab); $('#authErr').textContent = '';
    openDlg('authDlg');
    setTimeout(() => $(`#authDlg form[data-tab="${tab}"] input`)?.focus(), 50);
  }
  function setTab(tab) {
    $$('#authDlg [role=tab]').forEach((t) => { const on = t.dataset.tab === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    $$('#authDlg form[data-tab]').forEach((f) => { f.hidden = f.dataset.tab !== tab; });
    $('#authErr').textContent = '';
  }
  $('#authDlg').addEventListener('click', (e) => { const t = e.target.closest('[role=tab]'); if (t) setTab(t.dataset.tab); });
  $$('#authDlg form[data-tab]').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tab = f.dataset.tab, el = f.elements;
    const d = { phone: el.phone.value, password: el.password.value, ...(tab === 'register' ? { name: el.name.value } : {}) };
    const err = validateAccount(tab === 'register' ? d : { phone: d.phone, password: d.password });
    if (err) { $('#authErr').textContent = err; return; }
    if (tab === 'register' && !el.consent.checked) { $('#authErr').textContent = 'Нужно согласие на обработку персональных данных'; return; }
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    try {
      user = tab === 'register' ? await api.register({ ...d, consent: true }) : await api.login(d);
      renderAccountBtn(); closeDlg('authDlg'); f.reset();
      cat()?.toast(tab === 'register' ? `Добро пожаловать, ${user.name}!` : `С возвращением, ${user.name}!`);
      cat()?.track(tab === 'register' ? 'sign_up' : 'login', api.mode);
      const next = afterAuth; afterAuth = null; if (next) next();
    } catch (er) { $('#authErr').textContent = er.message; } finally { btn.disabled = false; }
  }));
  $$('[data-toggle-pass]').forEach((b) => b.addEventListener('click', () => {
    const inp = b.parentElement.querySelector('input'); const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password'; b.textContent = show ? 'Скрыть' : 'Показать';
  }));

  // ---------- Личный кабинет ----------
  async function openAccount() {
    if (!user) { openAuth('login'); afterAuth = openAccount; return; }
    $('#accDemo').innerHTML = demoNote();
    $('#accAvatar').innerHTML = avatarHtml(user, 'ava--lg');
    $('#accName').textContent = user.name;
    $('#accPhone').textContent = user.phone;
    const f = $('#profileForm');
    for (const k of ['name', 'email', 'city', 'address']) f.elements[k].value = user[k] || '';
    $('#profileMsg').textContent = '';
    openDlg('accountDlg');
    renderOrders();
  }
  async function renderOrders() {
    const box = $('#ordersList'); box.innerHTML = '<p class="muted">Загружаем заказы…</p>';
    try {
      const list = await api.orders();
      box.innerHTML = list.length ? list.map((o) => {
        const [label, cls] = STATUS[o.status] || [o.status, ''];
        return `<article class="order">
          <div class="order__head"><b>Заказ №${esc(o.id)}</b><span class="pill ${cls}">${label}</span></div>
          <div class="order__meta">${fmtDate(o.createdAt)} · ${o.items.length} поз. · ${esc(PAYMENTS[o.payment]?.[0] || o.payment)}</div>
          <ul class="order__items">${o.items.map((x) => `<li>${esc(x.id)} ${esc(x.title)} — ${x.qty} ${esc(x.unit)} × ${money(x.price)}</li>`).join('')}</ul>
          <div class="order__foot"><span>Итого: <b>${money(o.total)}</b></span>
            ${o.status === 'awaiting_payment' && o.payment === 'test' ? `<button class="btn btn--dark btn--sm" data-pay="${esc(o.id)}" data-total="${o.total}">Оплатить</button>` : ''}
            ${o.status === 'awaiting_payment' && o.payUrl ? `<a class="btn btn--dark btn--sm" href="${esc(o.payUrl)}" target="_blank" rel="noopener">Оплатить</a>` : ''}
          </div>
        </article>`;
      }).join('') : '<p class="muted">Заказов пока нет. Добавьте товары в корзину и оформите первый заказ.</p>';
    } catch (er) { box.innerHTML = `<p class="err is-shown">${esc(er.message)}</p>`; }
  }
  $('#ordersList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pay]'); if (!b) return;
    closeDlg('accountDlg'); openPay({ id: b.dataset.pay, total: +b.dataset.total });
  });
  document.addEventListener('click', (e) => { if (e.target.closest('.js-account-btn')) openAccount(); });
  $('#profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target; const d = Object.fromEntries(['name', 'email', 'city', 'address'].map((k) => [k, f.elements[k].value]));
    if (d.name.trim().length < 2) { $('#profileMsg').textContent = 'Имя — минимум 2 буквы'; return; }
    try { user = await api.updateProfile(d); renderAccountBtn(); $('#accName').textContent = user.name; $('#profileMsg').textContent = 'Сохранено'; }
    catch (er) { $('#profileMsg').textContent = er.message; }
  });
  $('#logoutBtn').addEventListener('click', async () => {
    await api.logout(); user = null; renderAccountBtn(); closeDlg('accountDlg'); cat()?.toast('Вы вышли из учётной записи');
  });
  // Фото профиля: обрезаем по центру в квадрат и уменьшаем в браузере
  function squareAvatar(file, size) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(img.width, img.height);
        const c = document.createElement('canvas'); c.width = c.height = size;
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        URL.revokeObjectURL(img.src); resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Не удалось прочитать фото'));
      img.src = URL.createObjectURL(file);
    });
  }
  $('#avatarInput').addEventListener('change', async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    try {
      const data = await squareAvatar(file, api.mode === 'demo' ? 240 : 400);
      user = await api.uploadAvatar(data);
      $('#accAvatar').innerHTML = avatarHtml(user, 'ava--lg'); renderAccountBtn();
      cat()?.toast('Фото профиля обновлено');
    } catch (er) { $('#profileMsg').textContent = er.message; }
  });

  // ---------- Оформление заказа ----------
  async function startCheckout() {
    await ready;
    const lines = cartLines();
    if (!lines.length) { openCart(); return; }
    if (!api) return telegramOrder(lines);
    if (!user) { afterAuth = startCheckout; openAuth('register', 'Чтобы оформить заказ, войдите или создайте учётную запись — это займёт минуту.'); return; }
    const f = $('#checkoutForm');
    f.elements.name.value = user.name || ''; f.elements.phone.value = user.phone || '';
    f.elements.city.value = user.city || 'Ташкент'; f.elements.address.value = user.address || '';
    $('#coDemo').innerHTML = demoNote();
    $('#coItems').innerHTML = lines.map((l) => `<li><span>${esc(l.p.id)} ${esc(l.p.title)} · ${esc(cat().FINISHES[l.finish]?.short || '')} × ${l.qty}</span><b>${l.sum == null ? 'по запросу' : money(l.sum)}</b></li>`).join('');
    $('#coTotal').textContent = money(cartTotal());
    $('#coPayments').innerHTML = api.payments.map((k, i) => `
      <label class="pay-opt"><input type="radio" name="payment" value="${k}" ${i === 0 ? 'checked' : ''}>
        <span><b>${PAYMENTS[k][0]}</b><small>${PAYMENTS[k][1]}</small></span></label>`).join('');
    $('#coErr').textContent = '';
    if (!S.address) $('#coDelivery option[value=pickup]')?.remove();
    updateCheckoutBtn();
    openDlg('checkoutDlg');
    cat()?.track('checkout_start', String(lines.length));
  }
  function updateCheckoutBtn() {
    const pay = $('#checkoutForm').elements.payment?.value;
    $('#coSubmit').textContent = pay === 'cash' ? 'Оформить заказ' : `Перейти к оплате · ${money(cartTotal())}`;
  }
  $('#checkoutForm').addEventListener('change', (e) => { if (e.target.name === 'payment') updateCheckoutBtn(); });
  $('#checkoutForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, el = f.elements;
    const contact = { name: el.name.value.trim(), phone: normPhone(el.phone.value) };
    const delivery = { method: el.delivery.value, city: el.city.value.trim(), address: el.address.value.trim() };
    if (contact.name.length < 2) { $('#coErr').textContent = 'Укажите имя получателя'; return; }
    if (!/^\+\d{11,15}$/.test(contact.phone)) { $('#coErr').textContent = 'Телефон в формате +998 90 123-45-67'; return; }
    if (delivery.method !== 'pickup' && delivery.address.length < 5) { $('#coErr').textContent = 'Укажите адрес доставки'; return; }
    const btn = $('#coSubmit'); btn.disabled = true; $('#coErr').textContent = '';
    try {
      const res = await api.createOrder({ items: cart.map(({ id, finish, qty }) => ({ id, finish, qty })), contact, delivery, payment: el.payment.value, comment: el.comment.value });
      const o = res.order;
      cart = []; saveCart(); closeDlg('checkoutDlg');
      // Запоминаем адрес в профиле — в следующий раз не придётся вводить
      if (!user.address || !user.city) { try { user = await api.updateProfile({ ...user, city: delivery.city, address: delivery.address }); } catch { /* не критично */ } }
      cat()?.track('order_create', o.payment);
      if (o.payment === 'test') openPay(o);
      else if (res.payUrl) showDone(o, `<a class="btn btn--dark" href="${esc(res.payUrl)}" target="_blank" rel="noopener">Оплатить ${money(o.total)} в ${PAYMENTS[o.payment][0]}</a>`);
      else showDone(o);
    } catch (er) { $('#coErr').textContent = er.message; } finally { btn.disabled = false; }
  });

  // Тестовая оплата: так выглядит страница оплаты картой, деньги не списываются
  let payOrder = null;
  function openPay(o) {
    payOrder = o;
    $('#payTotal').textContent = money(o.total);
    $('#payOrderId').textContent = o.id;
    $('#payErr').textContent = '';
    openDlg('payDlg');
  }
  $('#payForm').addEventListener('input', (e) => {
    if (e.target.name === 'card') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
    if (e.target.name === 'exp') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2');
  });
  $('#payForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const el = e.target.elements;
    if (el.card.value.replace(/\D/g, '').length !== 16) { $('#payErr').textContent = 'Номер карты — 16 цифр (в демо подойдёт любой)'; return; }
    if (!/^\d{2}\/\d{2}$/.test(el.exp.value)) { $('#payErr').textContent = 'Срок действия в формате ММ/ГГ'; return; }
    const btn = e.target.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Проводим оплату…';
    try {
      await new Promise((r) => setTimeout(r, 900));
      const o = await api.payTest(payOrder.id);
      closeDlg('payDlg'); e.target.reset(); showDone(o);
      cat()?.track('order_paid', 'test');
    } catch (er) { $('#payErr').textContent = er.message; } finally { btn.disabled = false; btn.textContent = 'Оплатить'; }
  });

  function showDone(o, extra = '') {
    const [label, cls] = STATUS[o.status] || [o.status, ''];
    $('#doneBody').innerHTML = `
      <div class="done__icon" aria-hidden="true">✓</div>
      <h3>${o.status === 'paid' ? 'Заказ оплачен' : 'Заказ оформлен'}</h3>
      <p>Номер заказа <b>№${esc(o.id)}</b> · <span class="pill ${cls}">${label}</span></p>
      <p class="done__sum">Сумма: <b>${money(o.total)}</b></p>
      <p class="muted">Менеджер свяжется с вами, подтвердит наличие и стоимость доставки. Статус заказа — в личном кабинете.</p>
      ${extra}
      <div class="done__actions"><button class="btn btn--ghost" type="button" data-open-account>Мои заказы</button><button class="btn btn--dark" type="button" data-close>Продолжить</button></div>`;
    openDlg('doneDlg');
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-open-account]')) { closeDlg('doneDlg'); openAccount(); } });

  // Режим без учётных записей: заказ из корзины уходит менеджеру в Telegram
  function telegramOrder(lines) {
    const c = cat();
    const text = ['Здравствуйте! Хочу оформить заказ с сайта:', ...lines.map((l) => `• ${l.p.id} ${l.p.title}, ${c.FINISHES[l.finish]?.name || l.finish} — ${l.qty} ${l.p.unit}${l.sum == null ? ' (цена по запросу)' : ` = ${money(l.sum)}`}`), `Итого: ${money(cartTotal())}`].join('\n');
    window.open(c.tgUrl(text), '_blank', 'noopener');
    c.toast('Открылся Telegram с готовым заказом — нажмите «Отправить»');
  }

  // Доступ для app.js
  window.MarvanShop = {
    add(id, finish, qty) { addToCart(id, finish, qty); },
    open: openCart,
    unitPrice,
    summary() { return cartLines().map((l) => `${l.p.id} ${l.p.title} — ${cat().FINISHES[l.finish]?.name || l.finish}, ${l.qty} ${l.p.unit}`).join('\n'); },
    clear() { cart = []; saveCart(); },
    prune(ids) { const n = cart.length; cart = cart.filter((x) => ids.has(x.id)); if (cart.length !== n) saveCart(); },
  };
  renderBadge();
})();
