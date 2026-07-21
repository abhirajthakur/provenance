import { BigQuery } from "@google-cloud/bigquery";
import { withSpan } from "@provenance/observability";

import type { NormalizedPatent, PatentSourceClient } from "../types.js";

export type BigQueryPatentsConfig = {
  projectId: string;
  credentialsBase64: string;
};

function decodeCredentials(base64: string) {
  const json = Buffer.from(base64, "base64").toString("utf-8");
  return JSON.parse(json);
}

export function createBigQueryPatentsClient(config: BigQueryPatentsConfig): PatentSourceClient {
  const bigquery = new BigQuery({
    projectId: config.projectId,
    credentials: decodeCredentials(config.credentialsBase64),
  });

  return {
    name: "google_patents",
    async search(query: string, limit = 10): Promise<NormalizedPatent[]> {
      return withSpan("patent_sources.bigquery_patents_search", async (setAttributes) => {
        setAttributes({ "search.query": query, "search.limit": limit });

        const keywords = query
          .toLowerCase()
          .split(/\s+/)
          .filter((w) => w.length > 2);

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
            AND (${conditions})
          LIMIT @limit
        `;

        const [rows] = await bigquery.query({ query: sql, params });

        const results: NormalizedPatent[] = rows.map((row: any) => ({
          patentId: row.publication_number,
          title: row.title ?? "(no title)",
          abstract: row.abstract ?? "",
          source: "google_patents",
          publicationDate: row.publication_date ? String(row.publication_date) : null,
          url: `https://patents.google.com/patent/${row.publication_number}`,
        }));

        setAttributes({ "search.result_count": results.length });
        return results;
      });
    },
  };
}
