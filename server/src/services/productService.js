import db from '../database/connection.js';
import AppError from '../utils/AppError.js';

// The client reads isLowStock from the API, so this is the only place it lives.
const LOW_STOCK_THRESHOLD = 10;

const productColumns = `
  id, name, unit, quantity, selling_price AS sellingPrice,
  quantity <= ${LOW_STOCK_THRESHOLD} AS isLowStock,
  created_at AS createdAt, updated_at AS updatedAt
`;

// SQLite has no boolean type; the comparison comes back as 0/1.
function toProduct(row) {
  return row && { ...row, isLowStock: row.isLowStock === 1 };
}

export function listProducts() {
  return db.prepare(`SELECT ${productColumns} FROM products ORDER BY name`).all().map(toProduct);
}

export function getProductById(id) {
  const product = toProduct(db.prepare(`SELECT ${productColumns} FROM products WHERE id = ?`).get(id));
  if (!product) throw AppError.notFound('Product not found');
  return product;
}

export function getInventorySummary() {
  return db
    .prepare(`
      SELECT
        COUNT(*) AS productCount,
        COUNT(CASE WHEN quantity > 0 THEN 1 END) AS inStockCount,
        COUNT(CASE WHEN quantity <= ? THEN 1 END) AS lowStockCount,
        COALESCE(SUM(CAST(ROUND(quantity * selling_price) AS INTEGER)), 0) AS stockValue
      FROM products
    `)
    .get(LOW_STOCK_THRESHOLD);
}

export function createProduct({ name, unit, quantity, sellingPrice }) {
  const { lastInsertRowid } = db
    .prepare('INSERT INTO products (name, unit, quantity, selling_price) VALUES (?, ?, ?, ?)')
    .run(name, unit, quantity, sellingPrice);
  return getProductById(lastInsertRowid);
}
