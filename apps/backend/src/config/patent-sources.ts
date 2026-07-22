import { createBigQueryPatentsClient } from "@provenance/patent-sources";
import { dbQueryCache } from "../repositories/query-cache.repository.js";
import env from "./env.js";

export const bigqueryPatentsClient = createBigQueryPatentsClient(
  {
    projectId: env.GCP_PROJECT_ID,
    credentialsBase64: env.GCP_CREDENTIALS_BASE64,
  },
  dbQueryCache,
);
