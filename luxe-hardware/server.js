// Marvan — сервер сайта-визитки для своего VPS.
// Без внешних зависимостей: нужен только Node.js 20.12+ (рекомендуется 22).
// Для бесплатного хостинга Netlify используется netlify/functions/site.mjs — логика общая (lib/core.js).
//
// Что делает:
//   • раздаёт сайт из ./public;
//   • /api/lead     — принимает заявку, сохраняет её и пересылает продавцу в Telegram;
//   • /api/track    — принимает анонимные события визитов (источник, устройство, клики);
//   • /api/products — товары для сайта;
//   • /admin        — закрытая паролем панель статистики и управления товарами;
//   • /api/telegram/<секрет> — webhook бота: команды /stats и /leads прямо в Telegram.

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const core = require('./lib/core');

try { process.loadEnvFile(path.join(__dirname, '.env')); } catch { /* .env не обязателен */ }

const CFG = {
  port: Number(process.env.PORT) || 3000,
  adminUser: process.env.ADMIN_USER || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  tgToken: process.env.TELEGRAM_BOT_TOKEN || '',
  tgChatId: process.env.TELEGRAM_CHAT_ID || '',
  tgWebhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET || '',
  ipSalt: process.env.IP_SALT || crypto.randomBytes(16).toString('hex'),
  dataDir: process.env.DATA_DIR || path.join(__dirname, 'data'),
  trustProxy: process.env.TRUST_PROXY === '1',
  // Оплата: тестовая (без денег) и настоящие Payme/Click — когда будут договоры и ID мерчанта
  testPayments: process.env.TEST_PAYMENTS === '1',
  paymeMerchantId: process.env.PAYME_MERCHANT_ID || '',
  clickServiceId: process.env.CLICK_SERVICE_ID || '',
  clickMerchantId: process.env.CLICK_MERCHANT_ID || '',
  siteUrl: process.env.SITE_URL || '',
};

const PUBLIC_DIR = path.join(__dirname, 'public');
const ADMIN_DIR = path.join(__dirname, 'admin');
fs.mkdirSync(CFG.dataDir, { recursive: true });
const EVENTS_FILE = path.join(CFG.dataDir, 'events.jsonl');
const LEADS_FILE = path.join(CFG.dataDir, 'leads.jsonl');
const PRODUCTS_FILE = path.join(CFG.dataDir, 'products.json');
const UPLOADS_DIR = path.join(CFG.dataDir, 'uploads');
const DEMO_FILE = path.join(__dirname, 'demo-products.json');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// ---------- Хранилище: JSON Lines + память ----------
function loadJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((line) => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
}
const events = loadJsonl(EVENTS_FILE);
const leads = loadJsonl(LEADS_FILE);
function append(file, list, item) {
  list.push(item);
  fs.appendFile(file, JSON.stringify(item) + '\n', (err) => err && console.error('write error', err));
}

let products = [];
try { products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8')); } catch { products = []; }
function saveProducts() {
  const tmp = PRODUCTS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(products, null, 2));
  fs.renameSync(tmp, PRODUCTS_FILE); // атомарная запись — файл не побьётся при сбое
}
function removeUnusedPhoto(photo) {
  if (!photo || products.some((p) => p.photo === photo)) return;
  fs.unlink(path.join(UPLOADS_DIR, path.basename(photo)), () => {});
}


