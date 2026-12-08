// API tests for the Node.js backend - behavior ported from the C# test suite.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { createApp } = require('../server');

let server;
let base;
let tmpDir;

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hesabdar-test-'));
  const app = createApp(path.join(tmpDir, 'test.db'));
  server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

const j = (method, url, body) =>
  fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

// ---------- Dealer ----------

test('self dealer (id 1) is seeded and not listed', async () => {
  const main = await j('GET', '/api/Dealer/Main');
  assert.equal(main.status, 200);
  const mainDealer = await main.json();
  assert.equal(mainDealer.id, 1);

  const list = await (await j('GET', '/api/Dealer?page=1&perPage=100')).json();
  assert.ok(Array.isArray(list.queryable));
  assert.ok(!list.queryable.some((d) => d.id === 1));
  assert.ok('rowCount' in list && 'currentPage' in list && 'pageCount' in list);
});

test('dealer CRUD + suggest', async () => {
  const created = await j('POST', '/api/Dealer', { name: 'Test Dealer One', address: 'Tehran', phoneNumber: '0912' });
  assert.equal(created.status, 201);
  const dealer = await created.json();
  assert.ok(dealer.id > 1);

  const got = await (await j('GET', `/api/Dealer/${dealer.id}`)).json();
  assert.equal(got.name, 'Test Dealer One');

  const put = await j('PUT', `/api/Dealer/${dealer.id}`, { ...dealer, name: 'Renamed Dealer' });
  assert.equal(put.status, 204);
  assert.equal((await (await j('GET', `/api/Dealer/${dealer.id}`)).json()).name, 'Renamed Dealer');

  const suggest = await (await j('GET', '/api/Dealer/Suggest/renamed')).json();
  assert.ok(suggest.some((d) => d.id === dealer.id));
  const suggestEmpty = await (await j('GET', '/api/Dealer/Suggest/zzz-no-match')).json();
  assert.equal(suggestEmpty.length, 0);
});

test('dealer delete rules: id 1 -> 404, unknown -> 404', async () => {
  assert.equal((await j('DELETE', '/api/Dealer/1')).status, 404);
  assert.equal((await j('DELETE', '/api/Dealer/999999')).status, 404);
});

test('dealer balance = paid(dealer->me) - paid(me->dealer)', async () => {
  const created = await j('POST', '/api/Dealer', { name: 'Balance Test' });
  const dealer = await created.json();

  await j('POST', '/api/Payment', { amount: 700, payerId: dealer.id, payeeId: 1, method: 'Cash', payDate: new Date().toISOString(), paid: true });
  await j('POST', '/api/Payment', { amount: 200, payerId: 1, payeeId: dealer.id, method: 'Cash', payDate: new Date().toISOString(), paid: true });
  await j('POST', '/api/Payment', { amount: 999, payerId: dealer.id, payeeId: 1, method: 'Cash', payDate: new Date().toISOString(), paid: false });

  const got = await (await j('GET', `/api/Dealer/${dealer.id}`)).json();
  assert.equal(got.balance, 500);
});

// ---------- Material ----------

test('material CRUD + suggest', async () => {
  const created = await j('POST', '/api/Material', { name: 'Sugar 1kg', barcode: '123456' });
  assert.equal(created.status, 201);
  const material = await created.json();

  const suggest = await (await j('GET', '/api/Material/Suggest/sugar')).json();
  assert.ok(suggest.some((m) => m.id === material.id));
  const byBarcode = await (await j('GET', '/api/Material/Suggest/123456')).json();
  assert.ok(byBarcode.some((m) => m.id === material.id));

  const put = await j('PUT', `/api/Material/${material.id}`, { ...material, name: 'Sugar 2kg' });
  assert.equal(put.status, 204);
  assert.equal((await j('PUT', `/api/Material/999999`, { id: 999999, name: 'x' })).status, 404);
});

// ---------- Deal ----------

