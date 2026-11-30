import db from '../database/connection.js';
import AppError from '../utils/AppError.js';

// Customers and suppliers have the same shape and the same balance rules, just
// opposite money direction (see the *_balances views). Table names come from
// the two configs below, never from a request.
function createPartyService({ table, balanceView, notFoundMessage }) {
  const selectWithBalance = `
    SELECT p.id, p.name, p.phone, b.balance,
           p.created_at AS createdAt, p.updated_at AS updatedAt
    FROM ${table} p
    JOIN ${balanceView} b ON b.party_id = p.id
  `;

  return {
    list() {
      return db.prepare(`${selectWithBalance} ORDER BY b.balance > 0 DESC, p.name`).all();
    },

    getById(id) {
      const party = db.prepare(`${selectWithBalance} WHERE p.id = ?`).get(id);
      if (!party) throw AppError.notFound(notFoundMessage);
      return party;
    },

    getPendingSummary() {
      return db
        .prepare(`
          SELECT COALESCE(SUM(balance), 0) AS total, COUNT(*) AS partyCount
          FROM ${balanceView} WHERE balance > 0
        `)
        .get();
    },

    create({ name, phone }) {
      const { lastInsertRowid } = db
        .prepare(`INSERT INTO ${table} (name, phone) VALUES (?, ?)`)
        .run(name, phone);
      return this.getById(lastInsertRowid);
    },
  };
}

export const customerService = createPartyService({
  table: 'customers',
  balanceView: 'customer_balances',
  notFoundMessage: 'Customer not found',
});

export const supplierService = createPartyService({
  table: 'suppliers',
  balanceView: 'supplier_balances',
  notFoundMessage: 'Supplier not found',
});
