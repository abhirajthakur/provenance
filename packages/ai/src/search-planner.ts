import { z } from "zod";
import { geminiModel } from "./providers/gemini.js";
import { groqModel } from "./providers/groq.js";
import { openrouterModel } from "./providers/openrouter.js";
import { generateWithFallback } from "./with-fallback.js";

const searchPlanSchema = z.object({
  reasoning: z.string(),
  queries: z.array(z.string()).min(2).max(4),
});
export type SearchPlan = z.infer<typeof searchPlanSchema>;

export async function planSearchQueries(params: {
  geminiApiKey: string;
  groqApiKey: string;
  openrouterApiKey: string;
  invention: string;
}): Promise<SearchPlan> {
  return generateWithFallback({
    spanName: "ai.plan_search_queries",
    schema: searchPlanSchema,
    prompt: `You are helping search patent databases for prior art related to an invention...
Invention description: "${params.invention}"...`,
    providers: [
      { name: "gemini", model: geminiModel(params.geminiApiKey) },
      { name: "groq", model: groqModel(params.groqApiKey) },
      { name: "openrouter", model: openrouterModel(params.openrouterApiKey) },
    ],
  });
}