async function createSale(items, buyerId) {
  const res = await j('POST', '/api/Deal/Sale', {
    buyerId,
    dealTime: new Date().toISOString(),
    items,
    dealPrice: { amount: 500, paid: true, method: 'DealPrice' },
    dealPayment: { amount: 300, paid: true, method: 'Cash' },
  });
  assert.equal(res.status, 201);
  return res.json();
}

test('post sale creates deal with items and both payments', async () => {
  const created = await j('POST', '/api/Dealer', { name: 'Sale Buyer' });
  const buyer = await created.json();
  const mat = await (await j('POST', '/api/Material', { name: 'Oil' })).json();

  const deal = await createSale([{ materialId: mat.id, quantity: 2, pricePerOne: 100 }], buyer.id);
  assert.equal(deal.sellerId, 1);
  assert.equal(deal.buyerId, buyer.id);
  assert.equal(deal.dealPrice.method, 'DealPrice');
  assert.equal(deal.dealPrice.payerId, 1);
  assert.equal(deal.dealPrice.payeeId, buyer.id);
  assert.equal(deal.dealPayment.payerId, buyer.id);
  assert.equal(deal.dealPayment.payeeId, 1);

  const got = await (await j('GET', `/api/Deal/${deal.id}`)).json();
  assert.equal(got.items.length, 1);
  assert.equal(got.items[0].quantity, 2);
  assert.ok(got.dealPrice && got.dealPayment);
});

test('post purchase: buyer is me, seller is the dealer', async () => {
  const seller = await (await j('POST', '/api/Dealer', { name: 'Purchase Seller' })).json();
  const mat = await (await j('POST', '/api/Material', { name: 'Rice' })).json();

  const res = await j('POST', '/api/Deal/Purchase', {
    sellerId: seller.id,
    items: [{ materialId: mat.id, quantity: 5, pricePerOne: 40 }],
    dealPrice: { amount: 200, paid: true },
    dealPayment: { amount: 200, paid: true, method: 'Cash' },
  });
  assert.equal(res.status, 201);
  const deal = await res.json();
  assert.equal(deal.buyerId, 1);
  assert.equal(deal.dealPrice.payeeId, 1);
  assert.equal(deal.dealPrice.payerId, seller.id);
});

test('deal listing filters: sales of me / purchases of me / deals of dealer', async () => {
  const dealer = await (await j('POST', '/api/Dealer', { name: 'List Filters' })).json();
  await createSale([{ materialId: (await (await j('POST', '/api/Material', { name: 'LfMat' })).json()).id, quantity: 1, pricePerOne: 10 }], dealer.id);

  const sales = await (await j('GET', '/api/Deal/Dealer/Sales')).json();
  assert.ok(sales.queryable.length >= 1);
  const purchases = await (await j('GET', `/api/Deal/Dealer/Purchases/${dealer.id}`)).json();
  assert.ok(purchases.queryable.length >= 1);
  const ofDealer = await (await j('GET', `/api/Deal/Dealer/${dealer.id}`)).json();
  assert.ok(ofDealer.queryable.length >= 1);

  assert.equal((await j('GET', '/api/Deal/Dealer/999999')).status, 400);
});

// ---------- DealItem ----------

test('deal item validation: null / bad qty / bad price / unknown refs -> 400', async () => {
  assert.equal((await j('POST', '/api/DealItem', null)).status, 400);

  const dealer = await (await j('POST', '/api/Dealer', { name: 'Item Validations' })).json();
  const mat = await (await j('POST', '/api/Material', { name: 'ValMat' })).json();
  const deal = await createSale([{ materialId: mat.id, quantity: 1, pricePerOne: 5 }], dealer.id);

  assert.equal((await j('POST', '/api/DealItem', { dealId: deal.id, materialId: mat.id, quantity: -1, pricePerOne: 5 })).status, 400);
  assert.equal((await j('POST', '/api/DealItem', { dealId: deal.id, materialId: mat.id, quantity: 1, pricePerOne: -5 })).status, 400);
  assert.equal((await j('POST', '/api/DealItem', { dealId: deal.id, materialId: 999999, quantity: 1, pricePerOne: 5 })).status, 400);
  assert.equal((await j('POST', '/api/DealItem', { dealId: 999999, materialId: mat.id, quantity: 1, pricePerOne: 5 })).status, 400);

  const ok = await j('POST', '/api/DealItem', { dealId: deal.id, materialId: mat.id, quantity: 3, pricePerOne: 7 });
  assert.equal(ok.status, 201);
});

