import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';

// End-to-end over HTTP against a fresh seeded database, following the brief's
// scenario. Tests run in order and share state, like a real shop day.
process.env.DATABASE_PATH = ':memory:';
process.env.NODE_ENV = 'test';

const { initializeDatabase } = await import('../src/database/initialize.js');
const { createApp } = await import('../src/app.js');
const { default: db } = await import('../src/database/connection.js');

let server;
let baseUrl;

async function call(method, path, body) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

// A conversation that carries `pending` between turns, as the client does.
function conversation() {
  let pending = null;
  return async function say(text) {
    const { status, body } = await call('POST', '/assistant/message', { text, pending });
    assert.equal(status, 200, JSON.stringify(body));
    pending = body.data.pending;
    return body.data;
  };
}

const oil = () => db.prepare("SELECT id, quantity FROM products WHERE name = 'Sarson Tel (Mustard Oil)'").get();
const customerBalance = (name) =>
  db.prepare('SELECT b.balance FROM customers c JOIN customer_balances b ON b.party_id = c.id WHERE c.name = ?').get(name)
    ?.balance;
const transactionCount = () => db.prepare('SELECT COUNT(*) AS n FROM transactions').get().n;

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

describe('the brief scenario: voice sale, payment, save, query', () => {
  let commit;

  test('starts with 100 litres of oil and Yash at ₹0', () => {
    assert.equal(oil().quantity, 100);
    assert.equal(customerBalance('Yash'), 0);
  });

  const say = conversation();

  test('"Yash ko 20 litre sarson tel bech di, 200 rupaye litre." → asks for payment', async () => {
    const turn = await say('Yash ko 20 litre sarson tel bech di, 200 rupaye litre.');
    assert.equal(turn.state, 'clarification');
    assert.match(turn.reply, /^Yash se kitna payment mila\?/);
    assert.deepEqual(
      Object.fromEntries(['type', 'customer', 'product', 'quantity', 'unitPrice', 'totalAmount'].map((k) => [k, turn.understood[k]])),
      { type: 'sale', customer: 'Yash', product: 'Sarson Tel (Mustard Oil)', quantity: 20, unitPrice: 200, totalAmount: 4000 },
    );
  });

  test('"2,000 UPI se diye." → preview with server-calculated figures, nothing saved', async () => {
    const countBefore = transactionCount();
    const turn = await say('2,000 UPI se diye.');
    assert.equal(turn.state, 'preview');
    assert.equal(turn.preview.totalAmount, 400000);
    assert.equal(turn.preview.amountReceived, 200000);
    assert.equal(turn.preview.paymentMethod, 'upi');
    assert.equal(turn.preview.outstandingAmount, 200000);
    assert.equal(turn.preview.items[0].stockAfter, 80);
    assert.equal(transactionCount(), countBefore);
    assert.equal(oil().quantity, 100);
    commit = turn.commit;
  });

  test('confirm saves once and replies with the new balance', async () => {
    const { status, body } = await call('POST', `/${commit.endpoint}`, commit.body);
    assert.equal(status, 201);
    assert.equal(body.data.reply, 'Sale successfully record ho gayi. Yash ke ₹2,000 baaki hain.');
  });

  test('SQLite holds total ₹4,000, received ₹2,000, outstanding ₹2,000, stock 80', () => {
    const row = db
      .prepare(`
        SELECT t.total_amount, t.amount_received, t.outstanding_amount, t.payment_method,
               i.quantity, i.unit_price, i.line_total
        FROM transactions t JOIN transaction_items i ON i.transaction_id = t.id
        WHERE t.request_id = ?
      `)
      .get(commit.body.requestId);
    assert.deepEqual(row, {
      total_amount: 400000,
      amount_received: 200000,
      outstanding_amount: 200000,
      payment_method: 'upi',
      quantity: 20,
      unit_price: 20000,
      line_total: 400000,
    });
    assert.equal(oil().quantity, 80);
    assert.equal(customerBalance('Yash'), 200000);
  });

  test('a second confirm with the same request id does not save again', async () => {
    const count = transactionCount();
    const { status, body } = await call('POST', `/${commit.endpoint}`, commit.body);
    assert.equal(status, 200);
    assert.equal(body.data.duplicate, true);
    assert.equal(transactionCount(), count);
    assert.equal(oil().quantity, 80);
    assert.equal(customerBalance('Yash'), 200000);
  });

  test('"Yash ke kitne paise baaki hain?" → ₹2,000 from the database', async () => {
    const turn = await conversation()('Yash ke kitne paise baaki hain?');
    assert.equal(turn.state, 'answer');
    assert.equal(turn.reply, 'Yash ke ₹2,000 baaki hain.');
  });

  test('"Mere paas kitna tel bacha hai?" → 80', async () => {
    const turn = await conversation()('Mere paas kitna tel bacha hai?');
    assert.equal(turn.reply, 'Aapke paas 80 litre Sarson Tel bacha hai.');
  });
});

