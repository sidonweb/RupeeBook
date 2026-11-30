import { formatRupees } from '../utils/money.js';

// Everything RupeeBook says, in Hinglish (the shopkeeper's everyday mix) and in
// English. The same text is shown on screen and read out by SpeechSynthesis.
// Both sets must have the same keys.

export const LANGUAGES = ['hi', 'en'];

// Product names are stored as "Hindi (English)", e.g. "Sarson Tel (Mustard Oil)".
// Replies use the half that matches the language; names without brackets as-is.
export function productLabel(name, lang) {
  const match = /^(.*?)\s*\((.+)\)\s*$/.exec(name ?? '');
  if (!match) return name;
  return lang === 'en' ? match[2] : match[1];
}

const unitsHi = { piece: 'piece', kg: 'kilo', litre: 'litre', packet: 'packet', dozen: 'darjan', metre: 'metre', set: 'set', box: 'dibba' };
const unitsEn = {
  piece: ['piece', 'pieces'], kg: ['kg', 'kg'], litre: ['litre', 'litres'], packet: ['packet', 'packets'],
  dozen: ['dozen', 'dozen'], metre: ['metre', 'metres'], set: ['set', 'sets'], box: ['box', 'boxes'],
};
const methodsHi = { cash: 'cash', upi: 'UPI', bank_transfer: 'bank', cheque: 'cheque' };
const methodsEn = { cash: 'cash', upi: 'UPI', bank_transfer: 'bank transfer', cheque: 'cheque' };

function quantityHi(quantity, unit) {
  return `${quantity} ${unitsHi[unit] ?? unit}`;
}
function quantityEn(quantity, unit) {
  const forms = unitsEn[unit] ?? [unit, unit];
  return `${quantity} ${quantity === 1 ? forms[0] : forms[1]}`;
}

