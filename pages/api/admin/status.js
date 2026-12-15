import { sql } from "@vercel/postgres";
import { ensureSchema, getSession, hasDatabase } from "../../../lib/server";
import { readDemoStore } from "../../../lib/demoStore";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try {
    await ensureSchema();
    const session = getSession(req);
    if (!session || session.role !== "organizer") return res.status(401).json({ error: "Unauthorized" });
    if (!hasDatabase()) {
      const state = readDemoStore();
      const assignments = state.assignments.map((item) => ({
        giver: state.participants.find((p) => p.id === item.giverId)?.name,
        recipient: state.participants.find((p) => p.id === item.recipientId)?.name,
      }));
      const femaleNames = new Set(state.participants.filter((p) => p.gender === "female").map((p) => p.name));
      const salmaDrawers = assignments.filter((row) => row.recipient === "Salma yasser");
      const validation = {
        noSelf: assignments.every((row) => row.giver !== row.recipient),
        uniqueRecipients: new Set(assignments.map((row) => row.recipient)).size === assignments.length,
        allAssigned: assignments.length === 25,
        salmaYasser: assignments.find((row) => row.giver === "Salma yasser")?.recipient === "Yomna",
        reciprocal: assignments.find((row) => row.giver === "Habeba galal")?.recipient === "ali nagy"
          && assignments.find((row) => row.giver === "ali nagy")?.recipient === "Habeba galal",
        exactFemale: salmaDrawers.length === 1 && femaleNames.has(salmaDrawers[0]?.giver),
      };
      validation.allValid = assignments.length === 25 && Object.values(validation).every(Boolean);
      return res.status(200).json({
        status: state.status,
        generatedAt: state.generatedAt,
        publishedAt: state.publishedAt,
        participantCount: state.participants.length,
        assignmentCount: assignments.length,
        participants: state.participants.map(({ pinHash, ...participant }) => participant),
        assignments,
        validation,
      });
    }
    const settings = await sql`SELECT status, generated_at, published_at FROM draw_settings WHERE id = 1`;
    const participants = await sql`
      SELECT id, name, gender, last_login, login_count
      FROM participants
      ORDER BY name
    `;
    const assignments = await sql`
      SELECT g.name AS giver, r.name AS recipient
      FROM assignments a
      JOIN participants g ON g.id = a.giver_id
      JOIN participants r ON r.id = a.recipient_id
      ORDER BY g.name
    `;
    const state = settings.rows[0];
    const receiverNames = assignments.rows.map((row) => row.recipient);
    const validation = {
      noSelf: assignments.rows.every((row) => row.giver !== row.recipient),
      uniqueRecipients: new Set(receiverNames).size === receiverNames.length,
      allAssigned: assignments.rows.length === 25,
      salmaYasser: assignments.rows.find((row) => row.giver === "Salma yasser")?.recipient === "Yomna",
      reciprocal: assignments.rows.find((row) => row.giver === "Habeba galal")?.recipient === "ali nagy"
        && assignments.rows.find((row) => row.giver === "ali nagy")?.recipient === "Habeba galal",
    };
    const femaleNames = new Set(participants.rows.filter((p) => p.gender === "female").map((p) => p.name));
    const salmaDrawers = assignments.rows.filter((row) => row.recipient === "Salma yasser");
    validation.exactFemale = salmaDrawers.length === 1 && femaleNames.has(salmaDrawers[0].giver);
    validation.allValid = Object.values(validation).every(Boolean);
    return res.status(200).json({
      status: state.status,
      generatedAt: state.generated_at,
      publishedAt: state.published_at,
      participantCount: participants.rows.length,
      assignmentCount: assignments.rows.length,
      participants: participants.rows,
      assignments: assignments.rows,
      validation,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
