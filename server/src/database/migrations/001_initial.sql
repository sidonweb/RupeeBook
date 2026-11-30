-- Original schema. IF NOT EXISTS stays because databases created before the
-- migration runner already have these tables at user_version 0.

-- All money columns hold integer paise (₹1 = 100). Floats drift on repeated
-- additions, and a ledger has to add up to the paisa.
-- Timestamps are UTC text (YYYY-MM-DD HH:MM:SS). Convert to IST when grouping by day.

CREATE TABLE IF NOT EXISTS products (
  id            INTEGER PRIMARY KEY,
  name          TEXT    NOT NULL COLLATE NOCASE UNIQUE CHECK (length(trim(name)) > 0),
  unit          TEXT    NOT NULL CHECK (length(trim(unit)) > 0),
  -- REAL because some stock is sold by the metre (blouse fabric, running material).
  quantity      REAL    NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  selling_price INTEGER NOT NULL CHECK (selling_price >= 0),
  created_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customers (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL CHECK (length(trim(name)) > 0),
  phone      TEXT CHECK (phone IS NULL OR length(phone) = 10 AND phone NOT GLOB '*[^0-9]*'),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_phone ON customers (phone) WHERE phone IS NOT NULL;

-- A lookup table rather than a CHECK list: SQLite can't alter a CHECK constraint
-- without rebuilding the table, but a new type here is just an INSERT.
CREATE TABLE IF NOT EXISTS transaction_types (
  code  TEXT PRIMARY KEY,
  label TEXT NOT NULL
);

INSERT OR IGNORE INTO transaction_types (code, label) VALUES
  ('sale', 'Sale'),
  ('payment_received', 'Payment received');

CREATE TABLE IF NOT EXISTS transactions (
  id                 INTEGER PRIMARY KEY,
  type               TEXT    NOT NULL REFERENCES transaction_types (code),
  customer_id        INTEGER REFERENCES customers (id) ON DELETE RESTRICT,
  total_amount       INTEGER NOT NULL CHECK (total_amount >= 0),
  amount_received    INTEGER NOT NULL DEFAULT 0 CHECK (amount_received >= 0),
  payment_method     TEXT    CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'cheque')),
  outstanding_amount INTEGER NOT NULL DEFAULT 0,
  created_at         TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CHECK (amount_received <= total_amount),
  CHECK (outstanding_amount = total_amount - amount_received),
  CHECK (amount_received = 0 OR payment_method IS NOT NULL),
  -- Udhaar is only possible against a known customer.
  CHECK (outstanding_amount = 0 OR customer_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_transactions_customer ON transactions (customer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions (created_at);

CREATE TABLE IF NOT EXISTS transaction_items (
  id             INTEGER PRIMARY KEY,
  transaction_id INTEGER NOT NULL REFERENCES transactions (id) ON DELETE CASCADE,
  product_id     INTEGER NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
  quantity       REAL    NOT NULL CHECK (quantity > 0),
  unit_price     INTEGER NOT NULL CHECK (unit_price >= 0),
  line_total     INTEGER NOT NULL CHECK (line_total >= 0)
);

CREATE INDEX IF NOT EXISTS idx_transaction_items_transaction ON transaction_items (transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_product ON transaction_items (product_id);

-- A customer's balance is what they still owe: unpaid parts of sales minus
-- separate payments made later. Keep this the single place that defines it.
CREATE VIEW IF NOT EXISTS customer_balances AS
SELECT
  c.id AS customer_id,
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

CREATE TRIGGER IF NOT EXISTS trg_products_updated_at AFTER UPDATE ON products
BEGIN
  UPDATE products SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_customers_updated_at AFTER UPDATE ON customers
BEGIN
  UPDATE customers SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_transactions_updated_at AFTER UPDATE ON transactions
BEGIN
  UPDATE transactions SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
