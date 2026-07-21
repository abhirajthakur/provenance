// Filled in properly once we build the DB step (Postgres + Drizzle).
// For now, this keeps the service layer decoupled from storage details
// so we can swap the implementation later without touching services/controllers.

export async function createSession(sessionId: string) {
  console.log(`[session.repository] would create session ${sessionId}`);
  return { sessionId };
}
