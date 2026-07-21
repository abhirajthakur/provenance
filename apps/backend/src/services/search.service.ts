import { withSpan } from "@provenance/observability";
import { createSession } from "../repositories/session.repository.js";

import type { SearchRequest, SearchResponse } from "@provenance/shared";

export async function performSearch(input: SearchRequest): Promise<SearchResponse> {
  return withSpan("search.perform", async (setAttributes) => {
    setAttributes({ "search.invention_length": input.invention.length });

    const sessionId = crypto.randomUUID();
    await createSession(sessionId);

    const response: SearchResponse = {
      sessionId,
      noveltyAssessment: "placeholder — pipeline not wired yet",
      priorArt: [],
      confidence: "low",
    };

    return response;
  });
}