// ---------- Магазин: учётные записи, сессии, заказы ----------
const USERS_FILE = path.join(CFG.dataDir, 'users.json');
const SESSIONS_FILE = path.join(CFG.dataDir, 'sessions.json');
const ORDERS_FILE = path.join(CFG.dataDir, 'orders.json');
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJson = (f, v) => { const tmp = f + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(v, null, 1)); fs.renameSync(tmp, f); };
let users = readJson(USERS_FILE, []);
let sessions = readJson(SESSIONS_FILE, {});   // sha256(токен) → { userId, exp }
let orders = readJson(ORDERS_FILE, []);
const SESSION_DAYS = 30;
const scryptAsync = (pwd, salt) => new Promise((res, rej) => crypto.scrypt(pwd, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k))));
async function hashPassword(pwd) { const salt = crypto.randomBytes(16); return salt.toString('hex') + ':' + (await scryptAsync(pwd, salt)).toString('hex'); }
async function checkPassword(pwd, stored) {
  const [salt, hash] = String(stored || '').split(':'); if (!salt || !hash) return false;
  const k = await scryptAsync(pwd, Buffer.from(salt, 'hex'));
  return crypto.timingSafeEqual(k, Buffer.from(hash, 'hex'));
}
const tokenKey = (t) => crypto.createHash('sha256').update(t).digest('hex');
function parseCookies(req) {
  return Object.fromEntries(String(req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((x) => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
}
const isHttps = (req) => req.socket.encrypted || (CFG.trustProxy && req.headers['x-forwarded-proto'] === 'https');
function setSessionCookie(req, res, token, maxAge) {
  res.setHeader('Set-Cookie', `mv_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`);
}
function currentUser(req) {
  const t = parseCookies(req).mv_session; if (!t) return null;
  const s = sessions[tokenKey(t)]; if (!s || s.exp < Date.now()) return null;
  return users.find((u) => u.id === s.userId) || null;
}
function startSession(req, res, user) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions[tokenKey(token)] = { userId: user.id, exp: Date.now() + SESSION_DAYS * 86_400_000 };
  for (const [k, v] of Object.entries(sessions)) if (v.exp < Date.now()) delete sessions[k];
  writeJson(SESSIONS_FILE, sessions);
  setSessionCookie(req, res, token, SESSION_DAYS * 86400);
}
// Запросы, меняющие данные, принимаем только со своего сайта (защита от подделки запросов)
function sameOrigin(req) {
  const o = req.headers.origin; if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}
const allowedPayments = () => [
  ...(CFG.paymeMerchantId ? ['payme'] : []),
  ...(CFG.clickServiceId && CFG.clickMerchantId ? ['click'] : []),
  ...(CFG.testPayments ? ['test'] : []),
  'cash',
];

async function handleShop(req, res, p) {
  if (req.method !== 'GET' && !sameOrigin(req)) return sendJson(res, 403, { ok: false, error: 'Запрос с чужого сайта' });
  const ip = ipHash(clientIp(req));
  if (p === '/api/shop/config') return sendJson(res, 200, { ok: true, payments: allowedPayments() });

  if (p === '/api/auth/register' && req.method === 'POST') {
    if (rateLimited('reg:' + ip, 5, 3_600_000)) return sendJson(res, 429, { ok: false, error: 'Слишком много попыток. Попробуйте позже.' });
    const b = await readBody(req, 4096);
    const err = core.validateAccount(b, { needName: true });
    if (err) return sendJson(res, 422, { ok: false, error: err });
    if (b.consent !== true) return sendJson(res, 422, { ok: false, error: 'Нужно согласие на обработку персональных данных' });
    const phone = core.normPhone(b.phone);
    if (users.some((u) => u.phone === phone)) return sendJson(res, 409, { ok: false, error: 'Этот номер уже зарегистрирован — войдите' });
    const user = { id: crypto.randomUUID(), name: core.str(b.name, 80), phone, pass: await hashPassword(String(b.password)), createdAt: Date.now() };
    users.push(user); writeJson(USERS_FILE, users);
    startSession(req, res, user);
    return sendJson(res, 200, { ok: true, user: core.publicUser(user) });
  }
  if (p === '/api/auth/login' && req.method === 'POST') {
    const b = await readBody(req, 4096);
    const phone = core.normPhone(b.phone);
    if (rateLimited('login:' + ip, 20, 900_000) || rateLimited('login:' + phone, 8, 900_000)) return sendJson(res, 429, { ok: false, error: 'Слишком много попыток входа. Подождите 15 минут.' });
    const user = users.find((u) => u.phone === phone);
    const ok = await checkPassword(String(b.password || ''), user ? user.pass : 'aa:' + '0'.repeat(128));
    if (!user || !ok) return sendJson(res, 401, { ok: false, error: 'Неверный телефон или пароль' });
    startSession(req, res, user);
    return sendJson(res, 200, { ok: true, user: core.publicUser(user) });
  }
  if (p === '/api/auth/logout' && req.method === 'POST') {
    const t = parseCookies(req).mv_session;
    if (t) { delete sessions[tokenKey(t)]; writeJson(SESSIONS_FILE, sessions); }
    setSessionCookie(req, res, '', 0);
    return sendJson(res, 200, { ok: true });
  }

  const user = currentUser(req);
  if (p === '/api/me' && req.method === 'GET' && !user) return sendJson(res, 200, { ok: true, user: null });
  if (!user) return sendJson(res, 401, { ok: false, error: 'Войдите в учётную запись' });
  if (p === '/api/me' && req.method === 'GET') return sendJson(res, 200, { ok: true, user: core.publicUser(user) });
  if (p === '/api/me' && req.method === 'PUT') {
    const d = core.cleanProfile(await readBody(req, 4096));
    if (d.name.length < 2) return sendJson(res, 422, { ok: false, error: 'Имя — минимум 2 буквы' });
    Object.assign(user, d); writeJson(USERS_FILE, users);
    return sendJson(res, 200, { ok: true, user: core.publicUser(user) });
  }
  if (p === '/api/me/avatar' && req.method === 'POST') {
    const img = core.parseImage((await readBody(req, 3_000_000)).data);
    if (img.error) return sendJson(res, img.status, { ok: false, error: img.error });
    const name = crypto.randomBytes(12).toString('hex') + '.' + img.ext;
    fs.writeFileSync(path.join(UPLOADS_DIR, name), img.buf);
    const old = user.avatar; user.avatar = '/uploads/' + name; writeJson(USERS_FILE, users);
    if (old && old.startsWith('/uploads/')) fs.unlink(path.join(UPLOADS_DIR, path.basename(old)), () => {});
    return sendJson(res, 200, { ok: true, user: core.publicUser(user) });
  }
  if (p === '/api/orders' && req.method === 'GET') {
    const list = orders.filter((o) => o.userId === user.id).sort((a, b) => b.createdAt - a.createdAt);
    return sendJson(res, 200, { ok: true, orders: list.map(({ userId, ...o }) => o) });
  }
  if (p === '/api/orders' && req.method === 'POST') {
    if (rateLimited('order:' + user.id, 10, 3_600_000)) return sendJson(res, 429, { ok: false, error: 'Слишком много заказов подряд. Напишите менеджеру.' });
    const r = core.buildOrder(await readBody(req, 32_768), products, allowedPayments());
    if (r.error) return sendJson(res, 422, { ok: false, error: r.error });
    const order = { ...r.order, id: String((orders.at(-1)?.seq || 1000) + 1), seq: (orders.at(-1)?.seq || 1000) + 1, userId: user.id };
    const base = CFG.siteUrl || `${isHttps(req) ? 'https' : 'http'}://${req.headers.host}`;
    order.payUrl = core.paymentUrl(order, CFG, base + '/#account');
    orders.push(order); writeJson(ORDERS_FILE, orders);
    core.tg(CFG.tgToken, 'sendMessage', { chat_id: CFG.tgChatId, text: core.orderMessage(order), parse_mode: 'HTML', reply_markup: core.replyButtons(order.contact.phone) })
      .then((x) => { if (!x.ok) console.warn('Telegram не доставил заказ:', x.description); });
    const { userId, ...pub } = order;
    return sendJson(res, 200, { ok: true, order: pub, payUrl: order.payUrl });
  }
  const pay = p.match(/^\/api\/orders\/(\d+)\/pay-test$/);
  if (pay && req.method === 'POST') {
    if (!CFG.testPayments) return sendJson(res, 403, { ok: false, error: 'Тестовая оплата выключена' });
    const o = orders.find((x) => x.id === pay[1] && x.userId === user.id);
    if (!o) return sendJson(res, 404, { ok: false, error: 'Заказ не найден' });
    if (o.status === 'awaiting_payment') { o.status = 'paid'; o.paidAt = Date.now(); writeJson(ORDERS_FILE, orders); }
    const { userId, ...pub } = o;
    return sendJson(res, 200, { ok: true, order: pub });
  }
  return sendJson(res, 404, { ok: false });
}

// ---------- Утилиты HTTP ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.woff2': 'font/woff2',
};
function securityHeaders(res) {
  res.setHeader('Content-Security-Policy', core.CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}
function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { reject(Object.assign(new Error('bad json'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function clientIp(req) {
  if (CFG.trustProxy) {
    const xf = req.headers['x-forwarded-for'];
    if (xf) return String(xf).split(',')[0].trim();
  }
  return req.socket.remoteAddress || '';
}
// IP — персональные данные, поэтому храним только солёный хэш (для подсчёта уникальных и антиспама).
const ipHash = (ip) => crypto.createHash('sha256').update(CFG.ipSalt + ip).digest('hex').slice(0, 16);
const hostOf = (req) => String(req.headers.host || '').split(':')[0];

// Простой rate-limit в памяти
const buckets = new Map();
function rateLimited(key, max, windowMs) {
  const now = Date.now();
  const b = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  b.push(now); buckets.set(key, b);
  return b.length > max;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of buckets) if (!v.some((t) => now - t < 3_600_000)) buckets.delete(k); }, 600_000).unref();

function serveFile(res, baseDir, urlPath, extraHeaders = {}) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(baseDir, rel));
  if (!file.startsWith(baseDir + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Не найдено'); return;
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400',
      ...extraHeaders,
    });
    fs.createReadStream(file).pipe(res);
  });
}

