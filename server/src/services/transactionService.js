import db from '../database/connection.js';
import AppError from '../utils/AppError.js';

const transactionSelect = `
  SELECT t.id, t.type,
         COALESCE(c.name, s.name) AS partyName,
         CASE WHEN t.customer_id IS NOT NULL THEN 'customer'
              WHEN t.supplier_id IS NOT NULL THEN 'supplier' END AS partyType,
         t.total_amount AS totalAmount, t.amount_received AS amountReceived,
         t.outstanding_amount AS outstandingAmount, t.payment_method AS paymentMethod,
         t.created_at AS createdAt,
         (SELECT COUNT(*) FROM transaction_items i WHERE i.transaction_id = t.id) AS itemCount
  FROM transactions t
  LEFT JOIN customers c ON c.id = t.customer_id
  LEFT JOIN suppliers s ON s.id = t.supplier_id
`;

export function listTransactionTypes() {
  return db.prepare('SELECT code FROM transaction_types').pluck().all();
}

export function listTransactions({ types = [], customerId, supplierId, productId, limit = 20, offset = 0 } = {}) {
  const conditions = [];
  const params = [];
  if (types.length > 0) {
    conditions.push(`t.type IN (${types.map(() => '?').join(', ')})`);
    params.push(...types);
  }
  if (customerId) {
    conditions.push('t.customer_id = ?');
    params.push(customerId);
  }
  if (supplierId) {
    conditions.push('t.supplier_id = ?');
    params.push(supplierId);
  }
  if (productId) {
    conditions.push('EXISTS (SELECT 1 FROM transaction_items i WHERE i.transaction_id = t.id AND i.product_id = ?)');
    params.push(productId);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // Fetch one extra row to know whether there is another page without a COUNT query.
  const rows = db
    .prepare(`${transactionSelect} ${where} ORDER BY t.created_at DESC, t.id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit + 1, offset);

  return { items: rows.slice(0, limit), hasMore: rows.length > limit };
}

export function getTransactionById(id) {
  const transaction = db.prepare(`${transactionSelect} WHERE t.id = ?`).get(id);
  if (!transaction) throw AppError.notFound('Transaction not found');

  const items = db
    .prepare(`
      SELECT i.id, p.name AS productName, p.unit, i.quantity,
             i.unit_price AS unitPrice, i.line_total AS lineTotal
      FROM transaction_items i
      JOIN products p ON p.id = i.product_id
      WHERE i.transaction_id = ?
      ORDER BY i.id
    `)
    .all(id);

  return { ...transaction, items };
}
