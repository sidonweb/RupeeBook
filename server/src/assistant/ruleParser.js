import * as L from './lexicon.js';
import { tokenize } from './text.js';
import { annotateNumbers } from './numbers.js';
import { matchName } from './matcher.js';

// Rule-based reading of one utterance into slots. It knows nothing about the
// conversation; dialogue.js decides what the slots mean in context.
//
// To swap in an LLM later, replace parseUtterance with something that returns
// the same shape (see emptyResult) — dialogue.js and the accounting code don't change.

function emptyResult() {
  return {
    intent: null, // 'sale' | 'payment'
    query: null, // { type: 'balance', partyWords } | { type: 'stock', product }
    customer: null, // { words, match }
    product: null, // { words, match }
    unknownProductWords: null,
    quantity: null,
    price: null, // { amount (paise), mode: 'unit' | 'total' | 'ambiguous' }
    payment: null, // { amount (paise) }
    paymentMethod: null,
    correction: null, // { from, to, kind: 'quantity' | 'money' | null }
    signals: { confirm: false, cancel: false, full: false, zero: false, perUnit: false, total: false },
    bareNumbers: [],
    looseWords: [], // words not explained by anything else, for one-word answers ("Yash")
  };
}

const SPECIAL_PATTERN = /^#([a-z-]+)(?::(.+))?$/;

export function parseSpecial(text) {
  const match = SPECIAL_PATTERN.exec(text.trim());
  return match ? { kind: match[1], value: match[2] ?? null } : null;
}

function joinMethodPhrases(words) {
  const out = [];
  for (let i = 0; i < words.length; i += 1) {
    const pair = `${words[i]} ${words[i + 1]}`;
    if (L.PAYMENT_METHOD_PHRASES.has(pair)) {
      out.push(L.PAYMENT_METHOD_PHRASES.get(pair));
      i += 1;
    } else {
      out.push(words[i]);
    }
  }
  return out;
}

// Unlike PER_UNIT this leaves out unit words, so "20 litre tel" stays a quantity.
const STRICT_PER = new Set(['per', 'prati', 'har', 'each', 'प्रति', 'पर', 'हर']);

const isNumber = (token) => token?.num !== undefined;
const isBoundaryWord = (text) =>
  text === '|' || L.PAYMENT_METHOD_WORDS.has(text) || L.BOUNDARY_SETS.some((words) => words.has(text));
const toPaise = (rupees) => Math.round(rupees * 100);