test('deal item put: id mismatch / changed dealId / missing -> errors', async () => {
  const dealer = await (await j('POST', '/api/Dealer', { name: 'Item Put' })).json();
  const mat = await (await j('POST', '/api/Material', { name: 'PutMat' })).json();
  const deal = await createSale([{ materialId: mat.id, quantity: 1, pricePerOne: 5 }], dealer.id);
  const items = await (await j('GET', `/api/DealItem/Deal/${deal.id}`)).json();
  const item = items[0];

  assert.equal((await j('PUT', `/api/DealItem/${item.id}`, { ...item, id: item.id + 999 })).status, 400);
  assert.equal((await j('PUT', `/api/DealItem/0`, { ...item, id: 0 })).status, 404);
  assert.equal((await j('PUT', `/api/DealItem/${item.id}`, { ...item, dealId: deal.id + 999, quantity: 2 })).status, 400);

  const ok = await j('PUT', `/api/DealItem/${item.id}`, { ...item, quantity: 9 });
  assert.equal(ok.status, 204);
  const updated = await (await j('GET', `/api/DealItem/${item.id}`)).json();
  assert.equal(updated.quantity, 9);
});

test('deal item delete: ok / duplicate -> 400 / unknown -> 404', async () => {
  const dealer = await (await j('POST', '/api/Dealer', { name: 'Item Del' })).json();
  const mat = await (await j('POST', '/api/Material', { name: 'DelMat' })).json();
  const deal = await createSale([{ materialId: mat.id, quantity: 1, pricePerOne: 5 }], dealer.id);
  const items = await (await j('GET', `/api/DealItem/Deal/${deal.id}`)).json();
  const id = items[0].id;

  assert.equal((await j('DELETE', `/api/DealItem/${id}`)).status, 200);
  assert.equal((await j('DELETE', `/api/DealItem/${id}`)).status, 400);
  assert.equal((await j('DELETE', '/api/DealItem/888888')).status, 404);
});

test('deal items of material are paged with nested deal', async () => {
  const dealer = await (await j('POST', '/api/Dealer', { name: 'Mat History' })).json();
  const mat = await (await j('POST', '/api/Material', { name: 'HistMat' })).json();
  await createSale([{ materialId: mat.id, quantity: 2, pricePerOne: 11 }], dealer.id);

  const page = await (await j('GET', `/api/DealItem/Material/${mat.id}?page=1&perPage=5`)).json();
  assert.equal(page.pageCount >= 1, true);
  assert.ok(page.queryable.length >= 1);
  const row = page.queryable[0];
  assert.equal(row.materialId, mat.id);
  assert.ok(row.deal && row.deal.buyer && row.deal.seller);
});

test('last sale/purchase price of a material', async () => {
  const dealer = await (await j('POST', '/api/Dealer', { name: 'Price Check' })).json();
  const mat = await (await j('POST', '/api/Material', { name: 'PriceMat' })).json();
  await createSale([{ materialId: mat.id, quantity: 1, pricePerOne: 123 }], dealer.id);

  const sale = await (await j('GET', `/api/DealItem/LastSalePrice/${mat.id}`)).json();
  assert.equal(sale, 123);

  const purchase = await (await j('POST', '/api/Deal/Purchase', {
    sellerId: dealer.id,
    items: [{ materialId: mat.id, quantity: 1, pricePerOne: 77 }],
    dealPrice: { amount: 77, paid: true },
    dealPayment: { amount: 77, paid: true, method: 'Cash' },
  })).json();
  const lastPurchase = await (await j('GET', `/api/DealItem/LastPurchasePrice/${mat.id}`)).json();
  assert.equal(lastPurchase, 77);

  const missing = await (await j('GET', '/api/DealItem/LastSalePrice/777777')).json();
  assert.equal(missing, 0);
});

