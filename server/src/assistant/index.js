import db from '../database/connection.js';
import * as accounting from '../services/accountingService.js';
import { customerService } from '../services/partyService.js';
import { getProductById } from '../services/productService.js';
import { handleMessage } from './dialogue.js';

// Wires the dialogue to the database. The dialogue only reads through these
// functions, which keeps it testable and keeps every write in accountingService.
const deps = {
  loadCatalog() {
    return {
      customers: db.prepare('SELECT id, name FROM customers ORDER BY name').all(),
      products: db
        .prepare('SELECT id, name, unit, quantity, selling_price AS sellingPrice FROM products ORDER BY name')
        .all(),
    };
  },
  getCustomer: (id) => customerService.getById(id),
  getProduct: (id) => getProductById(id),
  priceSaleItems: accounting.priceSaleItems,
  computeSale: accounting.computeSale,
  computePayment: accounting.computePayment,
  newRequestId: accounting.newRequestId,
};

export function respondToMessage(message) {
  return handleMessage(message, deps);
}
