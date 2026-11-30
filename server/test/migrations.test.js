import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { runMigrations } from '../src/database/migrate.js';

// A real database created before the migration runner existed (user_version 0).
const fixture = new URL('./fixtures/pre-migration-v0.db', import.meta.url);

test('upgrading a pre-migration database keeps every record', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rupeebook-'));
  const file = path.join(dir, 'upgrade.db');
  fs.copyFileSync(fixture, file);
  const db = new Database(file);
  db.pragma('foreign_keys = ON');

  const count = (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
  const before = Object.fromEntries(
    ['products', 'customers', 'transactions', 'transaction_items'].map((t) => [t, count(t)]),
  );
  const balancesBefore = db.prepare('SELECT customer_id, balance FROM customer_balances ORDER BY 1').all();

  const applied = runMigrations(db);

  assert.deepEqual(applied, ['001_initial.sql', '002_suppliers_and_purchases.sql', '003_transaction_request_ids.sql']);
  for (const [table, n] of Object.entries(before)) assert.equal(count(table), n, table);
  assert.deepEqual(
    db.prepare('SELECT party_id AS customer_id, balance FROM customer_balances ORDER BY 1').all(),
    balancesBefore,
  );
  assert.equal(db.pragma('foreign_key_check').length, 0);
  assert.equal(db.pragma('foreign_keys', { simple: true }), 1);

  // The rebuilt table accepts supplier credit, which the old CHECK rejected.
  const supplierId = db.prepare("INSERT INTO suppliers (name) VALUES ('Test Mill')").run().lastInsertRowid;
  db.prepare(`
    INSERT INTO transactions (type, supplier_id, total_amount, amount_received, payment_method, outstanding_amount)
    VALUES ('purchase', ?, 5000, 1000, 'cash', 4000)
  `).run(supplierId);
  assert.equal(db.prepare('SELECT balance FROM supplier_balances WHERE party_id = ?').get(supplierId).balance, 4000);

  assert.deepEqual(runMigrations(db), [], 'second run is a no-op');
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
