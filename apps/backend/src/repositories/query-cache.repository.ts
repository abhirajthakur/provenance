import { and, eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { queryCache } from "../db/schema.js";

import type { NormalizedPatent, QueryCache } from "@provenance/patent-sources";

export const dbQueryCache: QueryCache = {
  async get(source, queryText) {
    const [row] = await db
      .select()
      .from(queryCache)
      .where(and(eq(queryCache.source, source as any), eq(queryCache.queryText, queryText)));

    return row ? (row.responseData as NormalizedPatent[]) : null;
  },

  async set(source, queryText, data) {
    await db.insert(queryCache).values({
      source: source as any,
      queryText,
      responseData: data,
    });
  },
};
