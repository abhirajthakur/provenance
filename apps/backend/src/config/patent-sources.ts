import { createBigQueryPatentsClient, createEspacenetClient } from "@provenance/patent-sources";
import { dbQueryCache } from "../repositories/query-cache.repository.js";
import env from "./env.js";

export const bigqueryPatentsClient = createBigQueryPatentsClient(
  { projectId: env.GCP_PROJECT_ID, credentialsBase64: env.GCP_CREDENTIALS_BASE64 },
  dbQueryCache,
);

export const espacenetClient = createEspacenetClient(
  { consumerKey: env.EPO_OPS_CONSUMER_KEY, consumerSecret: env.EPO_OPS_CONSUMER_SECRET },
  dbQueryCache,
);

export const patentSourceClients = [bigqueryPatentsClient, espacenetClient];
