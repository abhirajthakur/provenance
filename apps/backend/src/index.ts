import { startObservability, stopObservability } from "@provenance/observability";
import app from "./app.js";
import env from "./config/env.js";

const server = app.listen(env.PORT, () => {
  startObservability({
    serviceName: "provenance-backend",
    otlpEndpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
  });

  console.log(`Server running on port ${env.PORT}`);
});

async function shutdown() {
  console.log("Shutting down...");

  await stopObservability();

  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

process.on("uncaughtException", (error) => {
  console.error(error);
  process.exit(1);
});

process.on("unhandledRejection", (error) => {
  console.error(error);
  process.exit(1);
});
