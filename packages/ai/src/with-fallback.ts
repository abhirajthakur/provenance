import { withSpan } from "@provenance/observability";
import { allProvidersFailedCounter } from "@provenance/observability/metrics";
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
    const attempts: { provider: string; error: string }[] = [];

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
        const message = err instanceof Error ? err.message : String(err);
        attempts.push({ provider: provider!.name, error: message });
        console.warn(`[llm] provider "${provider!.name}" failed: ${message}`);
        continue;
      }
    }

    setAttributes({
      "llm.all_providers_failed": true,
      "llm.attempt_errors": JSON.stringify(attempts),
    });

    allProvidersFailedCounter.add(1);

    throw new Error(
      `All LLM providers failed:\n${attempts.map((a) => `- ${a.provider}: ${a.error}`).join("\n")}`,
    );
  });
}
