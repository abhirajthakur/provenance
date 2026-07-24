import { useState } from "react";
import { ConsideredCandidates } from "./components/ConsideredCandidates";
import { DegradedBanner } from "./components/DegradedBanner";
import { PriorArtList } from "./components/PriorArtList";
import { SearchForm } from "./components/SearchForm";
import { searchInvention } from "./lib/api";

import type { SearchResponse } from "@provenance/shared";

function App() {
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(invention: string) {
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await searchInvention({ invention });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main>
      <p className="eyebrow">Patent Prior-Art Search</p>
      <h1>Provenance</h1>
      <p className="subhead">
        Check if your invention is genuinely novel — with every claim verified against real patents.
      </p>

      <SearchForm onSubmit={handleSubmit} isLoading={isLoading} />

      {error && <p className="error">{error}</p>}

      {result && (
        <section>
          {result.degraded && result.unavailableSources && (
            <DegradedBanner unavailableSources={result.unavailableSources} />
          )}

          <h2>Novelty Assessment</h2>
          <p>{result.noveltyAssessment}</p>
          <p>Confidence: {result.confidence}</p>

          <h2>Prior Art Found</h2>
          <PriorArtList items={result.priorArt} />

          {result.consideredCandidates && (
            <ConsideredCandidates items={result.consideredCandidates} />
          )}
        </section>
      )}
    </main>
  );
}

export default App;
