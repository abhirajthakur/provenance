import { metrics, type Attributes } from "@opentelemetry/api";

function lazyCounter(name: string, options: { description: string }) {
  let counter: ReturnType<ReturnType<typeof metrics.getMeter>["createCounter"]> | null = null;

  return {
    add(value: number, attributes?: Attributes) {
      if (!counter) {
        // deferred until first real use — guaranteed to run after startObservability()
        // has already registered the real MeterProvider, since that only happens
        // once the server actually starts handling requests
        const meter = metrics.getMeter("provenance");
        counter = meter.createCounter(name, options);
      }
      counter.add(value, attributes);
    },
  };
}

export const citationVerificationCounter = lazyCounter("citation_verification_total", {
  description: "Count of citation checks, labeled by result (verified/unverified)",
});

export const searchRefinementCounter = lazyCounter("search_refinement_total", {
  description: "Count of times the agent decided initial search results were insufficient",
});

export const sourceResultCountHistogram = lazyCounter("source_result_count", {
  description: "Number of results returned per patent source query",
});

export const llmFallbackCounter = lazyCounter("llm_fallback_trigger_total", {
  description: "Count of times a fallback LLM provider was used after the primary failed",
});

export const sourceLatencyHistogram = lazyCounter("source_api_latency_seconds", {
  description: "Latency of external patent source API calls",
});

export const cacheHitCounter = lazyCounter("patent_source_cache_hit_total", {
  description: "Count of patent source queries served from cache",
});

export const hallucinatedCitationCounter = lazyCounter("hallucinated_citation_total", {
  description: "Count of LLM-referenced patent IDs that did not exist in actual search results",
});

export const allProvidersFailedCounter = lazyCounter("llm_all_providers_failed_total", {
  description: "Count of requests where every LLM provider in the fallback chain failed",
});

export const sourceFailureCounter = lazyCounter("patent_source_failure_total", {
  description: "Count of patent source search failures, labeled by source",
});
