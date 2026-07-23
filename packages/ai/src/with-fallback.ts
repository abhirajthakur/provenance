import { withSpan } from "@provenance/observability";
import { llmFallbackCounter } from "@provenance/observability/metrics";
import { generateText, Output } from "ai";

import type { LanguageModel } from "ai";
import type { ZodType } from "zod";

export type ProviderEntry = { name: string; model: LanguageModel };

export async function generateWithFallback<T>(params: {
  providers: ProviderEntry[];
  prompt: string;
  schema: ZodType<T>;
  spanName: string;
}): Promise<T> {
  return withSpan(params.spanName, async (setAttributes) => {
    let lastError: unknown;

    for (let i = 0; i < params.providers.length; i++) {
      const provider = params.providers[i];
      try {
        const { output } = await generateText({
          model: provider!.model,
          prompt: params.prompt,
          output: Output.object({
            schema: params.schema,
          }),
          telemetry: { isEnabled: true },
        });

        setAttributes({ "gen_ai.system": provider!.name });

        if (i > 0) {
          llmFallbackCounter.add(1, { fell_back_to: provider!.name });
        }

        return output;
      } catch (err) {
        lastError = err;
        continue;
      }
    }

    throw new Error(
      `All LLM providers failed. Last error: ${lastError instanceof Error ? lastError.message : String(lastError)}`,
    );
  });
}
