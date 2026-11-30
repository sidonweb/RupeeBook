// Word lists for the rule-based parser. Chrome's hi-IN recogniser mostly returns
// Devanagari ("यश को 20 लीटर तेल बेच दी"), people typing use Latin Hinglish, and
// English mode (en-IN) gives English. Every list carries all three. Lowercase only.

const set = (...words) => new Set(words);

export const SALE_VERBS = set(
  'bech', 'bechi', 'beche', 'becha', 'bechdi', 'bechdiya', 'becho', 'sold', 'sell', 'sells', 'selling',
  'बेच', 'बेची', 'बेचे', 'बेचा', 'बेचीं', 'बेचो',
);
// English "Yash bought…" / "Yash took…" is a sale from the shop's side.
export const BUYER_VERBS = set('bought', 'buys', 'took', 'takes');

// "de di" / "diye" are sale verbs with "ko" + a product, payment verbs with "ne".
export const GIVE_VERBS = set('de', 'di', 'diya', 'diye', 'diyi', 'dedi', 'दे', 'दी', 'दिया', 'दिए', 'दिये', 'दीं');

export const RECEIVE_VERBS = set(
  'mile', 'mila', 'mili', 'mil', 'jama', 'aaye', 'aaya', 'aye', 'aya',
  'received', 'receive', 'got', 'paid', 'pays', 'gave', 'given', 'gives', 'deposited',
  'मिले', 'मिला', 'मिली', 'मिल', 'जमा', 'आए', 'आये', 'आया',
);
// English payer comes before these: "Yash paid 1000 cash".
export const PAYER_VERBS = set('paid', 'pays', 'gave', 'given', 'gives', 'deposited');

// Hinglish markers follow the name ("Yash ko"); English ones precede it ("to Yash").
export const MARKER_TO = set('ko', 'को');
export const MARKER_FROM = set('se', 'से');
export const MARKER_BY = set('ne', 'ने');
export const MARKER_TO_EN = set('to');
export const MARKER_FROM_EN = set('from');
// "Yash ke …", and "Yash's" (the apostrophe is stripped, leaving "yash s").
export const POSSESSIVE = set('ke', 'ka', 'ki', 'का', 'के', 'की', 's');
export const OWE_WORDS = set('owe', 'owes', 'owed', 'due', 'dues');

export const CURRENCY = set(
  '₹', 'rs', 'inr', 'rupaye', 'rupaya', 'rupay', 'rupee', 'rupees', 'rupiya', 'rupiye', 'rupaiya',
  'रुपये', 'रुपए', 'रुपया', 'रुपयों', 'रुपयो', 'रूपये', 'रूपए', 'रुपैया',
);

// "per kilo", "प्रति", "पर लीटर" (how the recogniser writes "per litre"), "200 a litre", "at 200".
export const PER_UNIT = set(
  'per', 'prati', 'har', 'each', 'piece', 'pc', 'pcs', 'rate', 'bhav', 'dar', 'wala', 'wali', 'wale', 'a', 'at',
  'प्रति', 'पर', 'हर', 'पीस', 'रेट', 'भाव', 'दर', 'वाला', 'वाली', 'वाले',
);
export const TOTAL_WORDS = set('total', 'kul', 'poore', 'pure', 'sab', 'milakar', 'altogether', 'overall', 'all', 'कुल', 'पूरे', 'सब', 'मिलाकर', 'टोटल');
// "200 rupaye mein" / "for 200": per piece or for everything? Ask.
export const IN_WORDS = set('mein', 'me', 'mai', 'main', 'for', 'में', 'मे');

export const FULL_PAYMENT = set('poora', 'pura', 'poore', 'pure', 'full', 'fully', 'all', 'whole', 'entire', 'sab', 'saara', 'sara', 'पूरा', 'पूरे', 'सब', 'सारा', 'फुल');
export const CREDIT_WORDS = set('udhaar', 'udhar', 'udhari', 'credit', 'उधार', 'उधारी');
export const NOTHING_WORDS = set('kuch', 'कुछ');
export const ZERO_WORDS = set('nothing', 'none', 'zero', 'शून्य');

export const PAYMENT_METHOD_WORDS = new Map([
  ...['cash', 'kash', 'naqad', 'nakad', 'nagad', 'naqd', 'कैश', 'नकद', 'नगद', 'नक़द'].map((w) => [w, 'cash']),
  ...['upi', 'gpay', 'googlepay', 'phonepe', 'paytm', 'online', 'qr', 'यूपीआई', 'यूपीआइ', 'यूपीआय', 'फोनपे', 'पेटीएम', 'ऑनलाइन', 'ऑनलाईन', 'जीपे'].map((w) => [w, 'upi']),
  ...['bank', 'neft', 'rtgs', 'imps', 'transfer', 'बैंक', 'ट्रांसफर'].map((w) => [w, 'bank_transfer']),
  ...['cheque', 'check', 'chek', 'चेक'].map((w) => [w, 'cheque']),
]);
// Two-word spellings joined before lookup.
export const PAYMENT_METHOD_PHRASES = new Map([
  ['phone pe', 'upi'],
  ['google pay', 'upi'],
  ['फोन पे', 'upi'],
  ['गूगल पे', 'upi'],
]);

