import { z } from "zod";
import type { LLMClient } from "./create-llm.js";

const SearchPlanSchema = z.object({
  reasoning: z.string(),
  queries: z.array(z.string()).min(2).max(4),
});
export type SearchPlan = z.infer<typeof SearchPlanSchema>;

export async function planSearchQueries(llm: LLMClient, invention: string): Promise<SearchPlan> {
  return llm.generate({
    spanName: "ai.plan_search_queries",
    schema: SearchPlanSchema,
    prompt: `You are helping search patent databases for prior art related to an invention.

Invention description: "${invention}"

Break this invention down into 2-4 distinct keyword search queries...`,
  });
}
