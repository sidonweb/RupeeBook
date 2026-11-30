import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';

// Must be set before the connection module is imported.
process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { initializeDatabase } = await import('../src/database/initialize.js');
const { createApp } = await import('../src/app.js');
const { default: db } = await import('../src/database/connection.js');

let server;
let baseUrl;

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  return { status: response.status, body: await response.json() };
}

before(async () => {
  initializeDatabase({ seedOnEmpty: true });
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(() => {
  server.close();
  db.close();
});

describe('database', () => {
  test('seed data satisfies the ledger rules', () => {
    const products = db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
    const negativeStock = db.prepare('SELECT COUNT(*) AS n FROM products WHERE quantity < 0').get().n;
    const badLines = db
      .prepare(`
        SELECT COUNT(*) AS n FROM transactions t
        WHERE t.type IN ('sale', 'purchase') AND t.total_amount !=
          (SELECT SUM(line_total) FROM transaction_items WHERE transaction_id = t.id)
      `)
      .get().n;
    assert.ok(products > 0);
    assert.equal(negativeStock, 0);
    assert.equal(badLines, 0);
  });

  test('rejects credit without a customer or supplier', () => {
    assert.throws(
      () =>
        db.prepare(`
          INSERT INTO transactions (type, customer_id, total_amount, amount_received, outstanding_amount)
          VALUES ('sale', NULL, 1000, 0, 1000)
        `).run(),
      /CHECK constraint failed/,
    );
  });

  test('rejects an unknown transaction type', () => {
    assert.throws(
      () =>
        db.prepare(`
          INSERT INTO transactions (type, total_amount, amount_received, payment_method, outstanding_amount)
          VALUES ('gift', 0, 0, NULL, 0)
        `).run(),
      /FOREIGN KEY constraint failed/,
    );
  });
});

describe('API', () => {
  test('GET /health', async () => {
    const { status, body } = await request('/health');
    assert.equal(status, 200);
    assert.equal(body.data.database, 'ok');
  });

  test('GET /dashboard returns summary sections', async () => {
    const { status, body } = await request('/dashboard');
    const { today, receivable, payable, inventory, recentTransactions } = body.data;
    assert.equal(status, 200);
    assert.ok(today.saleCount >= 1);
    assert.equal(today.purchasesTotal, 208000);
    // Money paid to the supplier must not count as money in.
    assert.equal(today.moneyOut, 100000);
    // walk-in cash + Patel's UPI + Meena's later payment
    assert.equal(today.moneyIn, 12000 + 100000 + 20000);
    assert.equal(receivable.total, 344500);
    // Ramesh 2,500 + Agarwal 1,950 + Krishna 1,650 + Shree Dairy 1,080
    assert.deepEqual(payable, { total: 250000 + 195000 + 165000 + 108000, partyCount: 4 });
    assert.equal(inventory.productCount, 13);
    assert.equal(inventory.lowStockCount, 4);
    assert.equal(recentTransactions.length, 5);
  });

  test('GET /customers includes balances', async () => {
    const { body } = await request('/customers');
    const meena = body.data.items.find((c) => c.name === 'Meena Devi');
    // 4 × ₹2,400 + 6 m × ₹180 on credit, minus a ₹5,000 payment
    assert.equal(meena.balance, 50500 - 20000);
  });

  test('GET /suppliers lists those owed first', async () => {
    const { status, body } = await request('/suppliers');
    assert.equal(status, 200);
    assert.equal(body.data.items.at(-1).name, 'Sai Distributors');
    assert.equal(body.data.pending.partyCount, 4);
    assert.equal(body.data.items.at(-1).balance, 0);
  });

  test('GET /products flags low stock from the server threshold', async () => {
    const { body } = await request('/products');
    const eggs = body.data.find((p) => p.name === 'Ande (Eggs)');
    const atta = body.data.find((p) => p.name === 'Atta (Wheat Flour)');
    assert.equal(eggs.isLowStock, true);
    assert.equal(atta.isLowStock, false);
  });

  test('GET /transactions filters by several types and pages', async () => {
    const payments = await request('/transactions?type=payment_received,supplier_payment');
    assert.equal(payments.body.data.items.length, 3);
    assert.ok(payments.body.data.items.every((t) => t.type.includes('payment')));

    const firstPage = await request('/transactions?limit=5');
    const secondPage = await request('/transactions?limit=5&offset=5');
    assert.equal(firstPage.body.data.hasMore, true);
    assert.notEqual(firstPage.body.data.items[0].id, secondPage.body.data.items[0].id);
  });

  test('GET /transactions rejects bad filters', async () => {
    assert.equal((await request('/transactions?type=gift')).status, 400);
    assert.equal((await request('/transactions?limit=500')).status, 400);
  });

  test('GET /transactions/:id includes line items and party', async () => {
    const { body } = await request('/transactions?type=purchase&limit=1');
    const { status, body: detail } = await request(`/transactions/${body.data.items[0].id}`);
    assert.equal(status, 200);
    assert.equal(detail.data.partyType, 'supplier');
    assert.equal(detail.data.items[0].productName, 'Doodh (Milk)');
    assert.equal(detail.data.items[0].unitPrice, 5200);
  });

  test('POST /products validates every field', async () => {
    const { status, body } = await request('/products', {
      method: 'POST',
      body: JSON.stringify({ name: ' ', quantity: -1, sellingPrice: 10.5 }),
    });
    assert.equal(status, 400);
    assert.deepEqual(Object.keys(body.error.details).sort(), ['name', 'quantity', 'sellingPrice', 'unit']);
  });

  test('POST /products creates, then rejects a duplicate name', async () => {
    const product = { name: 'Poha (Flattened Rice)', unit: 'kg', quantity: 12, sellingPrice: 6000 };
    const created = await request('/products', { method: 'POST', body: JSON.stringify(product) });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.sellingPrice, 6000);

    const duplicate = await request('/products', {
      method: 'POST',
      body: JSON.stringify({ ...product, name: 'poha (flattened rice)' }),
    });
    assert.equal(duplicate.status, 409);
  });

  test('POST /customers normalises +91 phone numbers', async () => {
    const { status, body } = await request('/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Kavita General Store', phone: '+91 98765-43210' }),
    });
    assert.equal(status, 201);
    assert.equal(body.data.phone, '9876543210');
    assert.equal(body.data.balance, 0);
  });

  test('malformed JSON gives 400', async () => {
    const { status } = await request('/customers', { method: 'POST', body: '{bad' });
    assert.equal(status, 400);
  });

  test('unknown routes and ids give 404', async () => {
    assert.equal((await request('/nope')).status, 404);
    assert.equal((await request('/products/99999')).status, 404);
  });
});
