import { planSearchQueries, synthesizeReport } from "@provenance/ai";
import { withSpan } from "@provenance/observability";
import { verifyClaim } from "@provenance/verification";
import env from "../config/env.js";
import { patentSourceClients } from "../config/patent-sources.js";
import { createSession, savePriorArtResults } from "../repositories/session.repository.js";
import { internalServerError } from "../utils/api-error.js";

import type { PriorArtItem, SearchRequest, SearchResponse } from "@provenance/shared";

const llmKeys = {
  geminiApiKey: env.GEMINI_API_KEY,
  groqApiKey: env.GROQ_API_KEY,
  openrouterApiKey: env.OPENROUTER_API_KEY,
};

export async function performSearch(input: SearchRequest): Promise<SearchResponse> {
  return withSpan("search.perform", async (setAttributes) => {
    setAttributes({ "search.invention_length": input.invention.length });

    const session = await createSession(input.invention, input.field);
    if (!session) throw internalServerError("Failed to create session");

    const plan = await planSearchQueries({ ...llmKeys, invention: input.invention });
    setAttributes({ "search.planned_queries": plan.queries.join(" | ") });

    const resultsPerQuery = await Promise.all(
      plan.queries.flatMap((q) => patentSourceClients.map((client) => client.search(q, 5))),
    );

    const seen = new Set<string>();
    const candidates: {
      patentId: string;
      title: string;
      abstract: string;
      source: PriorArtItem["source"];
    }[] = [];
    for (const results of resultsPerQuery) {
      for (const r of results) {
        if (seen.has(r.patentId)) continue;
        seen.add(r.patentId);
        candidates.push(r);
      }
    }
    setAttributes({ "search.candidate_count": candidates.length });

    const report = await synthesizeReport({ ...llmKeys, invention: input.invention, candidates });

    const relevantItems = report.items.filter((item) => item.relevant);

    const priorArt: PriorArtItem[] = await Promise.all(
      relevantItems.map(async (item) => {
        const candidate = candidates.find((c) => c.patentId === item.patentId);
        if (!candidate) {
          // LLM hallucinated a patent ID that wasn't in the candidate list — treat as unverified
          return {
            patentId: item.patentId,
            title: "(unknown — LLM referenced an ID not in search results)",
            source: "google_patents" as const,
            similarity: item.similarity,
            citationVerified: false,
          };
        }

        const verdict = await verifyClaim({
          ...llmKeys,
          claim: item.similarity,
          sourceText: candidate.abstract,
          patentId: candidate.patentId,
          source: candidate.source,
        });

        return {
          patentId: candidate.patentId,
          title: candidate.title,
          source: candidate.source,
          similarity: item.similarity,
          citationVerified: verdict.verified,
        };
      }),
    );

    setAttributes({ "search.prior_art_count": priorArt.length });
    await savePriorArtResults(session.id, priorArt);

    return {
      sessionId: session.id,
      noveltyAssessment: report.noveltyAssessment,
      priorArt,
      confidence: report.confidence,
    };
  });
}
