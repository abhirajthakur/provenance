import { planSearchQueries } from "@provenance/ai";
import { withSpan } from "@provenance/observability";
import env from "../config/env.js";
import { patentSourceClients } from "../config/patent-sources.js";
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

    const plan = await planSearchQueries({
      geminiApiKey: env.GEMINI_API_KEY,
      groqApiKey: env.GROQ_API_KEY,
      openrouterApiKey: env.OPENROUTER_API_KEY,
      invention: input.invention,
    });
    setAttributes({ "search.planned_queries": plan.queries.join(" | ") });

    const resultsPerQuery = await Promise.all(
      plan.queries.flatMap((q) => patentSourceClients.map((client) => client.search(q, 5))),
    );

    const seen = new Set<string>();
    const priorArt: PriorArtItem[] = [];

    for (const results of resultsPerQuery) {
      for (const r of results) {
        if (seen.has(r.patentId)) continue;
        seen.add(r.patentId);
        priorArt.push({
          patentId: r.patentId,
          title: r.title,
          source: r.source,
          similarity: "Not yet assessed — synthesis step not wired in yet",
          citationVerified: false,
        });
      }
    }
    setAttributes({ "search.prior_art_count": priorArt.length });
    await savePriorArtResults(session.id, priorArt);

    const response: SearchResponse = {
      sessionId: session.id,
      noveltyAssessment: `Searched using ${plan.queries.length} query angles (${plan.reasoning}). Found ${priorArt.length} unique related patents. AI synthesis not yet implemented.`,
      priorArt,
      confidence: "low",
    };

    return response;
  });
}
