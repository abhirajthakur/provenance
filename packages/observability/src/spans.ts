import { SpanStatusCode, trace, type Attributes } from "@opentelemetry/api";

const tracer = trace.getTracer("provenance");

export async function withSpan<T>(
  name: string,
  fn: (setAttributes: (attrs: Attributes) => void) => Promise<T>,
  initialAttributes?: Attributes,
): Promise<T> {
  return tracer.startActiveSpan(name, async (span) => {
    if (initialAttributes) {
      span.setAttributes(initialAttributes);
    }

    const setAttributes = (attrs: Attributes) => span.setAttributes(attrs);

    try {
      const result = await fn(setAttributes);
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (err) {
      span.recordException(err as Error);
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: err instanceof Error ? err.message : "unknown error",
      });
      throw err;
    } finally {
      span.end();
    }
  });
}
