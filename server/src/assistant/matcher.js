import { HONORIFICS } from './lexicon.js';
import { editDistance, phoneticKey } from './text.js';

// Resolves a spoken name ("yash", "यश", "sharma ji") to records from the catalogue.
//
//   resolved  — exactly one best match
//   ambiguous — several equally good matches, with `candidates`
//   unknown   — nothing matched, with close `suggestions`
//
// Scoring: whole name equal (3) > spoken words are the start of the name (2) >
// every spoken word appears somewhere in the name (1). "tel" or "mustard oil"
// finds "Sarson Tel (Mustard Oil)", while "dal" (Toor Dal, Moong Dal) is ambiguous.

function nameKeys(name) {
  return name
    .toLowerCase()
    .split(/[\s()\-]+/)
    .filter((word) => word && !HONORIFICS.has(word))
    .map(phoneticKey)
    .filter(Boolean);
}

function score(queryKeys, recordKeys) {
  if (queryKeys.length === 0 || recordKeys.length === 0) return 0;
  if (queryKeys.join(' ') === recordKeys.join(' ')) return 3;
  if (queryKeys.every((word, i) => recordKeys[i] === word)) return 2;
  if (queryKeys.every((word) => recordKeys.includes(word))) return 1;
  return 0;
}

export function matchName(queryWords, records) {
  const queryKeys = queryWords.filter((word) => !HONORIFICS.has(word)).map(phoneticKey).filter(Boolean);
  if (queryKeys.length === 0) return { status: 'unknown', suggestions: [] };

  const scored = records
    .map((record) => ({ record, score: score(queryKeys, nameKeys(record.name)) }))
    .filter((entry) => entry.score > 0);

  if (scored.length === 0) {
    // Near misses for the "did you mean" options: first word within one sound.
    const first = queryKeys[0];
    const suggestions = records
      .filter((record) => {
        const words = nameKeys(record.name);
        return words.some((word) => word.length > 1 && editDistance(word, first) <= 1);
      })
      .slice(0, 3);
    return { status: 'unknown', suggestions };
  }

  const best = Math.max(...scored.map((entry) => entry.score));
  const top = scored.filter((entry) => entry.score === best).map((entry) => entry.record);
  return top.length === 1 ? { status: 'resolved', record: top[0] } : { status: 'ambiguous', candidates: top.slice(0, 5) };
}
