import { withSpan } from "@provenance/observability";
import { citationVerificationCounter } from "@provenance/observability/metrics";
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
      prompt: `You are a strict fact-checker. Below is a CLAIM someone made about a patent, and the patent's actual ABSTRACT text. Determine if the abstract genuinely supports the claim — be strict. If the claim states something the abstract doesn't actually say or contradicts, mark it unverified.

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
