import AppError from '../utils/AppError.js';

const MAX_PAGE_SIZE = 50;

function readInteger(value, { field, min, max, fallback }) {
  if (value === undefined || value === '') return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw AppError.badRequest('Some fields are invalid', { [field]: `must be a whole number from ${min} to ${max}` });
  }
  return number;
}

// ?type=payment_received,supplier_payment&customerId=3&limit=20&offset=40
export function validateTransactionQuery(query, knownTypes) {
  const types = query.type ? String(query.type).split(',').map((t) => t.trim()).filter(Boolean) : [];
  const unknown = types.filter((type) => !knownTypes.includes(type));
  if (unknown.length > 0) {
    throw AppError.badRequest('Some fields are invalid', { type: `unknown type: ${unknown.join(', ')}` });
  }

  const id = (field) => readInteger(query[field], { field, min: 1, max: Number.MAX_SAFE_INTEGER, fallback: undefined });

  return {
    types,
    customerId: id('customerId'),
    supplierId: id('supplierId'),
    productId: id('productId'),
    limit: readInteger(query.limit, { field: 'limit', min: 1, max: MAX_PAGE_SIZE, fallback: 20 }),
    offset: readInteger(query.offset, { field: 'offset', min: 0, max: Number.MAX_SAFE_INTEGER, fallback: 0 }),
  };
}