export function parseUtterance(text, catalog) {
  const result = emptyResult();
  const tokens = annotateNumbers(joinMethodPhrases(tokenize(text)));
  const words = tokens.map((t) => t.text);
  const used = new Set();
  const hasAny = (set) => words.some((w) => set.has(w));

  // ---- Payment method ("UPI nahi, cash": the one after a negation wins)
  const methodHits = [];
  tokens.forEach((t, i) => {
    const method = L.PAYMENT_METHOD_WORDS.get(t.text);
    if (method) {
      methodHits.push({ i, method });
      used.add(i);
    }
  });
  if (methodHits.length > 0) {
    const negationAt = words.findIndex((w) => L.NEGATION.has(w));
    const afterNegation = negationAt >= 0 ? methodHits.find((hit) => hit.i > negationAt) : null;
    result.paymentMethod = (afterNegation ?? methodHits.at(-1)).method;
  }

  // ---- Money: a number with a currency word next to it
  const money = [];
  tokens.forEach((t, i) => {
    if (!isNumber(t)) return;
    if (L.CURRENCY.has(words[i + 1])) {
      money.push({ i, value: t.num, after: i + 2 });
      used.add(i + 1);
    } else if (L.CURRENCY.has(words[i - 1])) {
      money.push({ i, value: t.num, after: i + 1 });
      used.add(i - 1);
    } else if (STRICT_PER.has(words[i + 1]) || words[i - 1] === 'at' || words[i - 1] === 'for') {
      // "200 per kilo" / "at 200" / "for 200" without a currency word is still money.
      money.push({ i, value: t.num, after: i + 1 });
    }
  });
  const isMoney = (i) => money.some((m) => m.i === i);

  // ---- Correction. Hindi: "20 nahi, 25 litre thi" (old, then new). English:
  // "not 20, 25" (old, then new) or "25, not 20" (new, then old).
  const nextNumber = (from) => {
    let j = from;
    while (words[j] === '|' || words[j] === 'it' || words[j] === 'was' || words[j] === 'its') j += 1;
    return isNumber(tokens[j]) ? j : null;
  };
  for (let k = 0; k < tokens.length - 1; k += 1) {
    if (!L.NEGATION.has(words[k])) continue;
    let back = k - 1;
    while (words[back] === '|') back -= 1;
    let before = back >= 0 && isNumber(tokens[back]) ? back : null;
    // "20 litre nahi 25": one plain word may sit between the number and the negation.
    if (before === null && back >= 1 && isNumber(tokens[back - 1]) && (!isBoundaryWord(words[back]) || L.UNIT_WORDS.has(words[back]))) before = back - 1;
    const after = nextNumber(k + 1);
    if (after === null) continue;

    let oldIndex;
    let newIndex;
    if (L.NEGATION_EN.has(words[k])) {
      const following = nextNumber(after + 1);
      if (before !== null) [oldIndex, newIndex] = [after, before];
      else if (following !== null) [oldIndex, newIndex] = [after, following];
      else continue;
    } else {
      if (before === null) continue;
      [oldIndex, newIndex] = [before, after];
    }

    const moneyInvolved = isMoney(oldIndex) || isMoney(newIndex);
    result.correction = { from: tokens[oldIndex].num, to: tokens[newIndex].num, kind: moneyInvolved ? 'money' : null };
    used.add(oldIndex);
    used.add(newIndex);
    // A product word after the new number confirms this is a quantity.
    result.correction.afterIndex = newIndex;
    break;
  }

  // ---- Product phrase starting at `start`: longest run of plain words that
  // matches the catalogue, so "tel yash" falls back to "tel".
  function plainRun(start, limit = 4) {
    const indices = [];
    for (let j = start; j < tokens.length && indices.length < limit; j += 1) {
      if (isNumber(tokens[j]) || used.has(j) || isBoundaryWord(words[j])) break;
      indices.push(j);
    }
    return indices;
  }
  function productAt(start) {
    const run = plainRun(start);
    for (let length = run.length; length > 0; length -= 1) {
      const indices = run.slice(0, length);
      const phrase = indices.map((j) => words[j]);
      const match = matchName(phrase, catalog.products);
      if (match.status !== 'unknown') return { indices, words: phrase, match };
    }
    return null;
  }
  // "20 litre tel", "20 litres of mustard oil"
  const skipUnits = (start) => {
    let j = start;
    while (L.UNIT_WORDS.has(words[j]) || words[j] === 'of') j += 1;
    return j;
  };

  // Quantity + product: a plain number followed (after any unit word) by a product.
  for (let i = 0; i < tokens.length && !result.product; i += 1) {
    if (!isNumber(tokens[i]) || isMoney(i)) continue;
    const start = skipUnits(i + 1);
    if (used.has(i)) {
      // A correction number can still name the product ("25 litre tel thi").
      if (result.correction?.afterIndex === i) {
        const found = productAt(start);
        if (found) {
          result.correction.kind = result.correction.kind ?? 'quantity';
          result.product = found;
          found.indices.forEach((j) => used.add(j));
        }
      }
      continue;
    }
    const found = productAt(start);
    if (found) {
      result.product = found;
      result.quantity = tokens[i].num;
      used.add(i);
      found.indices.forEach((j) => used.add(j));
    } else if (!result.unknownProductWords) {
      const run = plainRun(start, 2);
      if (run.length > 0) result.unknownProductWords = { indices: run, words: run.map((j) => words[j]), qtyIndex: i };
    }
  }

  // ---- Intent
  const hasQuestion = hasAny(L.QUESTION_WORDS);
  const hasSaleVerb = hasAny(L.SALE_VERBS);
  const hasReceive = hasAny(L.RECEIVE_VERBS);
  const hasGive = hasAny(L.GIVE_VERBS);
  const hasTo = hasAny(L.MARKER_TO);
  const hasBy = hasAny(L.MARKER_BY);

  let queryType = null;
  if (hasQuestion && hasAny(L.STOCK_WORDS) && !hasAny(L.BALANCE_WORDS)) queryType = 'stock';
  else if (hasQuestion && hasAny(L.BALANCE_WORDS)) queryType = 'balance';
  else if (hasQuestion && result.product && !result.quantity) queryType = 'stock';

  if (!queryType) {
    if (hasSaleVerb || (result.product && result.quantity !== null) || (hasTo && hasGive && result.unknownProductWords)) {
      result.intent = 'sale';
    } else if ((hasReceive || (hasGive && hasBy) || result.paymentMethod) && !result.product) {
      result.intent = 'payment';
    }
  }

  // ---- Party: plain words right before a Hinglish marker ("Yash ko", "Yash se",
  // "Yash ke") or right after an English one ("to Yash", "from Yash").
  const isNameWord = (j) =>
    !isNumber(tokens[j]) && !used.has(j) && (!isBoundaryWord(words[j]) || L.HONORIFICS.has(words[j]));
  function partyBefore(markerSet, { skipAfterMethod = false } = {}) {
    for (let k = 0; k < tokens.length; k += 1) {
      if (!markerSet.has(words[k]) || used.has(k)) continue;
      // "UPI se" names the method, not the payer.
      if (skipAfterMethod && L.PAYMENT_METHOD_WORDS.has(words[k - 1])) continue;
      const indices = [];
      for (let j = k - 1; j >= 0 && indices.length < 3 && isNameWord(j); j -= 1) indices.unshift(j);
      if (indices.length > 0) return indices;
    }
    return null;
  }
  function partyAfter(markerSet) {
    for (let k = 0; k < tokens.length; k += 1) {
      if (!markerSet.has(words[k]) || used.has(k)) continue;
      const indices = [];
      for (let j = k + 1; j < tokens.length && indices.length < 3 && isNameWord(j); j += 1) indices.push(j);
      if (indices.length > 0) return indices;
    }
    return null;
  }

  let partyIndices = null;
  if (queryType === 'balance') {
    partyIndices =
      partyBefore(L.POSSESSIVE) ??
      partyBefore(L.OWE_WORDS) ??
      partyAfter(new Set(['of', 'for'])) ??
      partyBefore(L.MARKER_BY) ??
      partyBefore(L.MARKER_FROM, { skipAfterMethod: true });
  } else if (result.intent === 'sale') {
    partyIndices = partyBefore(L.MARKER_TO) ?? partyAfter(L.MARKER_TO_EN) ?? partyBefore(L.BUYER_VERBS);
  } else if (result.intent === 'payment') {
    partyIndices =
      partyBefore(L.MARKER_BY) ??
      partyBefore(L.MARKER_FROM, { skipAfterMethod: true }) ??
      partyAfter(L.MARKER_FROM_EN) ??
      partyBefore(L.PAYER_VERBS);
  } else if (hasTo) {
    // A bare "Sharma ko" mid-entry: a correction of who the sale was to.
    partyIndices = partyBefore(L.MARKER_TO);
  } else if (hasAny(L.MARKER_TO_EN)) {
    partyIndices = partyAfter(L.MARKER_TO_EN);
  }

  if (partyIndices) {
    const partyWords = partyIndices.map((j) => words[j]);
    partyIndices.forEach((j) => used.add(j));
    if (queryType === 'balance') {
      result.query = { type: 'balance', partyWords, match: matchName(partyWords, catalog.customers) };
    } else {
      result.customer = { words: partyWords, match: matchName(partyWords, catalog.customers) };
    }
  }

  // Product named without a quantity ("kitna tel bacha", "how much oil is left").
  if (!result.product) {
    for (let i = 0; i < tokens.length && !result.product; i += 1) {
      if (used.has(i) || isNumber(tokens[i]) || isBoundaryWord(words[i])) continue;
      const found = productAt(i);
      if (found) {
        result.product = found;
        found.indices.forEach((j) => used.add(j));
      }
    }
  }
  if (result.product) result.unknownProductWords = null;
  else result.unknownProductWords?.indices.forEach((j) => used.add(j));

  if (queryType === 'stock') result.query = { type: 'stock', product: result.product };
  if (queryType === 'balance' && !result.query) result.query = { type: 'balance', partyWords: null, match: null };

  // ---- What the money and leftover numbers are for
  const nearMethod = (i) => methodHits.some((hit) => Math.abs(hit.i - i) <= 4);
  const receiveAfter = (i) => words.slice(i + 1, i + 5).some((w) => L.RECEIVE_VERBS.has(w));
  const paymentContext = (i) => result.intent === 'payment' || nearMethod(i) || receiveAfter(i);

  for (const m of money) {
    if (used.has(m.i)) continue;
    used.add(m.i);
    if (paymentContext(m.i)) {
      result.payment ??= { amount: toPaise(m.value) };
      continue;
    }
    const after = words.slice(m.after, m.after + 3);
    const before = words.slice(Math.max(0, m.i - 2), m.i);
    let mode = 'ambiguous';
    // "200 per kilo", "at 200", and "200 rupaye litre" (a unit straight after the price).
    if ([...after, ...before].some((w) => L.PER_UNIT.has(w)) || L.UNIT_WORDS.has(after[0])) mode = 'unit';
    else if ([...after, ...before].some((w) => L.TOTAL_WORDS.has(w))) mode = 'total';
    result.price ??= { amount: toPaise(m.value), mode };
  }

  tokens.forEach((t, i) => {
    if (!isNumber(t) || used.has(i)) return;
    used.add(i);
    if (!result.payment && paymentContext(i)) result.payment = { amount: toPaise(t.num) };
    else result.bareNumbers.push(t.num);
  });

  // ---- Signals for short answers
  const noNumbers = !tokens.some(isNumber);
  const signals = result.signals;
  signals.zero =
    hasAny(L.CREDIT_WORDS) ||
    hasAny(L.ZERO_WORDS) ||
    words.some((w, i) => L.NOTHING_WORDS.has(w) && L.NEGATION.has(words[i + 1])) ||
    words.some((w, i) => L.NEGATION.has(w) && L.RECEIVE_VERBS.has(words[i + 1]));
  signals.full = hasAny(L.FULL_PAYMENT) && noNumbers;
  signals.perUnit = hasAny(L.PER_UNIT) || words.includes('ek') || words.includes('एक');
  signals.total = hasAny(L.TOTAL_WORDS);
  signals.confirm = noNumbers && words.length <= 5 && hasAny(L.CONFIRM_WORDS) && !hasAny(L.NEGATION);
  signals.cancel =
    noNumbers && (hasAny(L.CANCEL_WORDS) || (words.length > 0 && words.every((w) => L.NEGATION.has(w) || w === '|')));

  result.looseWords = tokens
    .map((t, i) => (used.has(i) || isNumber(t) || isBoundaryWord(t.text) ? null : t.text))
    .filter(Boolean);

  return result;
}
