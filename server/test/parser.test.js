import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { parseUtterance } from '../src/assistant/ruleParser.js';
import { phoneticKey } from '../src/assistant/text.js';

const catalog = {
  customers: [
    { id: 1, name: 'Yash' },
    { id: 2, name: 'Gupta Bhojanalaya' },
    { id: 3, name: 'Gupta Tiffin Service' },
    { id: 4, name: 'Meena Devi' },
    { id: 5, name: 'Sharma Ji' },
  ],
  products: [
    { id: 10, name: 'Sarson Tel (Mustard Oil)', unit: 'litre', sellingPrice: 20000 },
    { id: 11, name: 'Basmati Chawal (Basmati Rice)', unit: 'kg', sellingPrice: 9000 },
    { id: 12, name: 'Toor Dal', unit: 'kg', sellingPrice: 16000 },
    { id: 13, name: 'Moong Dal', unit: 'kg', sellingPrice: 12000 },
    { id: 14, name: 'Ande (Eggs)', unit: 'dozen', sellingPrice: 8400 },
  ],
};
const parse = (text) => parseUtterance(text, catalog);
const customerName = (r) => r.customer?.match.record?.name;
const productName = (r) => r.product?.match.record?.name;
const OIL = 'Sarson Tel (Mustard Oil)';

describe('sales (Hinglish and Devanagari)', () => {
  test('the demo sentence', () => {
    const r = parse('Yash ko 20 litre sarson tel bech di, 200 rupaye litre.');
    assert.equal(r.intent, 'sale');
    assert.equal(customerName(r), 'Yash');
    assert.equal(productName(r), OIL);
    assert.equal(r.quantity, 20);
    assert.deepEqual(r.price, { amount: 20000, mode: 'unit' });
  });

  test('Devanagari as Chrome hi-IN returns it', () => {
    const r = parse('यश को 20 लीटर तेल बेच दी 200 रुपए पर लीटर');
    assert.equal(r.intent, 'sale');
    assert.equal(customerName(r), 'Yash');
    assert.equal(productName(r), OIL);
    assert.equal(r.quantity, 20);
    assert.deepEqual(r.price, { amount: 20000, mode: 'unit' });
  });

  test('without a price', () => {
    const r = parse('Yash ko 20 litre tel bech di.');
    assert.equal(r.quantity, 20);
    assert.equal(r.price, null);
  });

  test('"200 rupaye mein" for 20 litres is flagged as unclear, not guessed', () => {
    const r = parse('20 litre tel Yash ko 200 rupaye mein de di.');
    assert.equal(r.intent, 'sale');
    assert.equal(customerName(r), 'Yash');
    assert.equal(r.quantity, 20);
    assert.equal(r.price.mode, 'ambiguous');
  });

  test('price without the word rupaye, and payment in the same sentence', () => {
    const r = parse('Yash ko 20 litre tel bech di 200 per litre, 2000 UPI se mile');
    assert.deepEqual(r.price, { amount: 20000, mode: 'unit' });
    assert.deepEqual(r.payment, { amount: 200000 });
    assert.equal(r.paymentMethod, 'upi');
  });

  test('"de do" is a verb, not the number two', () => {
    const r = parse('Yash ko 5 kilo chawal de do');
    assert.equal(r.quantity, 5);
    assert.deepEqual(r.bareNumbers, []);
  });

  test('"dal" matches two products', () => {
    assert.equal(parse('Yash ko 2 kilo dal bech di').product.match.status, 'ambiguous');
  });

  test('two customers called Gupta', () => {
    assert.equal(parse('Gupta ko 5 kilo chawal bech di').customer.match.status, 'ambiguous');
  });

  test('honorifics are ignored', () => {
    assert.equal(customerName(parse('Sharma ji ko 5 kilo chawal bech di')), 'Sharma Ji');
  });

  test('unknown product words are kept for the question', () => {
    const r = parse('Yash ko 5 kurta bech di');
    assert.equal(r.product, null);
    assert.deepEqual(r.unknownProductWords.words, ['kurta']);
  });
});

describe('sales (English)', () => {
  test('"Sold 20 litres of mustard oil to Yash at 200 per litre"', () => {
    const r = parse('Sold 20 litres of mustard oil to Yash at 200 per litre');
    assert.equal(r.intent, 'sale');
    assert.equal(customerName(r), 'Yash');
    assert.equal(productName(r), OIL);
    assert.equal(r.quantity, 20);
    assert.deepEqual(r.price, { amount: 20000, mode: 'unit' });
  });

  test('"Yash bought 5 kg rice at 90 per kg"', () => {
    const r = parse('Yash bought 5 kg rice at 90 per kg');
    assert.equal(customerName(r), 'Yash');
    assert.equal(productName(r), 'Basmati Chawal (Basmati Rice)');
    assert.equal(r.quantity, 5);
    assert.deepEqual(r.price, { amount: 9000, mode: 'unit' });
  });

  test('"for 4000" could be per unit or total, so it is ambiguous', () => {
    assert.equal(parse('Sold 20 litres oil to Yash for 4000').price.mode, 'ambiguous');
  });
});

