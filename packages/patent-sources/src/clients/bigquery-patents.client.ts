import { extractKeywords } from "../keyword-utils.js";
import { BigQuery } from "@google-cloud/bigquery";
import { withSpan } from "@provenance/observability";
import { cacheLookupCounter } from "@provenance/observability/metrics";

import type { NormalizedPatent, PatentSourceClient, QueryCache } from "../types.js";

export type BigQueryPatentsConfig = {
  projectId: string;
  credentialsBase64: string;
};

function decodeCredentials(base64: string) {
  return JSON.parse(Buffer.from(base64, "base64").toString("utf-8"));
}

export function createBigQueryPatentsClient(
  config: BigQueryPatentsConfig,
  cache: QueryCache,
): PatentSourceClient {
  const bigquery = new BigQuery({
    projectId: config.projectId,
    credentials: decodeCredentials(config.credentialsBase64),
  });

  return {
    name: "google_patents",
    async search(query: string, limit = 10): Promise<NormalizedPatent[]> {
      return withSpan("patent_sources.bigquery_patents_search", async (setAttributes) => {
        const normalizedQuery = query.trim().toLowerCase();
        setAttributes({ "search.query": normalizedQuery, "search.limit": limit });

        const cached = await cache.get("google_patents", normalizedQuery);
        if (cached) {
          setAttributes({ "search.cache_hit": true, "search.result_count": cached.length });
          cacheLookupCounter.add(1, { source: "google_patents", hit: "true" });
          return cached;
        }

        cacheLookupCounter.add(1, { source: "google_patents", hit: "false" });
        setAttributes({ "search.cache_hit": false });

        const keywords = extractKeywords(normalizedQuery);
        const conditions = keywords
          .map(
            (_, i) =>
              `LOWER(title_localized[SAFE_OFFSET(0)].text) LIKE @kw${i} OR LOWER(abstract_localized[SAFE_OFFSET(0)].text) LIKE @kw${i}`,
          )
          .join(" OR ");

        const params: Record<string, string | number> = { limit };
        keywords.forEach((kw, i) => {
          params[`kw${i}`] = `%${kw}%`;
        });

        const sql = `
          SELECT
            publication_number,
            title_localized[SAFE_OFFSET(0)].text AS title,
            abstract_localized[SAFE_OFFSET(0)].text AS abstract,
            publication_date,
            country_code
          FROM \`patents-public-data.patents.publications\`
          WHERE title_localized[SAFE_OFFSET(0)].text IS NOT NULL
            AND publication_date > 20050101
            AND (${conditions})
          LIMIT @limit
        `;

        const [rows] = await bigquery.query({
          query: sql,
          params,
        });

        const results: NormalizedPatent[] = rows.map((row: any) => ({
          patentId: row.publication_number,
          title: row.title ?? "(no title)",
          abstract: row.abstract ?? "",
          source: "google_patents",
          publicationDate: row.publication_date ? String(row.publication_date) : null,
          url: `https://patents.google.com/patent/${row.publication_number}`,
        }));

        setAttributes({ "search.result_count": results.length });
        await cache.set("google_patents", normalizedQuery, results);

        return results;
      });
    },
  };
}
