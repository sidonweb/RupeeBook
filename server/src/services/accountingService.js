import crypto from 'node:crypto';
import db from '../database/connection.js';
import AppError from '../utils/AppError.js';
import { getTransactionById } from './transactionService.js';

// The one place sales and payments are priced, checked and written. Voice entry,
// manual entry and their previews all go through here, and nothing the client
// calculated is trusted: totals, outstanding and balances are worked out below.

// Counted units can't be fractional; kg, litre and metre can.
const WHOLE_UNITS = new Set(['piece', 'packet', 'dozen', 'set', 'box']);

function fail(status, code, message, details) {
  throw new AppError(status, message, details, code);
}

export function newRequestId() {
  return crypto.randomUUID();
}

function customerWithBalance(id) {
  return db
    .prepare(`
      SELECT c.id, c.name, c.phone, b.balance
      FROM customers c JOIN customer_balances b ON b.party_id = c.id
      WHERE c.id = ?
    `)
    .get(id);
}

function resolveSaleCustomer(customer) {
  if (!customer) return null;
  if (customer.newName) {
    return { id: null, name: customer.newName, isNew: true, balanceBefore: 0 };
  }
  const row = customerWithBalance(customer.id);
  if (!row) fail(404, 'CUSTOMER_NOT_FOUND', 'Customer not found', { customerId: customer.id });
  return { id: row.id, name: row.name, isNew: false, balanceBefore: row.balance };
}

function priceLine(item) {
  const product = db
    .prepare('SELECT id, name, unit, quantity, selling_price AS sellingPrice FROM products WHERE id = ?')
    .get(item.productId);
  if (!product) fail(404, 'PRODUCT_NOT_FOUND', 'Product not found', { productId: item.productId });

  if (WHOLE_UNITS.has(product.unit) && !Number.isInteger(item.quantity)) {
    fail(400, 'INVALID_QUANTITY', `${product.name} is counted in whole ${product.unit}s`, {
      productId: product.id,
      quantity: item.quantity,
    });
  }
  if (item.quantity > product.quantity) {
    fail(409, 'INSUFFICIENT_STOCK', `Only ${product.quantity} ${product.unit} of ${product.name} in stock`, {
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      available: product.quantity,
      requested: item.quantity,
    });
  }

  return {
    productId: product.id,
    productName: product.name,
    unit: product.unit,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    listPrice: product.sellingPrice,
    lineTotal: Math.round(item.quantity * item.unitPrice),
    stockBefore: product.quantity,
    stockAfter: product.quantity - item.quantity,
  };
}

// Prices the lines and checks stock, without any payment rules. The voice
// assistant uses this to say the total before asking how much was paid.
export function priceSaleItems(items) {
  const lines = items.map(priceLine);
  return { lines, totalAmount: lines.reduce((sum, line) => sum + line.lineTotal, 0) };
}

export function computeSale({ customer, items, amountReceived, paymentMethod }) {
  const resolvedCustomer = resolveSaleCustomer(customer);
  const { lines, totalAmount } = priceSaleItems(items);

  if (amountReceived > totalAmount) {
    fail(400, 'PAYMENT_EXCEEDS_TOTAL', 'Amount received is more than the sale total', { totalAmount, amountReceived });
  }
  if (amountReceived > 0 && !paymentMethod) {
    fail(400, 'PAYMENT_METHOD_REQUIRED', 'Say how the payment was made', { amountReceived });
  }
  const outstandingAmount = totalAmount - amountReceived;
  if (outstandingAmount > 0 && !resolvedCustomer) {
    fail(400, 'CREDIT_NEEDS_CUSTOMER', 'A sale on credit needs a customer', { outstandingAmount });
  }

  return {
    type: 'sale',
    customer: resolvedCustomer,
    items: lines,
    totalAmount,
    amountReceived,
    paymentMethod: amountReceived > 0 ? paymentMethod : null,
    outstandingAmount,
    balanceAfter: resolvedCustomer ? resolvedCustomer.balanceBefore + outstandingAmount : null,
  };
}

