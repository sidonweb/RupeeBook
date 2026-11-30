import * as accounting from '../services/accountingService.js';
import { validatePaymentInput, validateSaleInput } from '../validators/saleValidator.js';
import { getReplies } from '../assistant/replies.js';

// Preview never writes. It returns the server-calculated numbers plus a fresh
// requestId that the client sends back on confirm.
export function previewSale(req, res) {
  const preview = accounting.computeSale(validateSaleInput(req.body));
  res.json({ data: { preview, requestId: accounting.newRequestId() } });
}

export function recordSale(req, res) {
  const result = accounting.recordSale(validateSaleInput(req.body, { requireRequestId: true }));
  // `lang` only picks the language of the confirmation text.
  const reply = getReplies(req.body?.lang).saleRecorded(result);
  res.status(result.duplicate ? 200 : 201).json({ data: { ...result, reply } });
}

export function previewPayment(req, res) {
  const preview = accounting.computePayment(validatePaymentInput(req.body));
  res.json({ data: { preview, requestId: accounting.newRequestId() } });
}

export function recordPayment(req, res) {
  const result = accounting.recordPayment(validatePaymentInput(req.body, { requireRequestId: true }));
  const reply = getReplies(req.body?.lang).paymentRecorded(result);
  res.status(result.duplicate ? 200 : 201).json({ data: { ...result, reply } });
}
