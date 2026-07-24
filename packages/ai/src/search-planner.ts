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

Break this invention down into 2-4 distinct keyword search queries that would find related patents in a keyword-based patent search engine.

Each query MUST include a term identifying the invention's core product/domain (e.g. "headphone", "earbud") — never generate a query using only generic technical terms (like "wireless" or "bluetooth" alone) that could match products in a completely unrelated field. Each query should combine the domain anchor with one specific technical aspect (the mechanism, material, or use-case).

Keep each query to 2-3 essential keywords maximum. Do not string together 4+ words — pick the single most distinctive domain term plus 1-2 specific technical terms. Longer queries are matched too strictly and will miss real, relevant patents that use slightly different wording.

Use concise technical terms, not full sentences.

Example: for "a smart water bottle that changes color when too hot", good queries are "water bottle thermochromic" and "bottle color temperature indicator" — NOT "water bottle color changing temperature indicator system" (too many words, too strict), and NOT "temperature sensing" alone (too generic, matches unrelated fields).`,
  });
}
