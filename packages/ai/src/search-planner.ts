import { z } from "zod";
import type { LLMClient } from "./create-llm.js";


const searchPlanSchema = z.object({
  reasoning: z.string().describe("Brief explanation of the search strategy"),
  queries: z
    .array(z.string())
    .min(2)
    .max(4)
    .describe("2-4 distinct keyword search queries covering different aspects of the invention"),
});
export type SearchPlan = z.infer<typeof searchPlanSchema>;

export async function planSearchQueries(llm: LLMClient, invention: string): Promise<SearchPlan> {
  return llm.generate({
    spanName: "ai.plan_search_queries",
    schema: searchPlanSchema,
    prompt: `You are helping search patent databases for prior art related to an invention.

Invention description: "${invention}"

Break this invention down into 2-4 distinct keyword search queries that would find related patents in a keyword-based patent search engine. Each query should focus on a different technical aspect or component of the invention (e.g., the mechanism, the material, the application/use case). Use concise technical terms, not full sentences — these are search queries, not descriptions.`,
  });
}
