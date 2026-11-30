import { PAYMENT_METHODS } from './saleValidator.js';

// `pending` is the half-built entry the client echoes back each turn. It is
// untrusted (a stale tab, an edited sessionStorage), so keep only fields of the
// expected shape and drop the rest. The dialogue then simply re-asks for
// whatever went missing. Nothing here is trusted for money either: names and
// prices are reloaded from the database, and saving re-validates everything.

const INTENTS = new Set(['sale', 'payment']);
const AWAITING = new Set(['customer', 'product', 'quantity', 'price', 'priceMode', 'payment', 'method', 'confirm']);
const PRICE_MODES = new Set(['unit', 'total', 'ambiguous']);
const MATCH_STATUSES = new Set(['ambiguous', 'unknown']);

const isPositiveInt = (v) => Number.isInteger(v) && v > 0;
const isAmount = (v) => Number.isInteger(v) && v >= 0;
const isText = (v, max = 120) => typeof v === 'string' && v.trim() !== '' && v.length <= max;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function candidates(list) {
  return Array.isArray(list) ? list.filter((c) => isObject(c) && isPositiveInt(c.id) && isText(c.name)).slice(0, 5) : [];
}

function unresolved(slot) {
  if (!isText(slot.query) || !MATCH_STATUSES.has(slot.status)) return null;
  return { query: slot.query, status: slot.status, candidates: candidates(slot.candidates) };
}

function customer(slot) {
  if (!isObject(slot)) return null;
  if (isPositiveInt(slot.id)) return { id: slot.id };
  if (isText(slot.newName)) return { newName: slot.newName.trim() };
  if (slot.walkIn === true) return { walkIn: true };
  return unresolved(slot);
}

function product(slot) {
  if (!isObject(slot)) return null;
  if (isPositiveInt(slot.id)) return { id: slot.id };
  return unresolved(slot);
}

function payment(slot) {
  if (!isObject(slot)) return null;
  if (slot.full === true) return { full: true };
  if (isAmount(slot.amount)) return { amount: slot.amount };
  return null;
}

export function sanitizePending(pending) {
  if (!isObject(pending) || !INTENTS.has(pending.intent)) return null;
  const clean = {
    intent: pending.intent,
    awaiting: AWAITING.has(pending.awaiting) ? pending.awaiting : null,
    customer: customer(pending.customer),
    product: product(pending.product),
    quantity: typeof pending.quantity === 'number' && Number.isFinite(pending.quantity) ? pending.quantity : null,
    unitPrice: isAmount(pending.unitPrice) ? pending.unitPrice : null,
    priceAmount: isAmount(pending.priceAmount) ? pending.priceAmount : null,
    priceMode: PRICE_MODES.has(pending.priceMode) ? pending.priceMode : null,
    payment: payment(pending.payment),
    paymentMethod: PAYMENT_METHODS.includes(pending.paymentMethod) ? pending.paymentMethod : null,
  };
  if (typeof pending.requestId === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(pending.requestId)) {
    clean.requestId = pending.requestId;
  }
  return clean;
}
