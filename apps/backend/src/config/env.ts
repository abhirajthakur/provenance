import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().default(8000),
  NODE_ENV: z.enum(["development", "production"]).default("development"),

  DATABASE_URL: z.string().nonempty(),

  OTEL_EXPORTER_OTLP_ENDPOINT: z.url().default("http://localhost:4318"),

  GEMINI_API_KEY: z.string(),
  GROQ_API_KEY: z.string(),
  OPENROUTER_API_KEY: z.string(),

  GCP_PROJECT_ID: z.string().nonempty("GCP_PROJECT_ID is required"),
  GCP_CREDENTIALS_BASE64: z.string().nonempty("GCP_CREDENTIALS_BASE64 is required"),

  EPO_OPS_CONSUMER_KEY: z.string().optional().default(""),
  EPO_OPS_CONSUMER_SECRET: z.string().optional().default(""),
  USPTO_ODP_API_KEY: z.string().optional().default(""),
});

const env = envSchema.parse(process.env);

export default env;