describe('edge cases', () => {
  test('insufficient stock: asks again instead of saving, and the API refuses', async () => {
    const turn = await conversation()('Yash ko 500 litre tel bech di, 200 rupaye litre');
    assert.equal(turn.state, 'clarification');
    assert.equal(turn.pending.awaiting, 'quantity');
    assert.match(turn.reply, /sirf 80 litre Sarson Tel/);

    const { status, body } = await call('POST', '/sales', {
      customer: { id: 1 },
      items: [{ productId: oil().id, quantity: 500, unitPrice: 20000 }],
      amountReceived: 0,
      requestId: 'test-insufficient-1',
    });
    assert.equal(status, 409);
    assert.equal(body.error.code, 'INSUFFICIENT_STOCK');
    assert.equal(body.error.details.available, 80);
    assert.equal(oil().quantity, 80);
  });

  test('"20 nahi, 25 litre thi" updates the preview without saving', async () => {
    const say = conversation();
    await say('Yash ko 20 litre sarson tel bech di, 200 rupaye litre.');
    await say('2000 UPI se diye');
    const count = transactionCount();
    const turn = await say('20 nahi, 25 litre thi');
    assert.equal(turn.state, 'preview');
    assert.equal(turn.preview.items[0].quantity, 25);
    assert.equal(turn.preview.totalAmount, 500000);
    assert.equal(turn.preview.outstandingAmount, 300000);
    assert.equal(transactionCount(), count);
  });

  test('unknown customer: offers to add, and the new customer is created with the sale', async () => {
    const say = conversation();
    const first = await say('Mohan ko 2 litre tel bech di 250 per litre');
    assert.match(first.reply, /"Mohan" naam ka koi grahak nahi mila/);
    assert.ok(first.options.some((o) => o.value === '#new-customer'));
    await say('#new-customer');
    const turn = await say('kuch nahi mila');
    assert.equal(turn.preview.customer.isNew, true);
    assert.equal(customerBalance('Mohan'), undefined, 'not created before confirm');

    const saved = await call('POST', '/sales', turn.commit.body);
    assert.equal(saved.status, 201);
    assert.equal(customerBalance('Mohan'), 50000);
  });

  test('payment above the total is asked again; the API rejects it outright', async () => {
    const say = conversation();
    await say('Yash ko 2 litre tel bech di 200 per litre');
    const turn = await say('5000 cash mile');
    assert.equal(turn.state, 'clarification');
    assert.match(turn.reply, /total ₹400 se zyada nahi/);

    const { status, body } = await call('POST', '/sales', {
      customer: { id: 1 },
      items: [{ productId: oil().id, quantity: 2, unitPrice: 20000 }],
      amountReceived: 500000,
      paymentMethod: 'cash',
      requestId: 'test-overpay-1',
    });
    assert.equal(status, 400);
    assert.equal(body.error.code, 'PAYMENT_EXCEEDS_TOTAL');
  });

  test('negative or fractional money and zero quantity are rejected', async () => {
    const base = { customer: { id: 1 }, paymentMethod: 'cash', requestId: 'test-invalid-1' };
    const productId = oil().id;
    const biscuitId = db.prepare("SELECT id FROM products WHERE name = 'Biscuit'").get().id;
    const bad = [
      { ...base, items: [{ productId, quantity: 2, unitPrice: 20000 }], amountReceived: -100 },
      { ...base, items: [{ productId, quantity: 0, unitPrice: 20000 }], amountReceived: 0 },
      // Packets are counted whole; litres (the oil above) may be fractional.
      { ...base, items: [{ productId: biscuitId, quantity: 2.5, unitPrice: 1000 }], amountReceived: 0 },
      { ...base, items: [{ productId, quantity: 2, unitPrice: 199.5 }], amountReceived: 0 },
    ];
    for (const body of bad) {
      const { status } = await call('POST', '/sales', body);
      assert.equal(status, 400, JSON.stringify(body));
    }
  });

  test('totals sent by the client are ignored', async () => {
    const { status, body } = await call('POST', '/sales', {
      customer: { id: 1 },
      items: [{ productId: oil().id, quantity: 1, unitPrice: 20000, lineTotal: 1 }],
      totalAmount: 1,
      outstandingAmount: 0,
      amountReceived: 0,
      requestId: 'test-client-totals-1',
    });
    assert.equal(status, 201);
    assert.equal(body.data.transaction.totalAmount, 20000);
    assert.equal(body.data.transaction.outstandingAmount, 20000);
  });

  test('credit for a walk-in customer is refused', async () => {
    const { status, body } = await call('POST', '/sales/preview', {
      customer: null,
      items: [{ productId: oil().id, quantity: 1, unitPrice: 20000 }],
      amountReceived: 10000,
      paymentMethod: 'cash',
    });
    assert.equal(status, 400);
    assert.equal(body.error.code, 'CREDIT_NEEDS_CUSTOMER');
  });

  test('a failure half-way through saving rolls everything back', async () => {
    const stockBefore = oil().quantity;
    const count = transactionCount();
    // Make the item insert fail after the transaction row has been written.
    db.exec(`CREATE TEMP TRIGGER fail_items BEFORE INSERT ON transaction_items
             BEGIN SELECT RAISE(ABORT, 'simulated disk failure'); END`);
    try {
      const { status, body } = await call('POST', '/sales', {
        customer: { id: 1 },
        items: [{ productId: oil().id, quantity: 1, unitPrice: 20000 }],
        amountReceived: 0,
        requestId: 'test-rollback-1',
      });
      // SQLite reports RAISE() as a constraint error, so this surfaces as a 400.
      assert.ok(status >= 400, `expected an error, got ${status}`);
      assert.ok(body.error.code);
    } finally {
      db.exec('DROP TRIGGER fail_items');
    }
    assert.equal(transactionCount(), count);
    assert.equal(oil().quantity, stockBefore);
  });

  test('voice payment "Yash ne 1000 cash diye" clears part of the balance', async () => {
    const before = customerBalance('Yash');
    const say = conversation();
    const turn = await say('Yash ne 1000 cash diye');
    assert.equal(turn.state, 'preview');
    assert.equal(turn.preview.balanceAfter, before - 100000);
    const confirm = await say('haan');
    assert.equal(confirm.state, 'confirm');
    assert.equal(confirm.commit.body.requestId, turn.commit.body.requestId, 'confirm reuses the preview key');
    const saved = await call('POST', '/payments', confirm.commit.body);
    assert.equal(saved.status, 201);
    assert.match(saved.body.data.reply, /₹1,000 cash payment record ho gaya/);
    assert.equal(customerBalance('Yash'), before - 100000);
  });

  test('payment larger than the balance is refused', async () => {
    const { status, body } = await call('POST', '/payments', {
      customerId: 1,
      amount: 99_999_900,
      paymentMethod: 'upi',
      requestId: 'test-overbalance-1',
    });
    assert.equal(status, 400);
    assert.equal(body.error.code, 'PAYMENT_EXCEEDS_BALANCE');
  });

  test('manual entry uses the same service: preview, then save', async () => {
    const stockBefore = oil().quantity;
    const input = {
      customer: { id: 1 },
      items: [{ productId: oil().id, quantity: 3, unitPrice: 25000 }],
      amountReceived: 75000,
      paymentMethod: 'cash',
    };
    const preview = await call('POST', '/sales/preview', input);
    assert.equal(preview.status, 200);
    assert.equal(preview.body.data.preview.totalAmount, 75000);
    assert.equal(oil().quantity, stockBefore, 'preview does not write');

    const saved = await call('POST', '/sales', { ...input, requestId: preview.body.data.requestId });
    assert.equal(saved.status, 201);
    assert.equal(oil().quantity, stockBefore - 3);
  });

  test('fully paid sale leaves nothing outstanding and the balance unchanged', async () => {
    const before = customerBalance('Yash');
    const say = conversation();
    await say('Yash ko 4 litre tel bech di 250 per litre');
    await say('poora mila');
    const preview = await say('cash');
    assert.equal(preview.preview.totalAmount, 100000);
    assert.equal(preview.preview.outstandingAmount, 0);
    const saved = await call('POST', '/sales', preview.commit.body);
    assert.equal(saved.status, 201);
    assert.equal(saved.body.data.transaction.outstandingAmount, 0);
    assert.equal(customerBalance('Yash'), before);
  });

  test('unknown product: the assistant asks, the API refuses', async () => {
    const turn = await conversation()('Yash ko 5 kurta bech di 300 per kurta');
    assert.equal(turn.state, 'clarification');
    assert.equal(turn.pending.awaiting, 'product');
    assert.match(turn.reply, /"Kurta" naam ka maal stock mein nahi hai/);

    const { status, body } = await call('POST', '/sales', {
      customer: { id: 1 },
      items: [{ productId: 99999, quantity: 1, unitPrice: 100 }],
      amountReceived: 0,
      requestId: 'test-unknown-product-1',
    });
    assert.equal(status, 404);
    assert.equal(body.error.code, 'PRODUCT_NOT_FOUND');
  });

  test('unknown customer id is refused by the API', async () => {
    const { status, body } = await call('POST', '/sales/preview', {
      customer: { id: 99999 },
      items: [{ productId: oil().id, quantity: 1, unitPrice: 100 }],
      amountReceived: 0,
    });
    assert.equal(status, 404);
    assert.equal(body.error.code, 'CUSTOMER_NOT_FOUND');
  });

  test('a tampered pending state is cleaned up, not trusted', async () => {
    const count = transactionCount();
    const { status, body } = await call('POST', '/assistant/message', {
      text: '2000 cash',
      pending: { intent: 'sale', customer: 'x', product: { id: oil().id, name: 'Fake', sellingPrice: 1 }, quantity: 'abc' },
    });
    assert.equal(status, 200);
    assert.equal(body.data.pending.product.name, 'Sarson Tel (Mustard Oil)', 'product details reloaded from the database');
    assert.equal(body.data.pending.product.sellingPrice, 20000);
    assert.equal(transactionCount(), count);
  });

  test('cancel discards the pending entry', async () => {
    const say = conversation();
    await say('Yash ko 2 litre tel bech di 200 per litre');
    const turn = await say('cancel');
    assert.equal(turn.state, 'cancelled');
    assert.equal(turn.pending, null);
  });

  test('empty and unclear speech', async () => {
    assert.equal((await conversation()('   ')).state, 'error');
    assert.equal((await conversation()('kal baarish hogi')).state, 'error');
  });
});

