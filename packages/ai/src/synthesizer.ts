import { z } from "zod";
import type { LLMClient } from "./create-llm.js";

const synthesizedReportSchema = z.object({
  noveltyAssessment: z
    .string()
    .describe("2-4 sentence plain-English overview of how novel the invention appears"),
  confidence: z.enum(["low", "medium", "high"]),
  items: z.array(
    z.object({
      patentId: z.string().describe("Must exactly match one of the provided patent IDs"),
      similarity: z
        .string()
        .describe(
          "1-2 sentence explanation of how this specific patent relates to the invention, citing what the abstract actually says",
        ),
      relevant: z
        .boolean()
        .describe(
          "Whether this patent is genuinely relevant, or just a keyword-match false positive",
        ),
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
    prompt: `You are assessing patent novelty. An inventor described their invention, and a search found candidate prior art patents. Your job: for EACH candidate, explain specifically how it relates (or doesn't) to the invention, based ONLY on what its abstract actually says — never invent details not present in the abstract.

IMPORTANT: You must ONLY reference patent IDs exactly as they appear in the candidate list below. Do NOT invent, guess, or fabricate any patent ID under any circumstances.

A patent is only "relevant" (relevant: true) if it addresses the SAME core function or product category as the invention — not merely because it shares an incidental keyword. A vehicle Bluetooth key, a tire-pressure sensor with a wireless module, or a vehicle-to-vehicle data link are NOT relevant to a headphone invention just because they mention "Bluetooth" or "wireless" — mark these relevant: false. Only mark relevant: true if the candidate is a genuinely competing or analogous invention someone would cite in a real patent examination — same product type, or directly addressing the same technical problem.

Invention description: "${params.invention}"

Candidate patents found:
${candidatesText}

Provide a novelty assessment and, for each candidate patent ID exactly as given, a similarity explanation grounded strictly in its abstract text, and whether it is genuinely relevant under the strict standard above.`,
  });
}
