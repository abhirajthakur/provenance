import { createLLM } from "@provenance/ai";
import env from "./env.js";

export const llm = createLLM({
  geminiApiKey: env.GEMINI_API_KEY,
  groqApiKey: env.GROQ_API_KEY,
  openrouterApiKey: env.OPENROUTER_API_KEY,
});
