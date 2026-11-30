import db from '../database/connection.js';
import { getInventorySummary } from './productService.js';
import { customerService, supplierService } from './partyService.js';
import { listTransactions } from './transactionService.js';

// Timestamps are stored in UTC; "today" for the shop is the IST calendar day.
const IST_DAY = "date(created_at, '+5 hours', '+30 minutes')";
const IST_TODAY = "date('now', '+5 hours', '+30 minutes')";

// amount_received means "money that changed hands", so which way it went
// depends on the type: in for sales/payments received, out for purchases.
function getTodaySummary() {
  return db
    .prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'sale' THEN total_amount END), 0) AS salesTotal,
        COUNT(CASE WHEN type = 'sale' THEN 1 END) AS saleCount,
        COALESCE(SUM(CASE WHEN type = 'sale' THEN outstanding_amount END), 0) AS creditGiven,
        COALESCE(SUM(CASE WHEN type IN ('sale', 'payment_received') THEN amount_received END), 0) AS moneyIn,
        COALESCE(SUM(CASE WHEN type = 'purchase' THEN total_amount END), 0) AS purchasesTotal,
        COUNT(CASE WHEN type = 'purchase' THEN 1 END) AS purchaseCount,
        COALESCE(SUM(CASE WHEN type IN ('purchase', 'supplier_payment') THEN amount_received END), 0) AS moneyOut
      FROM transactions
      WHERE ${IST_DAY} = ${IST_TODAY}
    `)
    .get();
}

export function getDashboard() {
  return {
    today: getTodaySummary(),
    receivable: customerService.getPendingSummary(),
    payable: supplierService.getPendingSummary(),
    inventory: getInventorySummary(),
    recentTransactions: listTransactions({ limit: 5 }).items,
  };
}
