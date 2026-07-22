import { boolean, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  invention: text("invention").notNull(),
  field: text("field"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => sessions.id),
  role: text("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const priorArtResults = pgTable("prior_art_results", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => sessions.id),
  patentId: text("patent_id").notNull(),
  title: text("title").notNull(),
  source: text("source", { enum: ["google_patents", "espacenet", "patentsview"] }).notNull(),
  similarity: text("similarity").notNull(),
  citationVerified: boolean("citation_verified").notNull(),
  rawSourceData: jsonb("raw_source_data"), // cache of the full API response, for the "don't re-hit rate-limited APIs" reason we discussed
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const queryCache = pgTable("query_cache", {
  id: uuid("id").primaryKey().defaultRandom(),
  source: text("source", { enum: ["google_patents", "espacenet", "patentsview"] }).notNull(),
  queryText: text("query_text").notNull(),
  responseData: jsonb("response_data").notNull(),
  fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
});
