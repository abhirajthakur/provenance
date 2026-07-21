import { BigQuery } from "@google-cloud/bigquery";
import { withSpan } from "@provenance/observability";

import type { NormalizedPatent, PatentSourceClient } from "../types.js";

function getCredentials() {
  const base64 = process.env.GCP_CREDENTIALS_BASE64;
  if (!base64) {
    throw new Error("Missing GCP_CREDENTIALS_BASE64 env var");
  }
  const json = Buffer.from(base64, "base64").toString("utf-8");
  return JSON.parse(json);
}

const bigquery = new BigQuery({
  projectId: process.env.GCP_PROJECT_ID,
  credentials: getCredentials(),
});

// const bigquery = new BigQuery({
//   projectId: process.env.GCP_PROJECT_ID,
//   keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
// });

export const bigqueryPatentsClient: PatentSourceClient = {
  name: "google_patents",

  async search(query: string, limit = 10): Promise<NormalizedPatent[]> {
    return withSpan("patent_sources.bigquery_patents_search", async (setAttributes) => {
      setAttributes({ "search.query": query, "search.limit": limit });

      // split into individual significant words instead of one exact phrase
      const keywords = query
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2); // drop tiny/common words like "a", "in"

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
