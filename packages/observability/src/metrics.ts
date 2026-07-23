import { metrics } from "@opentelemetry/api";

const meter = metrics.getMeter("provenance");

export const citationVerificationCounter = meter.createCounter("citation_verification_total", {
  description: "Count of citation checks, labeled by result (verified/unverified)",
});

export const searchRefinementCounter = meter.createCounter("search_refinement_total", {
  description: "Count of times the agent decided initial search results were insufficient",
});

export const sourceResultCountHistogram = meter.createHistogram("source_result_count", {
  description: "Number of results returned per patent source query",
});

export const llmFallbackCounter = meter.createCounter("llm_fallback_trigger_total", {
  description: "Count of times a fallback LLM provider was used after the primary failed",
});

export const sourceLatencyHistogram = meter.createHistogram("source_api_latency_seconds", {
  description: "Latency of external patent source API calls",
});

export const cacheLookupCounter = meter.createCounter("patent_source_cache_lookup_total", {
  description: "Cache lookups per patent source query, labeled by hit/miss",
});

export const sourceFailureCounter = meter.createCounter("patent_source_failure_total", {
  description: "Count of patent source search failures, labeled by source",
});

export const hallucinatedCitationCounter = meter.createCounter("hallucinated_citation_total", {
  description: "Count of LLM-referenced patent IDs that did not exist in actual search results",
});
