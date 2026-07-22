import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { LanguageModel } from "ai";

export function geminiModel(apiKey: string): LanguageModel {
  const google = createGoogleGenerativeAI({ apiKey });
  return google("gemini-2.5-flash");
}
