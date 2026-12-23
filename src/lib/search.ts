/** Each word can match anywhere, so "gel mija" and "cruz ana" both work. An empty search matches everything. */
export function matches(text: string, query: string) {
  const inside = text.toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => inside.includes(word));
}
