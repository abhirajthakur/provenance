import { geminiModel } from "./providers/gemini.js";
import { groqModel } from "./providers/groq.js";
import { openrouterModel } from "./providers/openrouter.js";
import { generateWithFallback } from "./with-fallback.js";

import type { ZodType } from "zod";
import type { ProviderEntry } from "./with-fallback.js";

export type LLMKeys = {
  geminiApiKey: string;
  groqApiKey: string;
  openrouterApiKey: string;
};

export function createLLM(keys: LLMKeys) {
  const providers: ProviderEntry[] = [
    { name: "gemini", model: geminiModel(keys.geminiApiKey) },
    { name: "groq", model: groqModel(keys.groqApiKey) },
    { name: "openrouter", model: openrouterModel(keys.openrouterApiKey) },
  ];

  return {
    generate<T>(params: { spanName: string; prompt: string; schema: ZodType<T> }): Promise<T> {
      return generateWithFallback({ ...params, providers });
    },
  };
}

export type LLMClient = ReturnType<typeof createLLM>;
