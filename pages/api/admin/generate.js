import { sql } from "@vercel/postgres";
import { ensureSchema, generateDraw, getSession, validateMapping, hasDatabase } from "../../../lib/server";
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
        return res.status(409).json({ error: "The published draw is locked and cannot be regenerated." });
      }
      const names = state.participants.map((participant) => participant.name);
      const byName = Object.fromEntries(state.participants.map((participant) => [participant.name, participant]));
      const femaleNames = state.participants
        .filter((participant) => participant.gender === "female" && participant.name !== "Salma yasser")
        .map((participant) => participant.name);
      let mapping = null;
      for (let attempt = 0; attempt < 5000 && !mapping; attempt++) {
        const female = femaleNames[Math.floor(Math.random() * femaleNames.length)];
        if (female === "Habeba galal") continue;
        const candidate = {
          "Salma yasser": "Yomna",
          "Habeba galal": "ali nagy",
          "ali nagy": "Habeba galal",
          [female]: "Salma yasser",
        };
        const fixedGivers = new Set(Object.keys(candidate));
        const fixedRecipients = new Set(Object.values(candidate));
        const remainingGivers = names.filter((name) => !fixedGivers.has(name)).sort(() => Math.random() - 0.5);
        const remainingRecipients = names.filter((name) => !fixedRecipients.has(name)).sort(() => Math.random() - 0.5);
        const used = new Set(fixedRecipients);
        const solve = (index) => {
          if (index === remainingGivers.length) return true;
          const giver = remainingGivers[index];
          for (const recipient of remainingRecipients) {
            if (used.has(recipient) || recipient === giver) continue;
            candidate[giver] = recipient;
            used.add(recipient);
            if (solve(index + 1)) return true;
            used.delete(recipient);
            delete candidate[giver];
          }
          return false;
        };
        if (solve(0) && validateMapping(candidate, byName).valid) mapping = candidate;
      }
      if (!mapping) return res.status(422).json({ error: "Could not generate a valid randomized draw with all fixed constraints." });
      state.assignments = Object.entries(mapping).map(([giverName, recipientName]) => ({
        giverId: byName[giverName].id,
        recipientId: byName[recipientName].id,
      }));
      state.status = "draft";
      state.generatedAt = new Date().toISOString();
      state.publishedAt = null;
      writeDemoStore(state);
      return res.status(200).json({ ok: true });
    }
    const settings = await sql`SELECT status FROM draw_settings WHERE id = 1`;
    if (settings.rows[0].status === "published") {
      return res.status(409).json({ error: "The published draw is locked and cannot be regenerated." });
    }

    const mapping = await generateDraw();
    const people = await sql`SELECT name, gender FROM participants`;
    const byName = Object.fromEntries(people.rows.map((p) => [p.name, p]));
    const validation = validateMapping(mapping, byName);
    if (!validation.valid) return res.status(422).json({ error: validation.errors.join(" ") });

    await sql.begin(async (tx) => {
      await tx`DELETE FROM assignments`;
      for (const [giverName, recipientName] of Object.entries(mapping)) {
        await tx`
          INSERT INTO assignments (giver_id, recipient_id)
          SELECT g.id, r.id
          FROM participants g, participants r
          WHERE g.name = ${giverName} AND r.name = ${recipientName}
        `;
      }
      await tx`
        UPDATE draw_settings
        SET status = 'draft', generated_at = NOW(), published_at = NULL
        WHERE id = 1
      `;
    });
    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
