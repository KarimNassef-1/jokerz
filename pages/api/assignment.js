import { sql } from "@vercel/postgres";
import { ensureSchema, getSession, hasDatabase } from "../../lib/server";
import { readDemoStore } from "../../lib/demoStore";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try {
    await ensureSchema();
    const session = getSession(req);
    if (!session || session.role !== "participant") return res.status(401).json({ error: "Unauthorized" });
    if (!hasDatabase()) {
      const state = readDemoStore();
      if (state.status !== "published") {
        return res.status(403).json({ error: "Santa is still preparing your Christmas surprise." });
      }
      const assignment = state.assignments.find((item) => item.giverId === session.participantId);
      if (!assignment) return res.status(404).json({ error: "Your mission has not been assigned yet." });
      const recipient = state.participants.find((item) => item.id === assignment.recipientId);
      return res.status(200).json({ recipient: recipient?.name });
    }
    const settings = await sql`SELECT status FROM draw_settings WHERE id = 1`;
    if (settings.rows[0]?.status !== "published") {
      return res.status(403).json({ error: "Santa is still preparing your Christmas surprise." });
    }
    const result = await sql`
      SELECT r.name AS recipient
      FROM assignments a
      JOIN participants g ON g.id = a.giver_id
      JOIN participants r ON r.id = a.recipient_id
      WHERE g.id = ${session.participantId}
    `;
    if (!result.rows[0]) return res.status(404).json({ error: "Your mission has not been assigned yet." });
    return res.status(200).json({ recipient: result.rows[0].recipient });
  } catch (error) {
    return res.status(500).json({ error: "A Christmas server error occurred." });
  }
}
