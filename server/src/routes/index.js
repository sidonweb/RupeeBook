import { Router } from 'express';
import { checkHealth } from '../controllers/healthController.js';
import { showDashboard } from '../controllers/dashboardController.js';
import * as products from '../controllers/productController.js';
import * as transactions from '../controllers/transactionController.js';
import * as sales from '../controllers/saleController.js';
import { handleAssistantMessage } from '../controllers/assistantController.js';
import { createPartyController } from '../controllers/partyController.js';
import { customerService, supplierService } from '../services/partyService.js';

const router = Router();

router.get('/health', checkHealth);
router.get('/dashboard', showDashboard);

router.get('/products', products.listProducts);
router.post('/products', products.createProduct);
router.get('/products/:id', products.getProduct);

router.get('/transactions', transactions.listTransactions);
router.get('/transactions/:id', transactions.getTransaction);

// Voice and manual entry both end up here; see services/accountingService.js.
router.post('/sales/preview', sales.previewSale);
router.post('/sales', sales.recordSale);
router.post('/payments/preview', sales.previewPayment);
router.post('/payments', sales.recordPayment);

router.post('/assistant/message', handleAssistantMessage);

for (const [path, service] of [['/customers', customerService], ['/suppliers', supplierService]]) {
  const controller = createPartyController(service);
  router.get(path, controller.list);
  router.post(path, controller.create);
  router.get(`${path}/:id`, controller.show);
}

export default router;