describe('payments', () => {
  test('"Yash se 2000 rupaye UPI se mile"', () => {
    const r = parse('Yash se 2000 rupaye UPI se mile.');
    assert.equal(r.intent, 'payment');
    assert.equal(customerName(r), 'Yash');
    assert.deepEqual(r.payment, { amount: 200000 });
    assert.equal(r.paymentMethod, 'upi');
  });

  test('"Yash ne 1000 cash diye"', () => {
    const r = parse('Yash ne 1000 cash diye.');
    assert.equal(r.intent, 'payment');
    assert.equal(customerName(r), 'Yash');
    assert.deepEqual(r.payment, { amount: 100000 });
    assert.equal(r.paymentMethod, 'cash');
  });

  test('English: "Yash paid 1000 cash" and "Received 500 from Meena by UPI"', () => {
    const paid = parse('Yash paid 1000 cash');
    assert.equal(paid.intent, 'payment');
    assert.equal(customerName(paid), 'Yash');
    assert.deepEqual(paid.payment, { amount: 100000 });

    const received = parse('Received 500 from Meena by UPI');
    assert.equal(received.intent, 'payment');
    assert.equal(customerName(received), 'Meena Devi');
    assert.equal(received.paymentMethod, 'upi');
  });

  test('answers "2,000 UPI se diye." and "2000 by UPI"', () => {
    for (const text of ['2,000 UPI se diye.', '2000 by UPI']) {
      const r = parse(text);
      assert.deepEqual(r.payment, { amount: 200000 }, text);
      assert.equal(r.paymentMethod, 'upi', text);
    }
  });

  test('Hindi and English number words', () => {
    assert.deepEqual(parse('do hazaar cash mile').payment, { amount: 200000 });
    assert.deepEqual(parse('ढाई हज़ार नकद मिले').payment, { amount: 250000 });
    assert.deepEqual(parse('1,25,000 bank se aaye').payment, { amount: 12500000 });
    assert.deepEqual(parse('two thousand cash received').payment, { amount: 200000 });
  });

  test('credit and full-payment answers', () => {
    assert.equal(parse('kuch nahi mila').signals.zero, true);
    assert.equal(parse('udhaar').signals.zero, true);
    assert.equal(parse('nothing').signals.zero, true);
    assert.equal(parse('poora mila').signals.full, true);
    assert.equal(parse('full payment').signals.full, true);
  });

  test('"UPI nahi, cash" takes the corrected method', () => {
    assert.equal(parse('UPI nahi, cash').paymentMethod, 'cash');
  });
});

describe('corrections, confirmations and questions', () => {
  test('Hindi "20 nahi, 25 litre thi" means 20 → 25', () => {
    const r = parse('20 nahi, 25 litre thi.');
    assert.deepEqual({ from: r.correction.from, to: r.correction.to }, { from: 20, to: 25 });
    assert.equal(r.quantity, null, 'a correction must not also read as a fresh quantity');
  });

  test('English "not 20, 25" and "25, not 20" both mean 20 → 25', () => {
    for (const text of ['not 20, 25', '25, not 20', 'it was 25 not 20']) {
      const r = parse(text);
      assert.deepEqual({ from: r.correction.from, to: r.correction.to }, { from: 20, to: 25 }, text);
    }
  });

  test('"Sharma ko" on its own names the customer (a mid-entry correction)', () => {
    const r = parse('nahi, Sharma ko');
    assert.equal(customerName(r), 'Sharma Ji');
    assert.equal(r.signals.cancel, false);
  });

  test('confirm and cancel', () => {
    assert.equal(parse('haan sahi hai').signals.confirm, true);
    assert.equal(parse('हाँ सेव करो').signals.confirm, true);
    assert.equal(parse('yes save it').signals.confirm, true);
    assert.equal(parse('cancel karo').signals.cancel, true);
    assert.equal(parse('nahi').signals.cancel, true);
    assert.equal(parse('no').signals.cancel, true);
    assert.equal(parse('nahi, 25 thi').signals.cancel, false);
  });

  test('balance questions', () => {
    for (const [text, name] of [
      ['Yash ke kitne paise baaki hain?', 'Yash'],
      ['How much does Yash owe?', 'Yash'],
      ["What is Meena's balance?", 'Meena Devi'],
    ]) {
      const r = parse(text);
      assert.equal(r.query.type, 'balance', text);
      assert.equal(r.query.match.record.name, name, text);
    }
  });

  test('stock questions', () => {
    for (const [text, name] of [
      ['Mere paas kitna tel bacha hai?', OIL],
      ['How much oil is left?', OIL],
      ['How many eggs are left?', 'Ande (Eggs)'],
    ]) {
      const r = parse(text);
      assert.equal(r.query.type, 'stock', text);
      assert.equal(r.query.product.match.record.name, name, text);
    }
  });

  test('nonsense has no intent', () => {
    for (const text of ['kal baarish hogi', 'blah blah']) {
      const r = parse(text);
      assert.equal(r.intent, null, text);
      assert.equal(r.query, null, text);
    }
  });
});

test('phonetic keys line up across scripts and keep different names apart', () => {
  assert.equal(phoneticKey('यश'), phoneticKey('Yash'));
  assert.equal(phoneticKey('तेल'), phoneticKey('Tel'));
  assert.equal(phoneticKey('चावल'), phoneticKey('Chawal'));
  assert.equal(phoneticKey('शर्मा'), phoneticKey('Sharma'));
  assert.notEqual(phoneticKey('Mohan'), phoneticKey('Meena'));
});
