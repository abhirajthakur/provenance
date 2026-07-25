import type { ConsideredCandidate } from "@provenance/shared";

export function ConsideredCandidates({ items }: { items: ConsideredCandidate[] }) {
  if (items.length === 0) return null;

  return (
    <details>
      <summary>Also considered ({items.length}) — ruled out as not relevant</summary>
      <ul>
        {items.map((item) => (
          <li key={item.patentId}>
            <strong>{item.title}</strong> ({item.patentId})<p>{item.whyNotRelevant}</p>
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="patent-link">
              View full patent →
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