// ---------- Админ-доступ ----------
function checkAdmin(req) {
  if (!CFG.adminPassword) return false;
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const [u, ...rest] = Buffer.from(h.slice(6), 'base64').toString('utf8').split(':');
  const eq = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());
  const okUser = eq(u, CFG.adminUser), okPass = eq(rest.join(':'), CFG.adminPassword);
  return okUser && okPass;
}
function requireAdmin(req, res) {
  if (checkAdmin(req)) return true;
  if (!CFG.adminPassword) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Панель отключена: задайте ADMIN_PASSWORD в .env');
    return false;
  }
  if (rateLimited('admin:' + ipHash(clientIp(req)), 20, 600_000)) { res.writeHead(429); res.end(); return false; }
  res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Marvan admin", charset="UTF-8"' });
  res.end('Требуется авторизация');
  return false;
}

// ---------- Обработчики API ----------
async function handleTrack(req, res) {
  const ua = String(req.headers['user-agent'] || '');
  if (core.BOT_UA.test(ua)) return sendJson(res, 204, {});
  const ip = ipHash(clientIp(req));
  if (rateLimited('track:' + ip, 120, 60_000)) return sendJson(res, 429, { ok: false });
  const b = await readBody(req, 4096);
  append(EVENTS_FILE, events, core.makeEvent(b, ua, hostOf(req), ip));
  sendJson(res, 204, {});
}

