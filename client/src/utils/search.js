// Case-insensitive "contains" match on a name. Good enough for a shop's few hundred rows.
export function matchesSearch(name, query) {
  const needle = query.trim().toLowerCase();
  return needle === '' || name.toLowerCase().includes(needle);
}
