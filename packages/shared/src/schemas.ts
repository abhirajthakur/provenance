import { z } from "zod";

export const searchRequestSchema = z.object({
  invention: z.string().min(10, "Please describe your invention in more detail"),
  field: z.string().optional(), // optional keyword hint, e.g. "battery tech"
});
export type SearchRequest = z.infer<typeof searchRequestSchema>;

// One piece of prior art found and verified
export const priorArtItemSchema = z.object({
  patentId: z.string(),
  title: z.string(),
  source: z.enum(["google_patents", "espacenet", "patentsview"]),
  similarity: z.string(), // plain-English explanation, not a raw score
  citationVerified: z.boolean(),
  url: z.string(),
});
export type PriorArtItem = z.infer<typeof priorArtItemSchema>;

export const consideredCandidateSchema = z.object({
  patentId: z.string(),
  title: z.string(),
  source: z.enum(["google_patents", "espacenet", "patentsview"]),
  whyNotRelevant: z.string(),
  url: z.string(),
});
export type ConsideredCandidate = z.infer<typeof consideredCandidateSchema>;

export const searchResponseSchema = z.object({
  sessionId: z.string(),
  noveltyAssessment: z.string(),
  priorArt: z.array(priorArtItemSchema),
  consideredCandidates: z.array(consideredCandidateSchema).optional(),
  confidence: z.enum(["low", "medium", "high"]),
  degraded: z.boolean().optional(),
  unavailableSources: z.array(z.string()).optional(),
});
export type SearchResponse = z.infer<typeof searchResponseSchema>;

export const chatMessageSchema = z.object({
  sessionId: z.string(),
  message: z.string().min(1),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;