async function handleLead(req, res) {
  const ip = ipHash(clientIp(req));
  if (rateLimited('lead:' + ip, 5, 600_000)) return sendJson(res, 429, { ok: false, error: 'Слишком много заявок. Попробуйте через 10 минут или напишите нам в Telegram.' });
  const b = await readBody(req, 16_384);
  const v = core.validateLead(b, hostOf(req), ip);
  if (v.spam) return sendJson(res, 200, { ok: true, id: 0 });
  if (v.error) return sendJson(res, 422, { ok: false, error: v.error });
  const lead = { ...v.lead, id: (leads.at(-1)?.id || 0) + 1 };
  const r = await core.tg(CFG.tgToken, 'sendMessage', {
    chat_id: CFG.tgChatId, text: core.leadMessage(lead), parse_mode: 'HTML',
    disable_web_page_preview: true, reply_markup: core.replyButtons(lead.contact),
  });
  lead.delivered = !!r.ok;
  if (!r.ok) console.warn('Telegram не доставил заявку:', r.description);
  append(LEADS_FILE, leads, lead);
  sendJson(res, 200, { ok: true, id: lead.id });
}

async function handleTelegramWebhook(req, res) {
  if (req.headers['x-telegram-bot-api-secret-token'] !== CFG.tgWebhookSecret) { res.writeHead(403); res.end(); return; }
  let u; try { u = await readBody(req, 65_536); } catch { res.writeHead(200); res.end(); return; }
  res.writeHead(200); res.end();
  const msg = u.message; if (!msg?.text) return;
  const send = (text) => core.tg(CFG.tgToken, 'sendMessage', { chat_id: msg.chat.id, text, parse_mode: 'HTML' });
  // Отвечаем только в чат администратора — посторонние не увидят статистику.
  if (String(msg.chat.id) !== String(CFG.tgChatId)) return send(core.BOT_STRANGER);
  const [cmd, arg] = msg.text.trim().split(/\s+/);
  if (/^\/stats/.test(cmd)) return send(core.statsMessage(events, leads, Math.min(Math.max(parseInt(arg, 10) || 7, 1), 365)));
  if (/^\/leads/.test(cmd)) return send(core.leadsListMessage(leads));
  return send(core.BOT_HELP);
}

