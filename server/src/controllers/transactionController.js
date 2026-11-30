import * as transactionService from '../services/transactionService.js';
import { validateTransactionQuery } from '../validators/transactionValidator.js';
import { parseId } from '../utils/validation.js';

export function listTransactions(req, res) {
  const query = validateTransactionQuery(req.query, transactionService.listTransactionTypes());
  res.json({ data: transactionService.listTransactions(query) });
}

export function getTransaction(req, res) {
  res.json({ data: transactionService.getTransactionById(parseId(req.params.id)) });
}
