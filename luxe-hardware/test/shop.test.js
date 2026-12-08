const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

async function startServer(t, env = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-'));
  fs.writeFileSync(path.join(dir, 'products.json'), fs.readFileSync(path.join(__dirname, '..', 'demo-products.json')));
  const port = 4100 + Math.floor(Math.random() * 800);
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, TEST_PAYMENTS: '1', TELEGRAM_BOT_TOKEN: '', ...env }, stdio: 'ignore',
  });
  t.after(() => srv.kill());
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) { try { await fetch(base + '/healthz'); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  return base;
}
function client(base) {
  let cookie = '';
  return async (p, method = 'GET', body, headers = {}) => {
    const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0].endsWith('=') ? '' : sc.split(';')[0];
    return { status: r.status, json: await r.json().catch(() => ({})), setCookie: sc };
  };
}

test('Магазин: регистрация → профиль → заказ → тестовая оплата', async (t) => {
  const base = await startServer(t);
  const a = client(base);

  let r = await a('/api/shop/config');
  assert.deepEqual(r.json.payments, ['test', 'cash']);

  r = await a('/api/me'); assert.equal(r.json.user, null);
  r = await a('/api/auth/register', 'POST', { name: 'Азиз', phone: '90 123 45 67', password: '123', consent: true });
  assert.equal(r.status, 422); // короткий пароль
  r = await a('/api/auth/register', 'POST', { name: 'Азиз', phone: '90 123 45 67', password: 'secret12', consent: true });
  assert.equal(r.status, 200);
  assert.equal(r.json.user.phone, '+998901234567');
  assert.match(r.setCookie, /HttpOnly/);
  assert.match(r.setCookie, /SameSite=Lax/);
  assert.equal(r.json.user.pass, undefined); // хэш пароля не уходит клиенту

  r = await client(base)('/api/auth/register', 'POST', { name: 'Другой', phone: '+998 90 123-45-67', password: 'secret12', consent: true });
  assert.equal(r.status, 409); // номер занят

  r = await a('/api/me', 'PUT', { name: 'Азиз К.', city: 'Ташкент', address: 'ул. Навои, 1' });
  assert.equal(r.json.user.city, 'Ташкент');

  // Цена считается на сервере: подложенная клиентом цена игнорируется
  r = await a('/api/orders', 'POST', { items: [{ id: 'MV-107', finish: 'silver', qty: 20, price: 1 }], payment: 'test',
    contact: { name: 'Азиз', phone: '901234567' }, delivery: { method: 'tashkent', city: 'Ташкент', address: 'ул. Навои, 1' } });
  assert.equal(r.status, 200);
  assert.equal(r.json.order.total, 20 * 14000);
  assert.equal(r.json.order.status, 'awaiting_payment');
  const id = r.json.order.id;

  r = await a('/api/orders', 'POST', { items: [{ id: 'MV-107', qty: 1 }], payment: 'test', contact: { name: 'Азиз', phone: '901234567' }, delivery: { method: 'pickup' } });
  assert.equal(r.status, 422); // меньше минимальной партии

  r = await a('/api/orders', 'POST', { items: [{ id: 'MV-107', qty: 20 }], payment: 'payme', contact: { name: 'Азиз', phone: '901234567' }, delivery: { method: 'pickup' } });
  assert.equal(r.status, 422); // Payme не подключён

  // Чужой человек не видит и не оплачивает чужой заказ
  const b = client(base);
  await b('/api/auth/register', 'POST', { name: 'Бобур', phone: '+998 91 000 00 00', password: 'secret34', consent: true });
  r = await b('/api/orders'); assert.equal(r.json.orders.length, 0);
  r = await b(`/api/orders/${id}/pay-test`, 'POST', {}); assert.equal(r.status, 404);

  r = await a(`/api/orders/${id}/pay-test`, 'POST', {});
  assert.equal(r.json.order.status, 'paid');
  r = await a('/api/orders'); assert.equal(r.json.orders[0].status, 'paid');

  // Выход и вход
  await a('/api/auth/logout', 'POST', {});
  r = await a('/api/me'); assert.equal(r.json.user, null);
  r = await a('/api/auth/login', 'POST', { phone: '+998901234567', password: 'wrong-pass' }); assert.equal(r.status, 401);
  r = await a('/api/auth/login', 'POST', { phone: '901234567', password: 'secret12' }); assert.equal(r.status, 200);

  // Запрос с чужого сайта отклоняется
  r = await a('/api/orders', 'POST', { items: [] }, { Origin: 'https://evil.example' }); assert.equal(r.status, 403);
});

test('Магазин: ссылка на оплату Payme, когда мерчант подключён', async (t) => {
  const base = await startServer(t, { TEST_PAYMENTS: '', PAYME_MERCHANT_ID: 'abc123' });
  const a = client(base);
  let r = await a('/api/shop/config'); assert.deepEqual(r.json.payments, ['payme', 'cash']);
  await a('/api/auth/register', 'POST', { name: 'Азиз', phone: '901112233', password: 'secret12', consent: true });
  r = await a('/api/orders', 'POST', { items: [{ id: 'MV-108', qty: 20 }], payment: 'payme', contact: { name: 'Азиз', phone: '901112233' }, delivery: { method: 'tashkent', address: 'ул. Навои, 1' } });
  assert.equal(r.status, 200);
  const decoded = Buffer.from(r.json.payUrl.replace('https://checkout.paycom.uz/', ''), 'base64').toString();
  assert.match(decoded, /^m=abc123;ac\.order_id=\d+;a=26000000;c=/); // 20 × 13 000 сум = 260 000 сум = 26 000 000 тийинов
});