async function handleProductsAdmin(req, res, p) {
  if (p === '/admin/api/products' && req.method === 'GET') return sendJson(res, 200, products);
  if (p === '/admin/api/products' && req.method === 'POST') {
    const r = core.upsertProduct(products, await readBody(req, 32_768));
    if (r.errors) return sendJson(res, 422, { ok: false, errors: r.errors });
    products = r.products; saveProducts(); removeUnusedPhoto(r.oldPhoto);
    return sendJson(res, 200, { ok: true, product: r.product });
  }
  const del = p.match(/^\/admin\/api\/products\/([A-Z0-9-]+)$/);
  if (del && req.method === 'DELETE') {
    const i = products.findIndex((x) => x.id === del[1]);
    if (i === -1) return sendJson(res, 404, { ok: false });
    const [gone] = products.splice(i, 1); saveProducts(); removeUnusedPhoto(gone.photo);
    return sendJson(res, 200, { ok: true });
  }
  if (p === '/admin/api/products/import-demo' && req.method === 'POST') {
    const demo = JSON.parse(fs.readFileSync(DEMO_FILE, 'utf8'));
    let added = 0;
    for (const d of demo) if (!products.some((x) => x.id === d.id)) { products.push({ ...d, createdAt: Date.now() + added }); added++; }
    saveProducts();
    return sendJson(res, 200, { ok: true, added });
  }
  if (p === '/admin/api/upload' && req.method === 'POST') {
    const img = core.parseImage((await readBody(req, 7_000_000)).data);
    if (img.error) return sendJson(res, img.status, { ok: false, error: img.error });
    const name = crypto.randomBytes(12).toString('hex') + '.' + img.ext;
    fs.writeFileSync(path.join(UPLOADS_DIR, name), img.buf);
    return sendJson(res, 200, { ok: true, url: '/uploads/' + name });
  }
  return sendJson(res, 404, { ok: false });
}

// ---------- Маршрутизация ----------
const server = http.createServer(async (req, res) => {
  securityHeaders(res);
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (req.method === 'POST' && p === '/api/track') return await handleTrack(req, res);
    if (req.method === 'POST' && p === '/api/lead') return await handleLead(req, res);
    if (req.method === 'POST' && CFG.tgWebhookSecret && p === '/api/telegram/' + CFG.tgWebhookSecret) return await handleTelegramWebhook(req, res);
    if (req.method === 'GET' && p === '/healthz') return sendJson(res, 200, { ok: true });
    if (p === '/api/shop/config' || p.startsWith('/api/auth/') || p === '/api/me' || p === '/api/me/avatar' || p.startsWith('/api/orders')) return await handleShop(req, res, p);
    if (req.method === 'GET' && p === '/api/products') return sendJson(res, 200, core.publicProducts(products));
    if (req.method === 'GET' && p.startsWith('/uploads/')) return serveFile(res, UPLOADS_DIR, p.slice('/uploads'.length));

    if (p === '/admin' || p.startsWith('/admin/')) {
      if (!requireAdmin(req, res)) return;
      if (p === '/admin/api/stats') {
        const d = Math.min(Math.max(parseInt(url.searchParams.get('days'), 10) || 30, 1), 365);
        return sendJson(res, 200, core.computeStats(events, leads, d));
      }
      if (p.startsWith('/admin/api/products') || p === '/admin/api/upload') return await handleProductsAdmin(req, res, p);
      if (p === '/admin/api/orders' && req.method === 'GET') {
        const byId = Object.fromEntries(users.map((u) => [u.id, u]));
        return sendJson(res, 200, orders.slice().reverse().slice(0, 200).map((o) => ({ ...o, account: byId[o.userId] ? `${byId[o.userId].name} ${byId[o.userId].phone}` : '' })));
      }
      const st = p.match(/^\/admin\/api\/orders\/(\d+)$/);
      if (st && req.method === 'POST') {
        const b = await readBody(req, 1024);
        const o = orders.find((x) => x.id === st[1]);
        if (!o || !core.ORDER_STATUSES.includes(b.status)) return sendJson(res, 422, { ok: false });
        o.status = b.status; o.updatedAt = Date.now(); writeJson(ORDERS_FILE, orders);
        return sendJson(res, 200, { ok: true });
      }
      if (p === '/admin/api/leads.csv') {
        res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="leads.csv"', 'Cache-Control': 'no-store' });
        return res.end(core.leadsCsv(leads));
      }
      return serveFile(res, ADMIN_DIR, p === '/admin' ? '/' : p.slice('/admin'.length), { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
    return serveFile(res, PUBLIC_DIR, p);
  } catch (e) {
    if (!e.status) console.error(e);
    if (!res.headersSent) sendJson(res, e.status || 500, { ok: false, error: e.status ? 'Некорректный запрос' : 'Ошибка сервера' });
  }
});

if (require.main === module) {
  server.listen(CFG.port, () => {
    console.log(`Marvan: http://localhost:${CFG.port}`);
    if (!CFG.adminPassword) console.log('• ADMIN_PASSWORD не задан — панель /admin выключена');
    if (!CFG.tgToken || !CFG.tgChatId) console.log('• Telegram не настроен — заявки сохраняются только в data/leads.jsonl');
  });
}

module.exports = { server, classifySource: core.classifySource, computeStats: core.computeStats, replyButtons: core.replyButtons, cleanProduct: core.cleanProduct };
