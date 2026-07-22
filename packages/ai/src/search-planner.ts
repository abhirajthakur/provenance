import { llmFallbackCounter, withSpan } from "@provenance/observability";
import { generateText, Output } from "ai";
import { z } from "zod";
import { geminiModel } from "./providers/gemini.js";
import { groqModel } from "./providers/groq.js";
import { openrouterModel } from "./providers/openrouter.js";

const searchPlanSchema = z.object({
  reasoning: z.string().describe("Brief explanation of the search strategy"),
  queries: z
    .array(z.string())
    .min(2)
    .max(4)
    .describe("2-4 distinct keyword search queries covering different aspects of the invention"),
});

export type SearchPlan = z.infer<typeof searchPlanSchema>;

export async function planSearchQueries(params: {
  geminiApiKey: string;
  groqApiKey: string;
  openrouterApiKey: string;
  invention: string;
}): Promise<SearchPlan> {
  return withSpan("ai.plan_search_queries", async (setAttributes) => {
    const prompt = `You are helping search patent databases for prior art related to an invention.
Invention description: "${params.invention}"
Break this invention down into 2-4 distinct keyword search queries that would find related patents in a keyword-based patent search engine. Each query should focus on a different technical aspect or component of the invention. Use concise technical terms, not full sentences.`;

    const providers = [
      { name: "gemini", model: geminiModel(params.geminiApiKey) },
      { name: "groq", model: groqModel(params.groqApiKey) },
      { name: "openrouter", model: openrouterModel(params.openrouterApiKey) },
    ];

    let lastError: unknown;
    for (let i = 0; i < providers.length; i++) {
      const provider = providers[i];
      try {
        const { output } = await generateText({
          model: provider!.model,
          prompt,
          output: Output.object({
            schema: searchPlanSchema,
          }),
          telemetry: { isEnabled: true },
        });

        setAttributes({
          "gen_ai.system": provider!.name,
          "search_plan.query_count": output.queries.length,
        });

        if (i > 0) {
          llmFallbackCounter.add(1, { fell_back_to: provider!.name });
        }

        return output;
      } catch (err) {
        lastError = err;
        continue;
      }
    }

    throw new Error(
      `All LLM providers failed. Last error: ${lastError instanceof Error ? lastError.message : String(lastError)}`,
    );
  });
}
