import { withSpan } from "@provenance/observability";
import { bigqueryPatentsClient } from "../config/patent-sources.js";
import { createSession, savePriorArtResults } from "../repositories/session.repository.js";
import { internalServerError } from "../utils/api-error.js";

import type { PriorArtItem, SearchRequest, SearchResponse } from "@provenance/shared";

export async function performSearch(input: SearchRequest): Promise<SearchResponse> {
  return withSpan("search.perform", async (setAttributes) => {
    setAttributes({ "search.invention_length": input.invention.length });

    const session = await createSession(input.invention, input.field);
    if (!session) {
      throw internalServerError("Failed to create session");
    }

    // naive query for now — this is exactly what @provenance/ai will replace later
    const rawResults = await bigqueryPatentsClient.search(input.invention, 10);

    const priorArt: PriorArtItem[] = rawResults.map((r) => ({
      patentId: r.patentId,
      title: r.title,
      source: r.source,
      similarity: "Not yet assessed — LLM synthesis not wired in yet",
      citationVerified: false, // no verification step exists yet — this is honest, not a stub lie
    }));

    setAttributes({ "search.prior_art_count": priorArt.length });

    await savePriorArtResults(session.id, priorArt);

    const response: SearchResponse = {
      sessionId: session.id,
      noveltyAssessment: `Found ${priorArt.length} potentially related patents. AI synthesis not yet implemented.`,
      priorArt,
      confidence: "low",
    };

    return response;
  });
}
