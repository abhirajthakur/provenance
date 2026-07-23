import { startObservability } from "@provenance/observability";
import env from "./config/env.js";

startObservability({
  serviceName: "provenance-backend",
  otlpEndpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
});

import app from "./app.js";

app.listen(env.PORT, () => {
  console.log(`Server is running on port ${env.PORT}`);
});
