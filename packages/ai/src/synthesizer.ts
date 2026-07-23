import { z } from "zod";
import { geminiModel } from "./providers/gemini.js";
import { groqModel } from "./providers/groq.js";
import { openrouterModel } from "./providers/openrouter.js";
import { generateWithFallback } from "./with-fallback.js";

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

export async function synthesizeReport(params: {
  geminiApiKey: string;
  groqApiKey: string;
  openrouterApiKey: string;
  invention: string;
  candidates: { patentId: string; title: string; abstract: string }[];
}): Promise<SynthesizedReport> {
  const candidatesText = params.candidates
    .map((c, i) => `[${i + 1}] ID: ${c.patentId}\nTitle: ${c.title}\nAbstract: ${c.abstract}`)
    .join("\n\n");

  return generateWithFallback({
    spanName: "ai.synthesize_report",
    schema: synthesizedReportSchema,
    prompt: `You are assessing patent novelty. An inventor described their invention, and a search found candidate prior art patents. 
Your job: for EACH candidate, explain specifically how it relates (or doesn't) to the invention, based ONLY on what its abstract actually says — never invent details not present in the abstract.
Mark candidates as not relevant if they only share incidental keywords but aren't actually similar inventions.

Invention description: "${params.invention}"

Candidate patents found:
${candidatesText}

Provide a novelty assessment and, for each candidate patent ID exactly as given, a similarity explanation grounded strictly in its abstract text.`,
    providers: [
      { name: "gemini", model: geminiModel(params.geminiApiKey) },
      { name: "groq", model: groqModel(params.groqApiKey) },
      { name: "openrouter", model: openrouterModel(params.openrouterApiKey) },
    ],
  });
}
