import { sql } from "@vercel/postgres";
import { ensureSchema, getSession, validateMapping, hasDatabase } from "../../../lib/server";
import { readDemoStore, writeDemoStore } from "../../../lib/demoStore";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await ensureSchema();
    const session = getSession(req);
    if (!session || session.role !== "organizer") return res.status(401).json({ error: "Unauthorized" });
    if (!hasDatabase()) {
      const state = readDemoStore();
      if (state.status === "published") {
        return res.status(409).json({ error: "The draw is already published and permanently locked." });
      }
      if (state.status !== "draft" || state.assignments.length !== 25) {
        return res.status(409).json({ error: "Generate a valid draft before publishing." });
      }
      const byName = Object.fromEntries(state.participants.map((participant) => [participant.name, participant]));
      const mapping = Object.fromEntries(state.assignments.map((item) => [
        state.participants.find((participant) => participant.id === item.giverId)?.name,
        state.participants.find((participant) => participant.id === item.recipientId)?.name,
      ]));
      const validation = validateMapping(mapping, byName);
      if (!validation.valid) return res.status(422).json({ error: validation.errors.join(" ") });
      state.status = "published";
      state.publishedAt = new Date().toISOString();
      writeDemoStore(state);
      return res.status(200).json({ ok: true });
    }
    const settings = await sql`SELECT status FROM draw_settings WHERE id = 1`;
    if (settings.rows[0].status === "published") {
      return res.status(409).json({ error: "The draw is already published and permanently locked." });
    }
    if (settings.rows[0].status !== "draft") {
      return res.status(409).json({ error: "Generate a valid draft before publishing." });
    }

    const assignmentRows = await sql`
      SELECT g.name AS giver, r.name AS recipient
      FROM assignments a
      JOIN participants g ON g.id = a.giver_id
      JOIN participants r ON r.id = a.recipient_id
    `;
    const people = await sql`SELECT name, gender FROM participants`;
    const mapping = Object.fromEntries(assignmentRows.rows.map((row) => [row.giver, row.recipient]));
    const byName = Object.fromEntries(people.rows.map((p) => [p.name, p]));
    const validation = validateMapping(mapping, byName);
    if (!validation.valid) return res.status(422).json({ error: validation.errors.join(" ") });

    await sql.begin(async (tx) => {
      const locked = await tx`SELECT status FROM draw_settings WHERE id = 1 FOR UPDATE`;
      if (locked.rows[0].status === "published") throw new Error("The draw is already published.");
      await tx`UPDATE draw_settings SET status = 'published', published_at = NOW() WHERE id = 1`;
    });
    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
