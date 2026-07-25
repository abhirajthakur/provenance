import type { PriorArtItem } from "@provenance/shared";

export function PriorArtList({ items }: { items: PriorArtItem[] }) {
  if (items.length === 0) {
    return <p className="prior-art-empty">No genuinely relevant prior art found.</p>;
  }

  return (
    <ul className="prior-art-list">
      {items.map((item) => (
        <li key={item.patentId} className="prior-art-card">
          <div className={`stamp ${item.citationVerified ? "stamp-verified" : "stamp-unverified"}`}>
            {item.citationVerified ? "Verified" : "Unverified"}
          </div>
          <div className="prior-art-body">
            <span className="prior-art-title">{item.title}</span>
            <span className="prior-art-meta">
              {item.patentId} · {item.source}
            </span>
            <p className="prior-art-similarity">{item.similarity}</p>
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="patent-link">
              View full patent →
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}
