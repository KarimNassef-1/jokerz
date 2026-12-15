import { sql } from "@vercel/postgres";
import { ensureSchema, hasDatabase, setSessionCookie, verifyPin } from "../../../lib/server";
import { readDemoStore, writeDemoStore, verifyParticipantPin } from "../../../lib/demoStore";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await ensureSchema();
    const { name, pin } = req.body || {};
    if (typeof name !== "string" || typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
      return res.status(401).json({ error: "Oops! Santa couldn't verify your identity. Check your name and PIN again!" });
    }
    if (!hasDatabase()) {
      const participant = verifyParticipantPin(name, pin);
      if (!participant) {
        return res.status(401).json({ error: "Oops! Santa couldn't verify your identity. Check your name and PIN again!" });
      }
      const state = readDemoStore();
      const stored = state.participants.find((item) => item.id === participant.id);
      stored.last_login = new Date().toISOString();
      stored.login_count += 1;
      writeDemoStore(state);
      setSessionCookie(res, {
        role: "participant",
        participantId: participant.id,
        name: participant.name,
        exp: Date.now() + 12 * 60 * 60 * 1000,
      });
      if (state.status !== "published") {
        return res.status(200).json({
          authenticated: true,
          drawPublished: false,
          error: "Santa is still preparing your Christmas surprise. Come back when the organizer announces the draw!",
        });
      }
      return res.status(200).json({ authenticated: true, drawPublished: true });
    }
    const forwarded = req.headers["x-forwarded-for"];
    const ip = (typeof forwarded === "string" ? forwarded.split(",")[0] : req.socket?.remoteAddress) || "unknown";
    const identity = `${name}:${ip}`;
    const attempts = await sql`
      SELECT COUNT(*)::int AS count
      FROM login_attempts
      WHERE identity = ${identity} AND attempted_at > NOW() - INTERVAL '10 minutes'
    `;
    if (attempts.rows[0].count >= 5) {
      return res.status(429).json({ error: "Too many attempts. Please wait before trying again." });
    }
    const result = await sql`SELECT id, name, pin_hash FROM participants WHERE name = ${name}`;
    const participant = result.rows[0];
    if (!participant || !verifyPin(pin, participant.pin_hash)) {
      await sql`INSERT INTO login_attempts (identity) VALUES (${identity})`;
      return res.status(401).json({ error: "Oops! Santa couldn't verify your identity. Check your name and PIN again!" });
    }
    await sql`
      UPDATE participants
      SET last_login = NOW(), login_count = login_count + 1
      WHERE id = ${participant.id}
    `;
    setSessionCookie(res, {
      role: "participant",
      participantId: participant.id,
      name: participant.name,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });
    const settings = await sql`SELECT status FROM draw_settings WHERE id = 1`;
    if (settings.rows[0]?.status !== "published") {
      return res.status(200).json({
        authenticated: true,
        drawPublished: false,
        error: "Santa is still preparing your Christmas surprise. Come back when the organizer announces the draw!",
      });
    }
    return res.status(200).json({ authenticated: true, drawPublished: true });
  } catch (error) {
    return res.status(500).json({ error: "A Christmas server error occurred. Please try again." });
  }
}
