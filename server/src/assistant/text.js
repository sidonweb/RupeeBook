// Text clean-up and cross-script name matching.

const DEVANAGARI_DIGITS = '०१२३४५६७८९';

export function normalizeText(text) {
  return (
    text
      .normalize('NFC')
      .replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)))
      // 2,000 / 1,25,000 → 2000 / 125000 before commas become clause breaks.
      .replace(/(\d),(?=\d{2,3}\b)/g, '$1')
      .replace(/₹\s*/g, ' ₹ ')
      .replace(/(\d)(rs|k)\b/gi, '$1 $2')
      .toLowerCase()
      // Clause punctuation becomes its own token so phrases don't run across it.
      .replace(/[,.!?।;:]+(?!\d)/g, ' | ')
      .replace(/["'“”‘’()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

export function tokenize(text) {
  return normalizeText(text).split(' ').filter(Boolean);
}

// ---- Phonetic keys -----------------------------------------------------------
// Names arrive as "Yash", "yash" or "यश", products as "chawal" or "चावल". Both are
// turned into a rough Latin spelling with similar sounds merged (h dropped,
// ee→i, e→i, o→u, doubles collapsed), so "यश" and "Yash" both become "yas",
// "चावल" and "Chawal" both "caval", while "Mohan" ("muan") stays apart from
// "Meena" ("mina").

const DEVANAGARI_CONSONANTS = {
  क: 'k', ख: 'k', ग: 'g', घ: 'g', ङ: 'n', च: 'c', छ: 'c', ज: 'j', झ: 'j', ञ: 'n',
  ट: 't', ठ: 't', ड: 'd', ढ: 'd', ण: 'n', त: 't', थ: 't', द: 'd', ध: 'd', न: 'n',
  प: 'p', फ: 'f', ब: 'b', भ: 'b', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v',
  श: 's', ष: 's', स: 's', ह: '',
};
// Letters with a nukta (dot) sound different: ड़ is close to "r".
const NUKTA_SOUNDS = { ड: 'r', ढ: 'r' };
const PRECOMPOSED_NUKTA = { ड़: 'r', ढ़: 'r', क़: 'k', ख़: 'k', ग़: 'g', ज़: 'j', फ़: 'f' };
const VOWEL_SIGNS = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ृ': 'ri', 'ॅ': 'e', 'ॉ': 'o' };
const INDEPENDENT_VOWELS = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऋ: 'ri', ऑ: 'o' };
const HALANT = '्';
const NUKTA = '़';
const ANUSVARA = 'ं';

function devanagariToLatin(word) {
  const chars = [...word];
  let out = '';
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    let consonant = PRECOMPOSED_NUKTA[ch] ?? null;
    if (consonant === null && ch in DEVANAGARI_CONSONANTS) {
      consonant = DEVANAGARI_CONSONANTS[ch];
      if (chars[i + 1] === NUKTA) {
        consonant = NUKTA_SOUNDS[ch] ?? consonant;
        i += 1;
      }
    }
    if (consonant !== null) {
      out += consonant;
      const next = chars[i + 1];
      if (next in VOWEL_SIGNS) {
        out += VOWEL_SIGNS[next];
        i += 1;
      } else if (next === HALANT) {
        i += 1;
      } else if (i < chars.length - 1) {
        // Inherent "a", silent at the end of a word (यश = yash, not yasha).
        out += 'a';
      }
    } else if (ch in INDEPENDENT_VOWELS) {
      out += INDEPENDENT_VOWELS[ch];
    } else if (ch === ANUSVARA) {
      out += 'n';
    }
  }
  return out;
}

function soundAlike(latin) {
  return latin
    .replace(/ee|ii/g, 'i')
    .replace(/oo|uu/g, 'u')
    .replace(/ph/g, 'f')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/q/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/h/g, '')
    .replace(/e/g, 'i')
    .replace(/o/g, 'u')
    .replace(/[^a-z]/g, '')
    .replace(/(.)\1+/g, '$1');
}

// "packets" → "packet", "साड़ियाँ" → "साड़ी": plurals shouldn't block a match.
function stripPlural(word) {
  if (/[ऀ-ॿ]/.test(word)) return word.replace(/(ियाँ|ियां|ियों)$/, 'ी').replace(/(ों|ें)$/, '');
  return word.length > 4 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word;
}

export function phoneticKey(word) {
  const base = stripPlural(word.toLowerCase());
  return soundAlike(/[ऀ-ॿ]/.test(base) ? devanagariToLatin(base) : base);
}

export function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length];
}
