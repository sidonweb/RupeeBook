-- Adds suppliers, purchase and supplier-payment types, and transactions.supplier_id.
-- transactions has to be rebuilt because its udhaar CHECK only allowed a customer,
-- and SQLite can't alter a CHECK in place. The runner turns foreign keys off
-- around migrations and runs foreign_key_check afterwards.

CREATE TABLE suppliers (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL CHECK (length(trim(name)) > 0),
  phone      TEXT CHECK (phone IS NULL OR length(phone) = 10 AND phone NOT GLOB '*[^0-9]*'),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX idx_suppliers_phone ON suppliers (phone) WHERE phone IS NOT NULL;

CREATE TRIGGER trg_suppliers_updated_at AFTER UPDATE ON suppliers
BEGIN
  UPDATE suppliers SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

INSERT OR IGNORE INTO transaction_types (code, label) VALUES
  ('purchase', 'Purchase'),
  ('supplier_payment', 'Payment to supplier');

-- The view references transactions; renaming a table under a view that points
-- at a missing table fails, so drop it first and recreate below.
DROP VIEW IF EXISTS customer_balances;

-- amount_received keeps its name: it is the money that changed hands at the time
-- of the entry. For a purchase that is what the shop paid the supplier.
CREATE TABLE transactions_new (
  id                 INTEGER PRIMARY KEY,
  type               TEXT    NOT NULL REFERENCES transaction_types (code),
  customer_id        INTEGER REFERENCES customers (id) ON DELETE RESTRICT,
  supplier_id        INTEGER REFERENCES suppliers (id) ON DELETE RESTRICT,
  total_amount       INTEGER NOT NULL CHECK (total_amount >= 0),
  amount_received    INTEGER NOT NULL DEFAULT 0 CHECK (amount_received >= 0),
  payment_method     TEXT    CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'cheque')),
  outstanding_amount INTEGER NOT NULL DEFAULT 0,
  created_at         TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CHECK (amount_received <= total_amount),
  CHECK (outstanding_amount = total_amount - amount_received),
  CHECK (amount_received = 0 OR payment_method IS NOT NULL),
  CHECK (customer_id IS NULL OR supplier_id IS NULL),
  -- Credit either way needs a known party.
  CHECK (outstanding_amount = 0 OR customer_id IS NOT NULL OR supplier_id IS NOT NULL)
);

INSERT INTO transactions_new
  (id, type, customer_id, total_amount, amount_received, payment_method, outstanding_amount, created_at, updated_at)
SELECT
  id, type, customer_id, total_amount, amount_received, payment_method, outstanding_amount, created_at, updated_at
FROM transactions;

DROP TABLE transactions;
ALTER TABLE transactions_new RENAME TO transactions;

CREATE INDEX idx_transactions_customer ON transactions (customer_id);
CREATE INDEX idx_transactions_supplier ON transactions (supplier_id);
CREATE INDEX idx_transactions_created_at ON transactions (created_at);

CREATE TRIGGER trg_transactions_updated_at AFTER UPDATE ON transactions
BEGIN
  UPDATE transactions SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Positive = the customer owes the shop.
CREATE VIEW customer_balances AS
SELECT
  c.id AS party_id,
  COALESCE(SUM(
    CASE t.type
      WHEN 'sale' THEN t.outstanding_amount
      WHEN 'payment_received' THEN -t.total_amount
      ELSE 0
    END
  ), 0) AS balance
FROM customers c
LEFT JOIN transactions t ON t.customer_id = c.id
GROUP BY c.id;

-- Positive = the shop owes the supplier.
CREATE VIEW supplier_balances AS
SELECT
  s.id AS party_id,
  COALESCE(SUM(
    CASE t.type
      WHEN 'purchase' THEN t.outstanding_amount
      WHEN 'supplier_payment' THEN -t.total_amount
      ELSE 0
    END
  ), 0) AS balance
FROM suppliers s
LEFT JOIN transactions t ON t.supplier_id = s.id
GROUP BY s.id;
