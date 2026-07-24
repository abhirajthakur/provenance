import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

export function openrouterModel(apiKey: string): LanguageModel {
  const openrouter = createOpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
  });
  return openrouter("poolside/laguna-m.1:free");
}
