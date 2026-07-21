import { startObservability } from "@provenance/observability";
import app from "./app.js";
import env from "./config/env.js";

startObservability({
  serviceName: "provenance-backend",
  otlpEndpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
});

app.listen(env.PORT, () => {
  console.log(`Server is running on port ${env.PORT}`);
});