function findByRequestId(requestId) {
  return db.prepare('SELECT id, customer_id AS customerId FROM transactions WHERE request_id = ?').get(requestId);
}

function savedResult(transactionId, customerId, duplicate) {
  return {
    duplicate,
    transaction: getTransactionById(transactionId),
    customerBalance: customerId ? customerWithBalance(customerId).balance : null,
  };
}

export function recordSale(input) {
  const save = db.transaction(() => {
    const existing = findByRequestId(input.requestId);
    if (existing) return savedResult(existing.id, existing.customerId, true);

    // Recomputed inside the transaction so stock and balances are read fresh.
    const sale = computeSale(input);

    let customerId = sale.customer?.id ?? null;
    if (sale.customer?.isNew) {
      customerId = Number(db.prepare('INSERT INTO customers (name) VALUES (?)').run(sale.customer.name).lastInsertRowid);
    }

    const transactionId = Number(
      db
        .prepare(`
          INSERT INTO transactions
            (type, customer_id, total_amount, amount_received, payment_method, outstanding_amount, request_id)
          VALUES ('sale', ?, ?, ?, ?, ?, ?)
        `)
        .run(customerId, sale.totalAmount, sale.amountReceived, sale.paymentMethod, sale.outstandingAmount, input.requestId)
        .lastInsertRowid,
    );

    const insertItem = db.prepare(`
      INSERT INTO transaction_items (transaction_id, product_id, quantity, unit_price, line_total)
      VALUES (?, ?, ?, ?, ?)
    `);
    // The quantity guard makes the stock check and the decrement one atomic step.
    const reduceStock = db.prepare('UPDATE products SET quantity = quantity - ? WHERE id = ? AND quantity >= ?');

    for (const line of sale.items) {
      insertItem.run(transactionId, line.productId, line.quantity, line.unitPrice, line.lineTotal);
      if (reduceStock.run(line.quantity, line.productId, line.quantity).changes !== 1) {
        fail(409, 'INSUFFICIENT_STOCK', `Not enough ${line.productName} in stock`, { productId: line.productId });
      }
    }

    return savedResult(transactionId, customerId, false);
  });

  return save();
}

export function computePayment({ customerId, amount, paymentMethod }) {
  const customer = customerWithBalance(customerId);
  if (!customer) fail(404, 'CUSTOMER_NOT_FOUND', 'Customer not found', { customerId });
  if (customer.balance <= 0) {
    fail(400, 'NOTHING_DUE', `${customer.name} has nothing outstanding`, { balance: customer.balance });
  }
  // Advances aren't supported yet, and a payment bigger than the balance is far
  // more likely a mis-heard number than a real advance.
  if (amount > customer.balance) {
    fail(400, 'PAYMENT_EXCEEDS_BALANCE', 'Payment is more than the outstanding balance', {
      balance: customer.balance,
      amount,
    });
  }

  return {
    type: 'payment_received',
    customer: { id: customer.id, name: customer.name, balanceBefore: customer.balance },
    amount,
    paymentMethod,
    balanceAfter: customer.balance - amount,
  };
}

export function recordPayment(input) {
  const save = db.transaction(() => {
    const existing = findByRequestId(input.requestId);
    if (existing) return savedResult(existing.id, existing.customerId, true);

    const payment = computePayment(input);
    const transactionId = Number(
      db
        .prepare(`
          INSERT INTO transactions
            (type, customer_id, total_amount, amount_received, payment_method, outstanding_amount, request_id)
          VALUES ('payment_received', ?, ?, ?, ?, 0, ?)
        `)
        .run(payment.customer.id, payment.amount, payment.amount, payment.paymentMethod, input.requestId)
        .lastInsertRowid,
    );
    return savedResult(transactionId, payment.customer.id, false);
  });

  return save();
}