describe('English mode', () => {
  test('sale, payment answer, spoken "yes" and balance question — all in English', async () => {
    const before = customerBalance('Yash');
    const stockBefore = oil().quantity;
    let pending = null;
    const say = async (text) => {
      const { body } = await call('POST', '/assistant/message', { text, pending, lang: 'en' });
      pending = body.data.pending;
      return body.data;
    };

    const first = await say('Sold 2 litres of mustard oil to Yash at 200 per litre');
    assert.equal(first.reply, 'How much did Yash pay? The total is ₹400.');
    assert.deepEqual(first.options.map((o) => o.label), ['Full ₹400', 'Nothing (credit)']);

    const preview = await say('nothing');
    assert.equal(preview.state, 'preview');
    assert.equal(preview.preview.outstandingAmount, 40000);

    const corrected = await say('not 2, 3');
    assert.equal(corrected.preview.items[0].quantity, 3);

    const confirm = await say('yes');
    assert.equal(confirm.state, 'confirm');
    const saved = await call('POST', '/sales', { ...confirm.commit.body, lang: 'en' });
    assert.equal(saved.status, 201);
    assert.equal(saved.body.data.reply, `Sale recorded. Yash owes ₹${((before + 60000) / 100).toLocaleString('en-IN')}.`);
    assert.equal(oil().quantity, stockBefore - 3);

    pending = null;
    const balance = await say('How much does Yash owe?');
    assert.equal(balance.reply, `Yash owes ₹${((before + 60000) / 100).toLocaleString('en-IN')}.`);
  });

  test('English payment and stock question', async () => {
    let pending = null;
    const say = async (text) => {
      const { body } = await call('POST', '/assistant/message', { text, pending, lang: 'en' });
      pending = body.data.pending;
      return body.data;
    };
    const payment = await say('Received 100 from Yash by UPI');
    assert.equal(payment.state, 'preview');
    assert.equal(payment.preview.amount, 10000);
    pending = null;
    const stock = await say('How much oil is left?');
    assert.equal(stock.reply, `You have ${oil().quantity} litres of Mustard Oil left.`);
  });
});
