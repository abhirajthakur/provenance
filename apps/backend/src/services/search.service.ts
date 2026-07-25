import { planSearchQueries, synthesizeReport } from "@provenance/ai";
import { withSpan } from "@provenance/observability";
import {
  hallucinatedCitationCounter,
  sourceFailureCounter,
} from "@provenance/observability/metrics";
import { verifyClaim } from "@provenance/verification";
import { llm } from "../config/ai.js";
import { patentSourceClients } from "../config/patent-sources.js";
import { createSession, savePriorArtResults } from "../repositories/session.repository.js";
import { internalServerError } from "../utils/api-error.js";

import type { NormalizedPatent } from "@provenance/patent-sources";
import type {
  ConsideredCandidate,
  PriorArtItem,
  SearchRequest,
  SearchResponse,
} from "@provenance/shared";

export async function performSearch(input: SearchRequest): Promise<SearchResponse> {
  return withSpan("search.perform", async (setAttributes) => {
    setAttributes({ "search.invention_length": input.invention.length });

    const session = await createSession(input.invention, input.field);
    if (!session) {
      throw internalServerError("Failed to create session");
    }

    const plan = await planSearchQueries(llm, input.invention);
    setAttributes({ "search.planned_queries": plan.queries.join(" | ") });

    const settled = await Promise.allSettled(
      plan.queries.flatMap((q) => patentSourceClients.map((client) => client.search(q, 5))),
    );

    const resultsPerQuery: NormalizedPatent[][] = [];
    const failedSources: string[] = [];

    settled.forEach((result, i) => {
      if (result.status === "fulfilled") {
        resultsPerQuery.push(result.value);
      } else {
        const client = patentSourceClients[i % patentSourceClients.length];
        failedSources.push(client!.name);
        sourceFailureCounter.add(1, { source: client!.name });
        console.error(
          `[search] source "${client!.name}" failed: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`,
        );
      }
    });

    setAttributes({
      "search.failed_sources": failedSources.join(",") || "none",
      "search.source_failure_count": failedSources.length,
    });

    const seen = new Set<string>();
    const candidates: {
      patentId: string;
      title: string;
      abstract: string;
      source: PriorArtItem["source"];
      url: string;
    }[] = [];
    for (const results of resultsPerQuery) {
      for (const r of results) {
        if (seen.has(r.patentId)) continue;
        seen.add(r.patentId);
        candidates.push(r);
      }
    }
    setAttributes({ "search.candidate_count": candidates.length });

    const report = await synthesizeReport(llm, { invention: input.invention, candidates });

    type Item = (typeof report.items)[number];
    const { relevantItems, notRelevantItems } = report.items.reduce<{
      relevantItems: Item[];
      notRelevantItems: Item[];
    }>(
      (acc, item) => {
        if (item.relevant) {
          acc.relevantItems.push(item);
        } else {
          acc.notRelevantItems.push(item);
        }
        return acc;
      },
      {
        relevantItems: [],
        notRelevantItems: [],
      },
    );

    const consideredCandidates: ConsideredCandidate[] = notRelevantItems
      .map((item) => {
        const candidate = candidates.find((c) => c.patentId === item.patentId);
        if (!candidate) {
          console.warn(
            `[search] LLM referenced a patent ID not in search results: ${item.patentId} — discarding as hallucinated`,
          );
          hallucinatedCitationCounter.add(1, { stage: "synthesis" });
          return null;
        }
        return {
          patentId: candidate.patentId,
          title: candidate.title,
          source: candidate.source,
          whyNotRelevant: item.similarity,
          url: candidate.url,
        };
      })
      .filter((x): x is ConsideredCandidate => x !== null);

    const priorArtResults = await Promise.all(
      relevantItems.map(async (item) => {
        const candidate = candidates.find((c) => c.patentId === item.patentId);
        if (!candidate) {
          console.warn(
            `[search] LLM referenced a patent ID not in search results: ${item.patentId} — discarding as hallucinated`,
          );
          hallucinatedCitationCounter.add(1, { stage: "synthesis" });
          return null; // dropped, not shown to the user as if it were real
        }

        const verdict = await verifyClaim(llm, {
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
          url: candidate.url,
        };
      }),
    );

    const priorArt: PriorArtItem[] = priorArtResults.filter((x): x is PriorArtItem => x !== null);

    setAttributes({ "search.prior_art_count": priorArt.length });
    await savePriorArtResults(session.id, priorArt);

    return {
      sessionId: session.id,
      noveltyAssessment: report.noveltyAssessment,
      priorArt,
      consideredCandidates,
      confidence: report.confidence,
      ...(failedSources.length > 0 && {
        degraded: true,
        unavailableSources: [...new Set(failedSources)],
      }),
    };
  });
}
