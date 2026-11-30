import { CURRENCY } from './lexicon.js';

const NUMBER_WORDS = new Map(
  Object.entries({
    ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, chah: 6, saat: 7,
    aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, pandrah: 15, bees: 20, pachees: 25, pachchis: 25, tees: 30,
    chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, sattar: 70, assi: 80, nabbe: 90, dedh: 1.5, dhai: 2.5, dhaai: 2.5,
    एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, ग्यारह: 11, बारह: 12,
    पंद्रह: 15, बीस: 20, पच्चीस: 25, तीस: 30, चालीस: 40, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90,
    डेढ़: 1.5, ढाई: 2.5,
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11,
    twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80,
    ninety: 90,
  }),
);
const MULTIPLIERS = new Map(
  Object.entries({ sau: 100, hazaar: 1000, hazar: 1000, hajar: 1000, hajaar: 1000, k: 1000, lakh: 100000, lac: 100000, hundred: 100, thousand: 1000, सौ: 100, हज़ार: 1000, हजार: 1000, लाख: 100000 }),
);
// "de do" / "kar do": here "do" is a verb, not 2.
const VERBS_BEFORE_DO = new Set(['de', 'kar', 'bata', 'le', 'दे', 'कर', 'बता', 'ले']);

function wordValue(tokens, i) {
  const word = tokens[i];
  if (/^\d+(\.\d+)?$/.test(word)) return { value: Number(word), kind: 'digits' };
  if (MULTIPLIERS.has(word)) return { value: MULTIPLIERS.get(word), kind: 'multiplier' };
  if (NUMBER_WORDS.has(word)) {
    if ((word === 'do' || word === 'दो') && VERBS_BEFORE_DO.has(tokens[i - 1])) return null;
    // "200 rupaye ek litre" — this "ek" means "per", not a quantity of one.
    if ((word === 'ek' || word === 'एक') && CURRENCY.has(tokens[i - 1])) return null;
    return { value: NUMBER_WORDS.get(word), kind: 'word' };
  }
  return null;
}

// Collapses runs like ["do", "hazaar", "paanch", "sau"] into one token { num: 2500 }.
// Returns tokens as objects: { text, num? }.
export function annotateNumbers(tokens) {
  const out = [];
  let i = 0;
  while (i < tokens.length) {
    const first = wordValue(tokens, i);
    // "hazaar rupaye" is 1000, but a stray "k" on its own is just a letter.
    if (!first || (first.kind === 'multiplier' && tokens[i] === 'k')) {
      out.push({ text: tokens[i] });
      i += 1;
      continue;
    }

    let total = 0;
    let current = 0;
    let previousKind = null;
    const start = i;
    while (i < tokens.length) {
      const part = wordValue(tokens, i);
      if (!part) break;
      // Two separate digit numbers side by side ("20 25") stay separate.
      if (part.kind === 'digits' && (previousKind === 'digits' || previousKind === 'word')) break;
      if (part.kind === 'multiplier') {
        current = (current || 1) * part.value;
        if (part.value >= 1000) {
          total += current;
          current = 0;
        }
      } else {
        current += part.value;
      }
      previousKind = part.kind;
      i += 1;
    }
    out.push({ text: tokens.slice(start, i).join(' '), num: total + current });
  }
  return out;
}
