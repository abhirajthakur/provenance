import { withSpan } from "@provenance/observability";
import { createSession, savePriorArtResults } from "../repositories/session.repository.js";
import { internalServerError } from "../utils/api-error.js";

import type { SearchRequest, SearchResponse } from "@provenance/shared";

export async function performSearch(input: SearchRequest): Promise<SearchResponse> {
  return withSpan("search.perform", async (setAttributes) => {
    setAttributes({ "search.invention_length": input.invention.length });

    const session = await createSession(input.invention, input.field);
    if (!session) {
      throw internalServerError("Failed to create session for search");
    }

    const response: SearchResponse = {
      sessionId: session.id,
      noveltyAssessment: "placeholder — pipeline not wired yet",
      priorArt: [],
      confidence: "low",
    };

    await savePriorArtResults(session.id, response.priorArt);

    return response;
  });
}
