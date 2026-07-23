import { z } from "zod";
import { geminiModel, groqModel, openrouterModel, generateWithFallback } from "@provenance/ai";
import { withSpan, citationVerificationCounter } from "@provenance/observability";

const verdictSchema = z.object({
  verified: z.boolean().describe("True only if the source text genuinely supports the claim"),
  reasoning: z.string().describe("1 sentence explaining the verdict"),
});
export type ClaimVerdict = z.infer<typeof verdictSchema>;

export async function verifyClaim(params: {
  geminiApiKey: string;
  groqApiKey: string;
  openrouterApiKey: string;
  claim: string;
  sourceText: string;
  patentId: string;
  source: string;
}): Promise<ClaimVerdict> {
  return withSpan("verification.check_claim", async (setAttributes) => {
    setAttributes({ "citation.patent_id": params.patentId, "citation.source": params.source });

    const verdict = await generateWithFallback({
      spanName: "verification.check_claim.llm_call",
      schema: verdictSchema,
      prompt: `You are a strict fact-checker. Below is a CLAIM someone made about a patent, and the patent's actual ABSTRACT text. Determine if the abstract genuinely supports the claim — be strict. If the claim states something the abstract doesn't actually say or contradicts, mark it unverified.

CLAIM: "${params.claim}"

ACTUAL ABSTRACT: "${params.sourceText}"

Does the abstract genuinely support this claim?`,
      providers: [
        { name: "gemini", model: geminiModel(params.geminiApiKey) },
        { name: "groq", model: groqModel(params.groqApiKey) },
        { name: "openrouter", model: openrouterModel(params.openrouterApiKey) },
      ],
    });

    setAttributes({ "citation.verified": verdict.verified });
    citationVerificationCounter.add(1, {
      result: verdict.verified ? "verified" : "unverified",
      source: params.source,
    });

    return verdict;
  });
}
