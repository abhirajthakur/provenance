import { z } from "zod";
import type { LLMClient } from "./create-llm.js";

const synthesizedReportSchema = z.object({
  noveltyAssessment: z.string(),
  confidence: z.enum(["low", "medium", "high"]),
  items: z.array(
    z.object({
      patentId: z.string(),
      similarity: z.string(),
      relevant: z.boolean(),
    }),
  ),
});
export type SynthesizedReport = z.infer<typeof synthesizedReportSchema>;

export async function synthesizeReport(
  llm: LLMClient,
  params: {
    invention: string;
    candidates: { patentId: string; title: string; abstract: string }[];
  },
): Promise<SynthesizedReport> {
  const candidatesText = params.candidates
    .map((c, i) => `[${i + 1}] ID: ${c.patentId}\nTitle: ${c.title}\nAbstract: ${c.abstract}`)
    .join("\n\n");

  return llm.generate({
    spanName: "ai.synthesize_report",
    schema: synthesizedReportSchema,
    prompt: `You are assessing patent novelty...
Invention description: "${params.invention}"
Candidate patents found:
${candidatesText}...`,
  });
}
