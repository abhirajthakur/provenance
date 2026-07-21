import { z } from "zod";

// What the user sends when they describe their invention
export const SearchRequestSchema = z.object({
  invention: z.string().min(10, "Please describe your invention in more detail"),
  field: z.string().optional(), // optional keyword hint, e.g. "battery tech"
});
export type SearchRequest = z.infer<typeof SearchRequestSchema>;

// One piece of prior art found and verified
export const PriorArtItemSchema = z.object({
  patentId: z.string(),
  title: z.string(),
  source: z.enum(["pqai", "espacenet", "lens"]),
  similarity: z.string(), // plain-English explanation, not a raw score
  citationVerified: z.boolean(),
});
export type PriorArtItem = z.infer<typeof PriorArtItemSchema>;

// The full report returned after a search
export const SearchResponseSchema = z.object({
  sessionId: z.string(),
  noveltyAssessment: z.string(),
  priorArt: z.array(PriorArtItemSchema),
  confidence: z.enum(["low", "medium", "high"]),
});
export type SearchResponse = z.infer<typeof SearchResponseSchema>;

export const ChatMessageSchema = z.object({
  sessionId: z.string(),
  message: z.string().min(1),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;
