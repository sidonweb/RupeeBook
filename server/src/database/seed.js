// Sample data for a neighbourhood kirana (general grocery) store. Amounts in paise.
// Names are "Hindi (English)" so voice matching works for "tel", "सरसों तेल" and
// "mustard oil" alike, and replies can use whichever half fits the language.
// `quantity` is the stock the shop ends up with after the history below.
const products = [
  // The demo voice flow sells this one: 100 litres in stock, ₹200 a litre.
  { name: 'Sarson Tel (Mustard Oil)', unit: 'litre', quantity: 100, sellingPrice: 20000 },
  { name: 'Basmati Chawal (Basmati Rice)', unit: 'kg', quantity: 150, sellingPrice: 9000 },
  { name: 'Atta (Wheat Flour)', unit: 'kg', quantity: 200, sellingPrice: 4000 },
  { name: 'Cheeni (Sugar)', unit: 'kg', quantity: 8, sellingPrice: 4500 },
  // Two dals, so "dal" on its own has to be clarified.
  { name: 'Toor Dal', unit: 'kg', quantity: 60, sellingPrice: 16000 },
  { name: 'Moong Dal', unit: 'kg', quantity: 25, sellingPrice: 12000 },
  { name: 'Namak (Salt)', unit: 'packet', quantity: 45, sellingPrice: 2800 },
  { name: 'Chai Patti (Tea Leaves)', unit: 'packet', quantity: 5, sellingPrice: 14000 },
  { name: 'Haldi (Turmeric)', unit: 'packet', quantity: 30, sellingPrice: 4500 },
  { name: 'Sabun (Soap)', unit: 'piece', quantity: 3, sellingPrice: 3500 },
  { name: 'Biscuit', unit: 'packet', quantity: 120, sellingPrice: 1000 },
  { name: 'Doodh (Milk)', unit: 'litre', quantity: 40, sellingPrice: 6000 },
  { name: 'Ande (Eggs)', unit: 'dozen', quantity: 4, sellingPrice: 8400 },
];

const customers = [
  { name: 'Yash', phone: '9876501234' },
  { name: 'Sharma Ji', phone: '9824012345' },
  // Two Guptas, so "Gupta ko…" has to be clarified.
  { name: 'Gupta Bhojanalaya', phone: '9925123456' },
  { name: 'Gupta Tiffin Service', phone: '9727612345' },
  { name: 'Meena Devi', phone: '9898234567' },
  { name: 'Lakshmi Canteen', phone: '9426345678' },
  { name: 'Patel Chai Stall', phone: '9033456789' },
  { name: 'Dinesh Bhai', phone: null },
];

const suppliers = [
  { name: 'Ramesh', phone: '9974012345' },
  { name: 'Agarwal Grain Mandi', phone: '9415012345' },
  { name: 'Krishna Oil Mill', phone: '9825098765' },
  { name: 'Shree Dairy', phone: '9443056789' },
  { name: 'Sai Distributors', phone: null },
];

// Sale lines use the product's selling price; purchase lines give the cost price.
// daysAgo/hour are shop (IST) time relative to when the seed runs.
const transactions = [
  {
    type: 'sale', customer: 'Sharma Ji', daysAgo: 6, hour: 11,
    items: [['Basmati Chawal (Basmati Rice)', 10], ['Atta (Wheat Flour)', 20]],
    received: 100000, paymentMethod: 'upi',
  },
  {
    type: 'purchase', supplier: 'Agarwal Grain Mandi', daysAgo: 5, hour: 16,
    items: [['Atta (Wheat Flour)', 100, 3200], ['Basmati Chawal (Basmati Rice)', 50, 7500]],
    received: 400000, paymentMethod: 'bank_transfer',
  },
  {
    type: 'purchase', supplier: 'Ramesh', daysAgo: 4, hour: 12,
    items: [['Sarson Tel (Mustard Oil)', 50, 15000]],
    received: 500000, paymentMethod: 'bank_transfer',
  },
  {
    type: 'sale', customer: 'Gupta Bhojanalaya', daysAgo: 4, hour: 15,
    items: [['Toor Dal', 10], ['Basmati Chawal (Basmati Rice)', 25]],
    received: 200000, paymentMethod: 'upi',
  },
  {
    type: 'sale', customer: 'Meena Devi', daysAgo: 3, hour: 12,
    items: [['Chai Patti (Tea Leaves)', 2], ['Cheeni (Sugar)', 5]],
    received: 0, paymentMethod: null,
  },
  {
    // Yash has bought before and paid in full, so starts at ₹0 outstanding.
    type: 'sale', customer: 'Yash', daysAgo: 3, hour: 16,
    items: [['Sarson Tel (Mustard Oil)', 10]],
    received: 200000, paymentMethod: 'cash',
  },
  {
    type: 'purchase', supplier: 'Krishna Oil Mill', daysAgo: 2, hour: 11,
    items: [['Sarson Tel (Mustard Oil)', 30, 15500]],
    received: 300000, paymentMethod: 'upi',
  },
  {
    type: 'payment_received', customer: 'Sharma Ji', daysAgo: 2, hour: 17,
    amount: 50000, paymentMethod: 'cash',
  },
  {
    type: 'supplier_payment', supplier: 'Agarwal Grain Mandi', daysAgo: 1, hour: 10,
    amount: 100000, paymentMethod: 'bank_transfer',
  },
  {
    type: 'sale', customer: 'Lakshmi Canteen', daysAgo: 1, hour: 13,
    items: [['Doodh (Milk)', 20], ['Ande (Eggs)', 5]],
    received: 100000, paymentMethod: 'upi',
  },
  {
    type: 'sale', customer: null, daysAgo: 0, hour: 10,
    items: [['Biscuit', 5], ['Sabun (Soap)', 2]],
    received: 12000, paymentMethod: 'cash',
  },
  {
    type: 'purchase', supplier: 'Shree Dairy', daysAgo: 0, hour: 11,
    items: [['Doodh (Milk)', 40, 5200]],
    received: 100000, paymentMethod: 'cash',
  },
  {
    type: 'sale', customer: 'Patel Chai Stall', daysAgo: 0, hour: 12,
    items: [['Doodh (Milk)', 10], ['Cheeni (Sugar)', 10], ['Chai Patti (Tea Leaves)', 3]],
    received: 100000, paymentMethod: 'upi',
  },
  {
    type: 'payment_received', customer: 'Meena Devi', daysAgo: 0, hour: 13,
    amount: 20000, paymentMethod: 'upi',
  },
];

