const STOPWORDS = new Set([
  "with", "and", "the", "for", "that", "this", "from", "into", "using",
  "based", "such", "have", "has", "are", "was", "were", "can", "will",
]);

export function extractKeywords(query: string, maxKeywords = 3): string[] {
  const keywords = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));

  // prefer longer, more specific words when trimming down
  return keywords
    .sort((a, b) => b.length - a.length)
    .slice(0, maxKeywords);
}