// Hindi "20 nahi 25" means 20 → 25; English "25 not 20" means the opposite.
export const NEGATION_HI = set('nahi', 'nahin', 'nai', 'na', 'galat', 'नहीं', 'नही', 'ना', 'गलत');
export const NEGATION_EN = set('not', 'no', 'nope', 'wrong');
export const NEGATION = new Set([...NEGATION_HI, ...NEGATION_EN]);

export const CONFIRM_WORDS = set(
  'haan', 'han', 'ha', 'haa', 'hanji', 'sahi', 'theek', 'thik', 'ok', 'okay', 'save', 'confirm', 'bilkul', 'done',
  'yes', 'yeah', 'yep', 'sure', 'correct', 'right', 'fine', 'alright',
  'हाँ', 'हां', 'हा', 'सही', 'ठीक', 'ओके', 'सेव', 'बिल्कुल', 'कन्फर्म',
);
export const CANCEL_WORDS = set('cancel', 'radd', 'chhodo', 'chodo', 'rehne', 'mat', 'stop', 'discard', 'forget', 'कैंसल', 'रद्द', 'छोड़ो', 'छोडो', 'रहने', 'मत');

export const QUESTION_WORDS = set('kitne', 'kitna', 'kitni', 'kya', 'how', 'much', 'many', 'what', 'whats', 'कितने', 'कितना', 'कितनी', 'क्या');
export const BALANCE_WORDS = set(
  'baaki', 'baki', 'baqi', 'udhaar', 'udhar', 'balance', 'dene', 'dena', 'lene', 'lena', 'paise', 'paisa',
  'owe', 'owes', 'owed', 'due', 'dues', 'outstanding', 'pending',
  'बाकी', 'बाक़ी', 'उधार', 'देने', 'देना', 'लेने', 'लेना', 'पैसे', 'पैसा', 'बैलेंस',
);
export const STOCK_WORDS = set(
  'bachi', 'bache', 'bacha', 'stock', 'padi', 'pade', 'pada', 'maal', 'left', 'remaining', 'remain',
  'बची', 'बचे', 'बचा', 'स्टॉक', 'पड़ी', 'पड़े', 'पड़ा', 'माल',
);

export const UNIT_WORDS = set(
  'piece', 'pieces', 'pc', 'pcs', 'nag', 'kg', 'kgs', 'kilo', 'kilos', 'kilogram', 'kilograms', 'litre', 'litres',
  'liter', 'liters', 'ltr', 'packet', 'packets', 'pack', 'packs', 'pkt', 'dozen', 'dozens', 'darjan', 'metre', 'meter',
  'set', 'box', 'dibba',
  'पीस', 'नग', 'किलो', 'लीटर', 'पैकेट', 'दर्जन', 'मीटर', 'सेट', 'डिब्बा',
);

export const HONORIFICS = set('ji', 'jee', 'bhai', 'bhaiya', 'sahab', 'saheb', 'sir', 'seth', 'babu', 'didi', 'madam', 'जी', 'भाई', 'भैया', 'साहब', 'सेठ', 'बाबू', 'दीदी');

// Glue words that are never part of a name or product.
export const FILLER = set(
  'thi', 'tha', 'the', 'hai', 'hain', 'ho', 'aur', 'and', 'toh', 'to', 'maine', 'mene', 'humne', 'mere', 'mera', 'meri',
  'paas', 'pas', 'ab', 'abhi', 'aaj', 'wo', 'woh', 'ye', 'yeh', 'please', 'gayi', 'gaya', 'gaye', 'kar', 'karo', 'kardo',
  'do', 'diya', 'liya', 'li', 'le', 'lo', 'bhi', 'hi', 'bas', 'ek', 'koi',
  'of', 'an', 'i', 'we', 'my', 'is', 'are', 'was', 'were', 'it', 'its', 'by', 'with', 'me', 'has', 'have', 'had',
  'does', 'did', 'just', 'today', 'there', 'this', 'that',
  'थी', 'था', 'थे', 'है', 'हैं', 'हो', 'और', 'तो', 'मैंने', 'मेरे', 'मेरा', 'मेरी', 'पास', 'अब', 'अभी', 'आज', 'वो', 'ये', 'यह',
  'गई', 'गया', 'गए', 'कर', 'करो', 'दो', 'लिया', 'ली', 'ले', 'लो', 'भी', 'ही', 'बस', 'कोई',
);

// Any of these ends a name or product phrase.
export const BOUNDARY_SETS = [
  SALE_VERBS, BUYER_VERBS, GIVE_VERBS, RECEIVE_VERBS, MARKER_TO, MARKER_FROM, MARKER_BY, MARKER_TO_EN,
  MARKER_FROM_EN, POSSESSIVE, OWE_WORDS, CURRENCY, PER_UNIT, TOTAL_WORDS, IN_WORDS, CREDIT_WORDS, ZERO_WORDS,
  NEGATION, QUESTION_WORDS, BALANCE_WORDS, STOCK_WORDS, UNIT_WORDS, FILLER,
];