const STOCK_DIRECTION = { sale: -1, purchase: 1 };
const IST_OFFSET_MS = 330 * 60 * 1000;

// Work in shifted "IST as UTC" time so daysAgo is counted in shop days,
// then shift back because the database stores UTC.
function timestamp(daysAgo, hourIst) {
  const shopTime = new Date(Date.now() + IST_OFFSET_MS);
  shopTime.setUTCDate(shopTime.getUTCDate() - daysAgo);
  shopTime.setUTCHours(hourIst, 0, 0, 0);
  // Seeding early in the morning would otherwise put today's entries in the future.
  const utc = new Date(Math.min(shopTime.getTime() - IST_OFFSET_MS, Date.now()));
  return utc.toISOString().slice(0, 19).replace('T', ' ');
}

// Opening stock = final stock minus everything the history adds back.
function openingQuantity(productName) {
  let net = 0;
  for (const entry of transactions) {
    for (const [name, quantity] of entry.items ?? []) {
      if (name === productName) net += STOCK_DIRECTION[entry.type] * quantity;
    }
  }
  return products.find((p) => p.name === productName).quantity - net;
}

function insertParties(db, table, parties) {
  const insert = db.prepare(`INSERT INTO ${table} (name, phone) VALUES (?, ?)`);
  return new Map(parties.map((p) => [p.name, Number(insert.run(p.name, p.phone).lastInsertRowid)]));
}

export function seedSampleData(db) {
  const insertProduct = db.prepare(
    'INSERT INTO products (name, unit, quantity, selling_price) VALUES (?, ?, ?, ?)',
  );
  const insertTransaction = db.prepare(`
    INSERT INTO transactions
      (type, customer_id, supplier_id, total_amount, amount_received, payment_method,
       outstanding_amount, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertItem = db.prepare(`
    INSERT INTO transaction_items (transaction_id, product_id, quantity, unit_price, line_total)
    VALUES (?, ?, ?, ?, ?)
  `);
  const adjustStock = db.prepare('UPDATE products SET quantity = quantity + ? WHERE id = ?');

  db.transaction(() => {
    const productsByName = new Map();
    for (const product of products) {
      const { lastInsertRowid } = insertProduct.run(
        product.name, product.unit, openingQuantity(product.name), product.sellingPrice,
      );
      productsByName.set(product.name, { ...product, id: Number(lastInsertRowid) });
    }

    const customerIds = insertParties(db, 'customers', customers);
    const supplierIds = insertParties(db, 'suppliers', suppliers);

    // Oldest first, so stock never dips below zero part-way through.
    const chronological = [...transactions].sort((a, b) => b.daysAgo - a.daysAgo || a.hour - b.hour);

    for (const entry of chronological) {
      const customerId = entry.customer ? customerIds.get(entry.customer) : null;
      const supplierId = entry.supplier ? supplierIds.get(entry.supplier) : null;
      const createdAt = timestamp(entry.daysAgo, entry.hour);

      if (!entry.items) {
        insertTransaction.run(
          entry.type, customerId, supplierId, entry.amount, entry.amount, entry.paymentMethod,
          0, createdAt, createdAt,
        );
        continue;
      }

      const lines = entry.items.map(([name, quantity, unitCost]) => {
        const product = productsByName.get(name);
        const unitPrice = unitCost ?? product.sellingPrice;
        return { product, quantity, unitPrice, lineTotal: Math.round(unitPrice * quantity) };
      });
      const total = lines.reduce((sum, line) => sum + line.lineTotal, 0);

      const { lastInsertRowid } = insertTransaction.run(
        entry.type, customerId, supplierId, total, entry.received, entry.paymentMethod,
        total - entry.received, createdAt, createdAt,
      );

      for (const line of lines) {
        insertItem.run(lastInsertRowid, line.product.id, line.quantity, line.unitPrice, line.lineTotal);
        adjustStock.run(STOCK_DIRECTION[entry.type] * line.quantity, line.product.id);
      }
    }
  })();
}