const hi = {
  lang: 'hi',
  product: (p) => productLabel(p.name ?? p.productName, 'hi'),

  // Questions
  askCustomer: () => 'Kis grahak ko becha?',
  askPaymentCustomer: () => 'Kis grahak se payment mila?',
  customerAmbiguous: (query) => `"${query}" naam ke ek se zyada grahak hain. Kaun se?`,
  customerUnknown: (query) => `"${query}" naam ka koi grahak nahi mila. Naya grahak jodein ya sahi naam chunein.`,
  customerNotFound: (query) => `"${query}" naam ka koi grahak nahi mila.`,
  askProduct: () => 'Kaun sa maal becha?',
  productAmbiguous: (query) => `"${query}" se kai maal milte hain. Kaun sa?`,
  productUnknown: (query) => `"${query}" naam ka maal stock mein nahi hai. Kaun sa maal tha?`,
  askQuantity: (product) => `Kitna ${hi.product(product)} becha?`,
  invalidQuantity: (product) => `${hi.product(product)} ki matra sahi nahi lagi. Kitna becha?`,
  askPrice: (product) => `${hi.product(product)} kis rate se becha? (ek ${unitsHi[product.unit] ?? product.unit} ka)`,
  askPriceMode: (amount, quantity, product) =>
    `${formatRupees(amount)} ek ${unitsHi[product.unit] ?? product.unit} ka hai ya poore ${quantityHi(quantity, product.unit)} ka?`,
  priceNotDivisible: (amount, quantity) =>
    `${formatRupees(amount)} ko ${quantity} mein barabar baantna mushkil hai. Ek ka rate bataiye.`,
  insufficientStock: (d) =>
    `Stock mein sirf ${quantityHi(d.available, d.unit)} ${productLabel(d.productName, 'hi')} hai. Kitna becha?`,
  askPayment: (customerName, total) =>
    customerName
      ? `${customerName} se kitna payment mila? Total ${formatRupees(total)} hai.`
      : `Kitna payment mila? Total ${formatRupees(total)} hai.`,
  paymentExceedsTotal: (total) => `Payment total ${formatRupees(total)} se zyada nahi ho sakta. Kitna mila?`,
  creditNeedsCustomer: () => 'Udhaar sirf kisi grahak ke naam par ho sakta hai. Kis grahak ko becha?',
  askMethod: () => 'Payment kaise mila — cash, UPI, bank ya cheque?',
  askPaymentAmount: (name) => `${name} se kitna payment mila?`,
  nothingDue: (name) => `${name} ka koi paisa baaki nahi hai, isliye payment nahi likh sakte.`,
  paymentExceedsBalance: (name, balance) => `${name} ke sirf ${formatRupees(balance)} baaki hain. Kitna payment mila?`,

  // Preview and outcome
  confirmSale: () => 'Ye entry save kar doon? Ek baar check kar lijiye.',
  confirmPayment: () => 'Ye payment save kar doon?',
  cancelled: () => 'Theek hai, entry cancel kar di. Kuch save nahi hua.',
  nothingPending: () => 'Abhi koi entry chal nahi rahi. Boliye kya likhna hai.',
  emptyInput: () => 'Kuch sunai nahi diya. Mic dabakar dobara boliye.',
  notUnderstood: () =>
    'Maaf kijiye, samajh nahi paya. Aise boliye: "Yash ko 20 litre tel bech di, 200 rupaye litre."',
  notUnderstoodInStep: (question) => `Samajh nahi paya. ${question}`,
  saleRecorded: ({ transaction, customerBalance }) => {
    const intro = 'Sale successfully record ho gayi.';
    if (!transaction.partyName) return `${intro} Poora payment mil gaya.`;
    if (customerBalance > 0) return `${intro} ${transaction.partyName} ke ${formatRupees(customerBalance)} baaki hain.`;
    return `${intro} ${transaction.partyName} ka poora hisaab barabar hai.`;
  },
  paymentRecorded: ({ transaction, customerBalance }) => {
    const intro = `${formatRupees(transaction.totalAmount)} ${methodsHi[transaction.paymentMethod] ?? ''} payment record ho gaya.`.replace(/\s+/g, ' ');
    if (customerBalance > 0) return `${intro} ${transaction.partyName} ke ab ${formatRupees(customerBalance)} baaki hain.`;
    return `${intro} ${transaction.partyName} ka poora hisaab barabar hai.`;
  },

  // Questions about the books
  balanceAnswer: (name, balance) => {
    if (balance > 0) return `${name} ke ${formatRupees(balance)} baaki hain.`;
    if (balance < 0) return `${name} ne ${formatRupees(-balance)} advance diye hain.`;
    return `${name} ka koi paisa baaki nahi hai.`;
  },
  stockAnswer: (product) =>
    product.quantity > 0
      ? `Aapke paas ${quantityHi(product.quantity, product.unit)} ${hi.product(product)} bacha hai.`
      : `${hi.product(product)} ka stock khatam hai.`,
  askBalanceCustomer: () => 'Kis grahak ka baaki jaanna hai?',
  askStockProduct: () => 'Kis maal ka stock jaanna hai?',

  // Quick-reply buttons
  labels: {
    walkIn: 'नकद ग्राहक (बिना नाम)',
    walkInName: 'नकद ग्राहक',
    newCustomer: (name) => `नया ग्राहक: ${name}`,
    full: (amount) => `पूरा ${formatRupees(amount)}`,
    nothing: 'कुछ नहीं (उधार)',
    listRate: (price) => `${formatRupees(price)} (रेट लिस्ट)`,
    perUnit: (amount, product) => `${formatRupees(amount)} एक ${unitsHi[product.unit] ?? product.unit} का`,
    forAll: (amount, quantity) => `${formatRupees(amount)} सारे ${quantity} का`,
    allAvailable: (n) => `सारा ${n}`,
    methods: { cash: 'नकद', upi: 'UPI', bank_transfer: 'बैंक', cheque: 'चेक' },
  },
};

