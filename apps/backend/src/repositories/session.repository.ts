import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { messages, priorArtResults, sessions } from "../db/schema.js";

import type { PriorArtItem } from "@provenance/shared";

export async function createSession(invention: string, field?: string) {
  const [session] = await db.insert(sessions).values({ invention, field }).returning();
  return session;
}

export async function savePriorArtResults(sessionId: string, items: PriorArtItem[]) {
  if (items.length === 0) {
    return;
  }

  await db.insert(priorArtResults).values(
    items.map((item) => ({
      sessionId,
      patentId: item.patentId,
      title: item.title,
      source: item.source,
      similarity: item.similarity,
      citationVerified: item.citationVerified,
    })),
  );
}

export async function findSessionById(sessionId: string) {
  const [session] = await db.select().from(sessions).where(eq(sessions.id, sessionId));
  return session;
}

export async function addMessage(sessionId: string, role: "user" | "assistant", content: string) {
  await db.insert(messages).values({ sessionId, role, content });
}
