import { parseSpecial, parseUtterance } from './ruleParser.js';
import { matchName } from './matcher.js';
import { getReplies } from './replies.js';
import { PAYMENT_METHODS } from '../validators/saleValidator.js';

// One turn of the conversation. Stateless: the client sends back `pending` (the
// half-built entry) with every message, so a page refresh loses nothing and the
// server never holds sessions. Nothing here writes to the database — saving
// happens only when the client confirms via /api/sales or /api/payments.
//
// Response: { state, reply, pending, options, preview?, commit?, understood? }
//   state: clarification | preview | confirm | answer | cancelled | error

// Every function below gets `ctx`: the database helpers from index.js plus
// `ctx.t`, the reply texts in the shopkeeper's chosen language.

const methodOptions = (ctx) =>
  Object.entries(ctx.t.labels.methods).map(([method, label]) => ({ label, value: `#method:${method}` }));

function titleCase(words) {
  return words
    .map((word) => (/[a-z]/.test(word[0]) ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ');
}

function partyFromMatch({ words, match }) {
  if (match.status === 'resolved') return { id: match.record.id, name: match.record.name };
  return { query: titleCase(words), status: match.status, candidates: match.candidates ?? match.suggestions ?? [] };
}

function productFromMatch({ words, match }) {
  if (match.status === 'resolved') return { ...match.record };
  return { query: titleCase(words), status: match.status, candidates: match.candidates ?? match.suggestions ?? [] };
}

const isResolved = (slot) => slot && (slot.id || slot.newName || slot.walkIn);

// ---- Building the response ---------------------------------------------------

function understood(p, priced) {
  if (!p) return null;
  const name = (slot) => slot?.name ?? slot?.newName ?? slot?.query ?? null;
  if (p.intent === 'payment') {
    return {
      type: 'payment_received',
      customer: name(p.customer),
      amount: p.payment?.amount != null ? p.payment.amount / 100 : null,
      paymentMethod: p.paymentMethod ?? null,
    };
  }
  return {
    type: 'sale',
    customer: p.customer?.walkIn ? null : name(p.customer),
    walkIn: Boolean(p.customer?.walkIn),
    product: name(p.product),
    quantity: p.quantity ?? null,
    unitPrice: p.unitPrice != null ? p.unitPrice / 100 : null,
    totalAmount: priced ? priced.totalAmount / 100 : null,
    amountReceived: p.payment?.amount != null ? p.payment.amount / 100 : null,
    paymentMethod: p.paymentMethod ?? null,
  };
}

function ask(p, awaiting, reply, options = [], priced = null) {
  return { state: 'clarification', reply, pending: { ...p, awaiting }, options, understood: understood(p, priced) };
}

function finish(state, reply, pending = null) {
  return { state, reply, pending, options: [] };
}

// ---- Slot filling ------------------------------------------------------------

function askForUnresolvedCustomer(p, ctx, { allowNew }) {
  const slot = p.customer;
  const options = slot.candidates.map((c) => ({ label: c.name, value: `#customer:${c.id}` }));
  if (slot.status === 'ambiguous') return ask(p, 'customer', ctx.t.customerAmbiguous(slot.query), options);
  if (allowNew) options.push({ label: ctx.t.labels.newCustomer(slot.query), value: '#new-customer' });
  return ask(p, 'customer', ctx.t.customerUnknown(slot.query), options);
}

function advanceSale(p, ctx) {
  if (!p.customer) {
    return ask(p, 'customer', ctx.t.askCustomer(), [{ label: ctx.t.labels.walkIn, value: '#walk-in' }]);
  }
  if (!isResolved(p.customer)) return askForUnresolvedCustomer(p, ctx, { allowNew: true });

  if (!p.product) return ask(p, 'product', ctx.t.askProduct());
  if (!p.product.id) {
    const options = p.product.candidates.map((c) => ({ label: c.name, value: `#product:${c.id}` }));
    const reply = p.product.status === 'ambiguous' ? ctx.t.productAmbiguous(p.product.query) : ctx.t.productUnknown(p.product.query);
    return ask(p, 'product', reply, options);
  }

  if (p.quantity == null) return ask(p, 'quantity', ctx.t.askQuantity(p.product));
  if (!(p.quantity > 0)) return ask({ ...p, quantity: null }, 'quantity', ctx.t.invalidQuantity(p.product));

  if (p.priceMode === 'ambiguous') {
    if (p.quantity === 1) return advanceSale({ ...p, unitPrice: p.priceAmount, priceMode: 'unit' }, ctx);
    return ask(p, 'priceMode', ctx.t.askPriceMode(p.priceAmount, p.quantity, p.product), [
      { label: ctx.t.labels.perUnit(p.priceAmount, p.product), value: '#price-mode:unit' },
      { label: ctx.t.labels.forAll(p.priceAmount, p.quantity), value: '#price-mode:total' },
    ]);
  }
  if (p.priceMode === 'total' && p.unitPrice == null) {
    const unitPrice = p.priceAmount / p.quantity;
    if (!Number.isInteger(unitPrice)) {
      return ask({ ...p, priceAmount: null, priceMode: null }, 'price', ctx.t.priceNotDivisible(p.priceAmount, p.quantity));
    }
    return advanceSale({ ...p, unitPrice, priceMode: 'unit' }, ctx);
  }
  if (p.unitPrice == null) {
    return ask(p, 'price', ctx.t.askPrice(p.product), [
      { label: ctx.t.labels.listRate(p.product.sellingPrice), value: `#price:${p.product.sellingPrice}` },
    ]);
  }

  const items = [{ productId: p.product.id, quantity: p.quantity, unitPrice: p.unitPrice }];
  let priced;
  try {
    priced = ctx.priceSaleItems(items);
  } catch (error) {
    if (error.code === 'INSUFFICIENT_STOCK') {
      const { available } = error.details;
      const options = available > 0 ? [{ label: ctx.t.labels.allAvailable(available), value: `#quantity:${available}` }] : [];
      return ask({ ...p, quantity: null }, 'quantity', ctx.t.insufficientStock(error.details), options);
    }
    if (error.code === 'INVALID_QUANTITY') return ask({ ...p, quantity: null }, 'quantity', ctx.t.invalidQuantity(p.product));
    if (error.code === 'PRODUCT_NOT_FOUND') return ask({ ...p, product: null }, 'product', ctx.t.askProduct());
    throw error;
  }

  const customerName = p.customer.name ?? p.customer.newName ?? null;
  if (!p.payment) {
    const options = [{ label: ctx.t.labels.full(priced.totalAmount), value: '#payment:full' }];
    if (!p.customer.walkIn) options.push({ label: ctx.t.labels.nothing, value: '#payment:0' });
    return ask(p, 'payment', ctx.t.askPayment(customerName, priced.totalAmount), options, priced);
  }
  const amountReceived = p.payment.full ? priced.totalAmount : p.payment.amount;
  const resolvedPayment = { amount: amountReceived };
  if (amountReceived > 0 && !p.paymentMethod) {
    return ask({ ...p, payment: resolvedPayment }, 'method', ctx.t.askMethod(), methodOptions(ctx), priced);
  }

  const saleCustomer = p.customer.walkIn ? null : p.customer.id ? { id: p.customer.id } : { newName: p.customer.newName };
  const input = { customer: saleCustomer, items, amountReceived, paymentMethod: amountReceived > 0 ? p.paymentMethod : null };
  let preview;
  try {
    preview = ctx.computeSale(input);
  } catch (error) {
    if (error.code === 'PAYMENT_EXCEEDS_TOTAL') return ask({ ...p, payment: null }, 'payment', ctx.t.paymentExceedsTotal(priced.totalAmount), [], priced);
    if (error.code === 'CREDIT_NEEDS_CUSTOMER') return ask({ ...p, customer: null }, 'customer', ctx.t.creditNeedsCustomer(), [], priced);
    if (error.code === 'CUSTOMER_NOT_FOUND') return ask({ ...p, customer: null }, 'customer', ctx.t.askCustomer(), [], priced);
    throw error;
  }

  // Same key while the entry is unchanged, so a repeated "haan" can't save twice.
  const requestId = p.requestId ?? ctx.newRequestId();
  const next = { ...p, payment: resolvedPayment, awaiting: 'confirm', requestId };
  return {
    state: 'preview',
    reply: ctx.t.confirmSale(),
    pending: next,
    options: [],
    preview,
    commit: { endpoint: 'sales', body: { ...input, requestId } },
    understood: understood(next, priced),
  };
}

function advancePayment(p, ctx) {
  if (!p.customer) return ask(p, 'customer', ctx.t.askPaymentCustomer());
  if (!p.customer.id) return askForUnresolvedCustomer(p, ctx, { allowNew: false });

  const { balance, name } = ctx.getCustomer(p.customer.id);
  if (balance <= 0) return finish('error', ctx.t.nothingDue(name));

  if (!p.payment) {
    return ask(p, 'payment', ctx.t.askPaymentAmount(name), [{ label: ctx.t.labels.full(balance), value: '#payment:full' }]);
  }
  const amount = p.payment.full ? balance : p.payment.amount;
  if (!(amount > 0)) return ask({ ...p, payment: null }, 'payment', ctx.t.askPaymentAmount(name));
  if (!p.paymentMethod) return ask({ ...p, payment: { amount } }, 'method', ctx.t.askMethod(), methodOptions(ctx));

  const input = { customerId: p.customer.id, amount, paymentMethod: p.paymentMethod };
  let preview;
  try {
    preview = ctx.computePayment(input);
  } catch (error) {
    if (error.code === 'PAYMENT_EXCEEDS_BALANCE') {
      return ask({ ...p, payment: null }, 'payment', ctx.t.paymentExceedsBalance(name, error.details.balance), [
        { label: ctx.t.labels.full(error.details.balance), value: '#payment:full' },
      ]);
    }
    if (error.code === 'NOTHING_DUE') return finish('error', ctx.t.nothingDue(name));
    throw error;
  }

  const requestId = p.requestId ?? ctx.newRequestId();
  const next = { ...p, payment: { amount }, awaiting: 'confirm', requestId };
  return {
    state: 'preview',
    reply: ctx.t.confirmPayment(),
    pending: next,
    options: [],
    preview,
    commit: { endpoint: 'payments', body: { ...input, requestId } },
    understood: understood(next),
  };
}

function advance(p, ctx) {
  return p.intent === 'payment' ? advancePayment(p, ctx) : advanceSale(p, ctx);
}

// ---- Applying what was said -------------------------------------------------

function applyParsed(p, parsed, catalog) {
  const next = { ...p };
  let changed = false;
  const update = (fields) => {
    Object.assign(next, fields);
    changed = true;
  };
  const set = (key, value) => update({ [key]: value });

  if (parsed.correction) {
    const { from, to } = parsed.correction;
    let kind = parsed.correction.kind;
    if (!kind) {
      if (from === p.quantity) kind = 'quantity';
      else if (p.unitPrice != null && from * 100 === p.unitPrice) kind = 'price';
      else if (p.payment?.amount != null && from * 100 === p.payment.amount) kind = 'payment';
      else kind = 'quantity';
    } else if (kind === 'money') {
      kind = p.payment?.amount === from * 100 ? 'payment' : 'price';
    }
    if (kind === 'quantity') set('quantity', to);
    if (kind === 'price') update({ unitPrice: to * 100, priceAmount: null, priceMode: 'unit' });
    if (kind === 'payment') set('payment', { amount: to * 100 });
  }

  // One-word or number-only answers to the question we just asked.
  const firstNumber = parsed.bareNumbers[0];
  switch (p.awaiting) {
    case 'payment':
      if (parsed.signals.zero) set('payment', { amount: 0 });
      else if (parsed.payment) set('payment', parsed.payment);
      else if (parsed.signals.full) set('payment', { full: true });
      else if (parsed.price) set('payment', { amount: parsed.price.amount });
      else if (firstNumber != null) set('payment', { amount: Math.round(firstNumber * 100) });
      break;
    case 'quantity':
      if (parsed.quantity == null && firstNumber != null && !parsed.correction) set('quantity', firstNumber);
      break;
    case 'price':
      if (!parsed.price && firstNumber != null) update({ unitPrice: Math.round(firstNumber * 100), priceMode: 'unit' });
      if (parsed.price) {
        const mode = parsed.price.mode === 'total' ? 'total' : 'unit';
        update({ priceAmount: parsed.price.amount, priceMode: mode, unitPrice: mode === 'unit' ? parsed.price.amount : null });
      }
      break;
    case 'priceMode':
      if (parsed.signals.total) update({ priceMode: 'total', unitPrice: null });
      else if (parsed.signals.perUnit) update({ priceMode: 'unit', unitPrice: p.priceAmount });
      break;
    case 'customer':
      if (!parsed.customer && parsed.looseWords.length > 0) {
        set('customer', partyFromMatch({ words: parsed.looseWords, match: matchName(parsed.looseWords, catalog.customers) }));
      }
      break;
    case 'product':
      if (!parsed.product && parsed.looseWords.length > 0) {
        set('product', productFromMatch({ words: parsed.looseWords, match: matchName(parsed.looseWords, catalog.products) }));
      }
      break;
    default:
  }

  // Anything else said explicitly overrides what we had ("Sharma ko", "250 per litre").
  if (parsed.customer) set('customer', partyFromMatch(parsed.customer));
  if (parsed.product && parsed.product.match.record?.id !== p.product?.id) set('product', productFromMatch(parsed.product));
  if (parsed.unknownProductWords && next.intent === 'sale') {
    set('product', { query: titleCase(parsed.unknownProductWords.words), status: 'unknown', candidates: [] });
  }
  if (parsed.quantity != null && !parsed.correction) set('quantity', parsed.quantity);
  if (parsed.price && p.awaiting !== 'price' && p.awaiting !== 'payment') {
    update({
      priceAmount: parsed.price.amount,
      priceMode: parsed.price.mode,
      unitPrice: parsed.price.mode === 'unit' ? parsed.price.amount : null,
    });
  }
  if (parsed.payment && p.awaiting !== 'payment') set('payment', parsed.payment);
  if (parsed.paymentMethod) set('paymentMethod', parsed.paymentMethod);

  return { next, changed };
}

// Quick-reply tokens arrive as text from the client, so check them like any input.
const isWholeAmount = (value) => /^\d{1,12}$/.test(value ?? '');

function applySpecial(p, special, catalog) {
  const next = { ...p };
  const { kind, value } = special;
  switch (kind) {
    case 'customer': {
      const record = catalog.customers.find((c) => c.id === Number(value));
      if (record) next.customer = { id: record.id, name: record.name };
      break;
    }
    case 'new-customer':
      if (p.customer?.query) next.customer = { newName: p.customer.query };
      break;
    case 'walk-in':
      next.customer = { walkIn: true };
      break;
    case 'product': {
      const record = catalog.products.find((c) => c.id === Number(value));
      if (record) next.product = { ...record };
      break;
    }
    case 'quantity':
      if (Number(value) > 0) next.quantity = Number(value);
      break;
    case 'price':
      if (isWholeAmount(value)) Object.assign(next, { unitPrice: Number(value), priceMode: 'unit', priceAmount: null });
      break;
    case 'price-mode':
      Object.assign(next, value === 'total' ? { priceMode: 'total', unitPrice: null } : { priceMode: 'unit', unitPrice: p.priceAmount });
      break;
    case 'payment':
      if (value === 'full') next.payment = { full: true };
      else if (isWholeAmount(value)) next.payment = { amount: Number(value) };
      break;
    case 'method':
      if (PAYMENT_METHODS.includes(value)) next.paymentMethod = value;
      break;
    default:
  }
  return next;
}

function startFrom(parsed) {
  const p = { intent: parsed.intent, awaiting: null };
  if (parsed.customer) p.customer = partyFromMatch(parsed.customer);
  if (parsed.intent === 'sale') {
    if (parsed.product) p.product = productFromMatch(parsed.product);
    else if (parsed.unknownProductWords) p.product = { query: titleCase(parsed.unknownProductWords.words), status: 'unknown', candidates: [] };
    p.quantity = parsed.quantity;
    if (parsed.price) {
      Object.assign(p, {
        priceAmount: parsed.price.amount,
        priceMode: parsed.price.mode,
        unitPrice: parsed.price.mode === 'unit' ? parsed.price.amount : null,
      });
    }
  }
  if (parsed.payment) p.payment = parsed.payment;
  else if (parsed.signals.zero && parsed.intent === 'sale') p.payment = { amount: 0 };
  if (parsed.paymentMethod) p.paymentMethod = parsed.paymentMethod;
  return p;
}

// ---- Questions about the books -----------------------------------------------

function answerQuery(query, pending, ctx) {
  let answer;
  let options = [];
  if (query.type === 'balance') {
    const match = query.match;
    if (!match) answer = ctx.t.askBalanceCustomer();
    else if (match.status === 'resolved') {
      const { name, balance } = ctx.getCustomer(match.record.id);
      answer = ctx.t.balanceAnswer(name, balance);
    } else if (match.status === 'ambiguous') {
      answer = ctx.t.customerAmbiguous(titleCase(query.partyWords));
      options = match.candidates.map((c) => ({ label: c.name, value: `#balance:${c.id}` }));
    } else {
      answer = ctx.t.customerNotFound(titleCase(query.partyWords));
    }
  } else {
    const product = query.product;
    if (!product) answer = ctx.t.askStockProduct();
    else if (product.match.status === 'resolved') answer = ctx.t.stockAnswer(ctx.getProduct(product.match.record.id));
    else if (product.match.status === 'ambiguous') {
      answer = ctx.t.productAmbiguous(titleCase(product.words));
      options = product.match.candidates.map((c) => ({ label: c.name, value: `#stock:${c.id}` }));
    } else answer = ctx.t.productUnknown(titleCase(product.words));
  }
  return answerKeepingPending(answer, options, pending, ctx);
}

// A question mid-entry is answered, then the entry picks up where it was.
function answerKeepingPending(answer, options, pending, ctx) {
  if (!pending) return { state: 'answer', reply: answer, pending: null, options };
  const resumed = advance(pending, ctx);
  return { ...resumed, reply: `${answer} ${resumed.reply}`, options: options.length > 0 ? options : resumed.options };
}

// ---- Entry point ---------------------------------------------------------------

// Names, units and list prices always come from the database, never from what
// the client echoed back; a record deleted since the last turn is asked for again.
function withFreshRecords(p, catalog) {
  if (!p) return p;
  const next = { ...p };
  if (p.customer?.id) {
    const record = catalog.customers.find((c) => c.id === p.customer.id);
    next.customer = record ? { id: record.id, name: record.name } : null;
  }
  if (p.product?.id) {
    const record = catalog.products.find((c) => c.id === p.product.id);
    next.product = record ? { ...record } : null;
  }
  return next;
}

export function handleMessage({ text, pending: incoming, edit, lang }, services) {
  const ctx = { ...services, t: getReplies(lang) };
  const catalog = ctx.loadCatalog();
  const pending = withFreshRecords(incoming, catalog);

  if (edit) return advance(pendingFromSaleInput(edit, catalog), ctx);

  const trimmed = (text ?? '').trim();
  if (!trimmed) return finish('error', ctx.t.emptyInput(), pending ?? null);

  const special = trimmed.startsWith('#') ? parseSpecial(trimmed) : null;
  if (special) {
    if (special.kind === 'cancel') return pending ? finish('cancelled', ctx.t.cancelled()) : finish('answer', ctx.t.nothingPending());
    if (special.kind === 'confirm') return pending?.awaiting === 'confirm' ? { ...advance(pending, ctx), state: 'confirm' } : finish('answer', ctx.t.nothingPending());
    if (special.kind === 'balance') {
      const { name, balance } = ctx.getCustomer(Number(special.value));
      return answerKeepingPending(ctx.t.balanceAnswer(name, balance), [], pending, ctx);
    }
    if (special.kind === 'stock') return answerKeepingPending(ctx.t.stockAnswer(ctx.getProduct(Number(special.value))), [], pending, ctx);
    if (!pending) return finish('answer', ctx.t.nothingPending());
    // Any change makes it a different entry, so it gets a new idempotency key.
    return advance({ ...applySpecial(pending, special, catalog), requestId: undefined, awaiting: null }, ctx);
  }

  const parsed = parseUtterance(trimmed, catalog);

  if (parsed.query) return answerQuery(parsed.query, pending, ctx);
  if (parsed.signals.cancel) return pending ? finish('cancelled', ctx.t.cancelled()) : finish('answer', ctx.t.nothingPending());

  if (!pending) {
    if (!parsed.intent) return finish('error', ctx.t.notUnderstood());
    return advance(startFrom(parsed), ctx);
  }

  if (pending.awaiting === 'confirm' && parsed.signals.confirm) {
    // Recompute so the client commits exactly what the server would preview now.
    return { ...advance(pending, ctx), state: 'confirm' };
  }

  const { next, changed } = applyParsed(pending, parsed, catalog);
  if (!changed) {
    const again = advance(pending, ctx);
    return { ...again, reply: ctx.t.notUnderstoodInStep(again.reply) };
  }
  return advance({ ...next, awaiting: null, requestId: undefined }, ctx);
}

// The manual edit sheet sends a full sale; rebuild the conversation state from it
// so later voice corrections still work on top of the edit.
function pendingFromSaleInput(input, catalog) {
  const item = input.items?.[0] ?? {};
  const product = catalog.products.find((p) => p.id === item.productId) ?? null;
  let customer = { walkIn: true };
  if (input.customer?.id) {
    const record = catalog.customers.find((c) => c.id === input.customer.id);
    customer = record ? { id: record.id, name: record.name } : null;
  } else if (input.customer?.newName) {
    customer = { newName: input.customer.newName };
  }
  return {
    intent: 'sale',
    awaiting: null,
    customer,
    product: product ? { ...product } : null,
    quantity: item.quantity ?? null,
    unitPrice: item.unitPrice ?? null,
    priceMode: 'unit',
    payment: input.amountReceived != null ? { amount: input.amountReceived } : null,
    paymentMethod: input.paymentMethod ?? null,
  };
}