// ---------- Payment ----------

test('payment model exposes payer/payee and deal links', async () => {
  const dealer = await (await j('POST', '/api/Dealer', { name: 'Pay Model' })).json();
  const deal = await createSale([{ materialId: (await (await j('POST', '/api/Material', { name: 'PayMat' })).json()).id, quantity: 1, pricePerOne: 30 }], dealer.id);

  const price = await (await j('GET', `/api/Payment/Deal/Price/${deal.id}`)).json();
  assert.equal(price.method, 'DealPrice');
  assert.equal(price.amount, 500);

  const payment = await (await j('GET', `/api/Payment/Deal/${deal.id}`)).json();
  assert.equal(payment.method, 'Cash');

  const byId = await (await j('GET', `/api/Payment/${price.id}`)).json();
  assert.equal(byId.isDealPrice, true);
  assert.ok(byId.payer && byId.payee);

  const incomes = await (await j('GET', `/api/Payment/Dealer/Incomes/${dealer.id}`)).json();
  assert.ok(incomes.queryable.length >= 1);
  const expenses = await (await j('GET', `/api/Payment/Dealer/Expenses/${dealer.id}`)).json();
  assert.ok(expenses.queryable.length >= 1);

  const mine = await (await j('GET', `/api/Payment?perPage=100`)).json();
  assert.ok(mine.queryable.length >= 1);
});

// ---------- Statistics ----------

test('statistics general: unknown dealer -> 400, null dealer == dealer 1', async () => {
  assert.equal((await j('GET', '/api/Statistics/General/Dealer/999999')).status, 400);
  const g1 = await (await j('GET', '/api/Statistics/General')).json();
  const g2 = await (await j('GET', '/api/Statistics/General/Dealer/1')).json();
  assert.deepEqual(g1, g2);
  assert.ok('todaySaleInvoicesCount' in g1 && 'todaySalesPrice' in g1);
});

test('statistics series are gap-filled', async () => {
  const series = await (await j('GET', '/api/Statistics/Sales/Price/TwoWeeks')).json();
  assert.ok(series.length >= 13);
  assert.ok(series.every((p) => typeof p.amount === 'number' && p.date));

  const weekly = await (await j('GET', '/api/Statistics/PurchaseAndSale/Price/Weekly')).json();
  assert.ok(weekly.length >= 6);
  assert.ok(weekly.every((p) => 'purchasesAmount' in p && 'salesAmount' in p));

  const monthly = await (await j('GET', '/api/Statistics/PurchaseAndSale/Price/Monthly')).json();
  assert.ok(monthly.length >= 29);
});

test('material over time is a running total with signed quantities', async () => {
  const dealer = await (await j('POST', '/api/Dealer', { name: 'OverTime' })).json();
  const mat = await (await j('POST', '/api/Material', { name: 'OverTimeMat' })).json();
  // I sell 5 -> -5 for me, then buy 2 -> +2
  await createSale([{ materialId: mat.id, quantity: 5, pricePerOne: 10 }], dealer.id);
  await j('POST', '/api/Deal/Purchase', {
    sellerId: dealer.id,
    items: [{ materialId: mat.id, quantity: 2, pricePerOne: 10 }],
    dealPrice: { amount: 20, paid: true },
    dealPayment: { amount: 20, paid: true, method: 'Cash' },
  });

  const start = new Date();
  start.setDate(start.getDate() - 1);
  const series = await (
    await j('GET', `/api/Statistics/Material/OverTime/${mat.id}?start=${start.toISOString()}&end=${new Date().toISOString()}`)
  ).json();
  const last = series[series.length - 1];
  assert.equal(last.amount, -3);
});
