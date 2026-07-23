import { citationVerificationCounter, withSpan } from "@provenance/observability";
import { z } from "zod";

import type { LLMClient } from "@provenance/ai";

const verdictSchema = z.object({
  verified: z.boolean(),
  reasoning: z.string(),
});
export type ClaimVerdict = z.infer<typeof verdictSchema>;

export async function verifyClaim(
  llm: LLMClient,
  params: { claim: string; sourceText: string; patentId: string; source: string },
): Promise<ClaimVerdict> {
  return withSpan("verification.check_claim", async (setAttributes) => {
    setAttributes({ "citation.patent_id": params.patentId, "citation.source": params.source });

    const verdict = await llm.generate({
      spanName: "verification.check_claim.llm_call",
      schema: verdictSchema,
      prompt: `You are a strict fact-checker...
CLAIM: "${params.claim}"
ACTUAL ABSTRACT: "${params.sourceText}"
Does the abstract genuinely support this claim?`,
    });

    setAttributes({ "citation.verified": verdict.verified });
    citationVerificationCounter.add(1, {
      result: verdict.verified ? "verified" : "unverified",
      source: params.source,
    });

    return verdict;
  });
}
