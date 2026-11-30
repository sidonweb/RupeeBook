import AppError from '../utils/AppError.js';

export const PAYMENT_METHODS = ['cash', 'upi', 'bank_transfer', 'cheque'];
const MAX_ITEMS = 20;
const MAX_QUANTITY = 1_000_000;
// ₹10 crore in paise; anything bigger is almost certainly a mis-heard number.
const MAX_AMOUNT = 10_000_000_000;

function isPositiveInt(value) {
  return Number.isInteger(value) && value > 0;
}

function isAmount(value) {
  return Number.isInteger(value) && value >= 0 && value <= MAX_AMOUNT;
}

function readRequestId(value, errors, required) {
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(value)) {
    errors.requestId = 'is required (8–64 letters, digits or dashes)';
    return undefined;
  }
  return value;
}

function readPaymentMethod(value, errors) {
  if (value === undefined || value === null || value === '') return null;
  if (!PAYMENT_METHODS.includes(value)) {
    errors.paymentMethod = `must be one of ${PAYMENT_METHODS.join(', ')}`;
    return undefined;
  }
  return value;
}

// Customer is { id } for an existing one, { newName } to create it with the
// sale, or null for a walk-in (only allowed when paid in full).
function readCustomer(value, errors) {
  if (value === undefined || value === null) return null;
  if (isPositiveInt(value.id)) return { id: value.id };
  if (typeof value.newName === 'string' && value.newName.trim() && value.newName.trim().length <= 120) {
    return { newName: value.newName.trim() };
  }
  errors.customer = 'must be { id } or { newName }';
  return undefined;
}

function readItems(value, errors) {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_ITEMS) {
    errors.items = `must list 1 to ${MAX_ITEMS} products`;
    return undefined;
  }
  const seen = new Set();
  const items = value.map((item, index) => {
    const quantity = item?.quantity;
    if (!isPositiveInt(item?.productId)) errors[`items.${index}.productId`] = 'is required';
    if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0 || quantity > MAX_QUANTITY) {
      errors[`items.${index}.quantity`] = 'must be more than zero';
    }
    if (!isAmount(item?.unitPrice)) errors[`items.${index}.unitPrice`] = 'must be whole paise, zero or more';
    if (seen.has(item?.productId)) errors[`items.${index}.productId`] = 'is listed twice';
    seen.add(item?.productId);
    return { productId: item?.productId, quantity, unitPrice: item?.unitPrice };
  });
  return items;
}

function assertValid(errors) {
  if (Object.keys(errors).length > 0) throw AppError.badRequest('Some fields are invalid', errors);
}

// Shape checks only. Business rules (stock, payment vs total) live in accountingService.
// Totals are never read from the client.
export function validateSaleInput(body, { requireRequestId = false } = {}) {
  const errors = {};
  const source = body ?? {};
  const sale = {
    customer: readCustomer(source.customer, errors),
    items: readItems(source.items, errors),
    amountReceived: source.amountReceived,
    paymentMethod: readPaymentMethod(source.paymentMethod, errors),
    requestId: readRequestId(source.requestId, errors, requireRequestId),
  };
  if (!isAmount(source.amountReceived)) errors.amountReceived = 'must be whole paise, zero or more';
  assertValid(errors);
  return sale;
}

export function validatePaymentInput(body, { requireRequestId = false } = {}) {
  const errors = {};
  const source = body ?? {};
  if (!isPositiveInt(source.customerId)) errors.customerId = 'is required';
  if (!isAmount(source.amount) || source.amount === 0) errors.amount = 'must be more than zero (paise)';
  const payment = {
    customerId: source.customerId,
    amount: source.amount,
    paymentMethod: readPaymentMethod(source.paymentMethod, errors),
    requestId: readRequestId(source.requestId, errors, requireRequestId),
  };
  if (!payment.paymentMethod && !errors.paymentMethod) errors.paymentMethod = 'is required';
  assertValid(errors);
  return payment;
}
