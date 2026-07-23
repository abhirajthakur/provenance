import { createGroq } from "@ai-sdk/groq";
import type { LanguageModel } from "ai";

export function groqModel(apiKey: string): LanguageModel {
  const groq = createGroq({ apiKey });
  return groq("llama-3.3-70b-versatile");
}
