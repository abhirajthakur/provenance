import { startObservability } from "@provenance/observability";
import app from "./app.js";
import env from "./config/env.js";

startObservability("provenance-backend");

app.listen(env.PORT, () => {
  console.log(`Server is running on port ${env.PORT}`);
});
