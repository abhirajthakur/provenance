const STOPWORDS = new Set([
  "with", "and", "the", "for", "that", "this", "from", "into", "using",
  "based", "such", "have", "has", "are", "was", "were", "can", "will",
]);

export function extractKeywords(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}