const en = {
  lang: 'en',
  product: (p) => productLabel(p.name ?? p.productName, 'en'),

  askCustomer: () => 'Who was it sold to?',
  askPaymentCustomer: () => 'Which customer paid?',
  customerAmbiguous: (query) => `More than one customer matches "${query}". Which one?`,
  customerUnknown: (query) => `No customer called "${query}". Add them as a new customer, or pick the right name.`,
  customerNotFound: (query) => `No customer called "${query}".`,
  askProduct: () => 'Which item was sold?',
  productAmbiguous: (query) => `Several items match "${query}". Which one?`,
  productUnknown: (query) => `"${query}" isn't in stock. Which item was it?`,
  askQuantity: (product) => `How much ${en.product(product)} was sold?`,
  invalidQuantity: (product) => `That quantity of ${en.product(product)} doesn't look right. How much was sold?`,
  askPrice: (product) => `What was the rate for ${en.product(product)}? (per ${(unitsEn[product.unit] ?? [product.unit])[0]})`,
  askPriceMode: (amount, quantity, product) =>
    `Is ${formatRupees(amount)} per ${(unitsEn[product.unit] ?? [product.unit])[0]}, or for all ${quantityEn(quantity, product.unit)}?`,
  priceNotDivisible: (amount, quantity) =>
    `${formatRupees(amount)} doesn't split evenly across ${quantity}. What was the rate for one?`,
  insufficientStock: (d) =>
    `Only ${quantityEn(d.available, d.unit)} of ${productLabel(d.productName, 'en')} in stock. How much was sold?`,
  askPayment: (customerName, total) =>
    customerName
      ? `How much did ${customerName} pay? The total is ${formatRupees(total)}.`
      : `How much was paid? The total is ${formatRupees(total)}.`,
  paymentExceedsTotal: (total) => `The payment can't be more than the total of ${formatRupees(total)}. How much was paid?`,
  creditNeedsCustomer: () => 'Credit can only go against a named customer. Who was it sold to?',
  askMethod: () => 'How was it paid — cash, UPI, bank transfer or cheque?',
  askPaymentAmount: (name) => `How much did ${name} pay?`,
  nothingDue: (name) => `${name} owes nothing, so there's no payment to record.`,
  paymentExceedsBalance: (name, balance) => `${name} only owes ${formatRupees(balance)}. How much did they pay?`,

  confirmSale: () => 'Shall I save this entry? Please check it once.',
  confirmPayment: () => 'Shall I save this payment?',
  cancelled: () => 'OK, entry cancelled. Nothing was saved.',
  nothingPending: () => "There's no entry in progress. Tell me what to record.",
  emptyInput: () => "I didn't hear anything. Tap the mic and try again.",
  notUnderstood: () => `Sorry, I didn't understand. Try: "Sold 20 litres of mustard oil to Yash at 200 per litre."`,
  notUnderstoodInStep: (question) => `I didn't understand. ${question}`,
  saleRecorded: ({ transaction, customerBalance }) => {
    const intro = 'Sale recorded.';
    if (!transaction.partyName) return `${intro} Paid in full.`;
    if (customerBalance > 0) return `${intro} ${transaction.partyName} owes ${formatRupees(customerBalance)}.`;
    return `${intro} ${transaction.partyName}'s account is fully settled.`;
  },
  paymentRecorded: ({ transaction, customerBalance }) => {
    const intro = `${formatRupees(transaction.totalAmount)} ${methodsEn[transaction.paymentMethod] ?? ''} payment recorded.`.replace(/\s+/g, ' ');
    if (customerBalance > 0) return `${intro} ${transaction.partyName} now owes ${formatRupees(customerBalance)}.`;
    return `${intro} ${transaction.partyName}'s account is fully settled.`;
  },

  balanceAnswer: (name, balance) => {
    if (balance > 0) return `${name} owes ${formatRupees(balance)}.`;
    if (balance < 0) return `${name} has paid ${formatRupees(-balance)} in advance.`;
    return `${name} owes nothing.`;
  },
  stockAnswer: (product) =>
    product.quantity > 0
      ? `You have ${quantityEn(product.quantity, product.unit)} of ${en.product(product)} left.`
      : `${en.product(product)} is out of stock.`,
  askBalanceCustomer: () => 'Which customer’s balance do you want?',
  askStockProduct: () => 'Which item’s stock do you want?',

  labels: {
    walkIn: 'Walk-in customer (no name)',
    walkInName: 'Walk-in customer',
    newCustomer: (name) => `New customer: ${name}`,
    full: (amount) => `Full ${formatRupees(amount)}`,
    nothing: 'Nothing (credit)',
    listRate: (price) => `${formatRupees(price)} (list rate)`,
    perUnit: (amount, product) => `${formatRupees(amount)} per ${(unitsEn[product.unit] ?? [product.unit])[0]}`,
    forAll: (amount, quantity) => `${formatRupees(amount)} for all ${quantity}`,
    allAvailable: (n) => `All ${n}`,
    methods: { cash: 'Cash', upi: 'UPI', bank_transfer: 'Bank', cheque: 'Cheque' },
  },
};

const byLanguage = { hi, en };

export function getReplies(lang) {
  return byLanguage[lang] ?? hi;
}
