import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().default(8000),
  NODE_ENV: z.enum(["development", "production"]).default("development"),

  DATABASE_URL: z.string().nonempty(),

  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().url().default("http://localhost:4318"),

  GEMINI_API_KEY: z.string(),
  GROQ_API_KEY: z.string(),
  OPENROUTER_API_KEY: z.string(),
});

const env = envSchema.parse(process.env);

export default env;
