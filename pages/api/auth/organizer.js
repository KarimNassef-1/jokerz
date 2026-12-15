import { sql } from "@vercel/postgres";
import { ensureSchema, setSessionCookie, verifyPin } from "../../../lib/server";
import { verifyOrganizerPin } from "../../../lib/demoStore";
import { hasDatabase } from "../../../lib/server";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await ensureSchema();
    const { name, pin } = req.body || {};
    if (typeof name !== "string" || typeof pin !== "string") {
      return res.status(401).json({ error: "Oops! Santa couldn't verify the organizer." });
    }
    if (!hasDatabase()) {
      if (!verifyOrganizerPin(name, pin)) {
        return res.status(401).json({ error: "Oops! Santa couldn't verify the organizer." });
      }
      setSessionCookie(res, {
        role: "organizer",
        name,
        exp: Date.now() + 12 * 60 * 60 * 1000,
      });
      return res.status(200).json({ authenticated: true });
    }
    const result = await sql`SELECT id, name, pin_hash FROM organizer WHERE name = ${name}`;
    const organizer = result.rows[0];
    if (!organizer || !verifyPin(pin, organizer.pin_hash)) {
      return res.status(401).json({ error: "Oops! Santa couldn't verify the organizer." });
    }
    setSessionCookie(res, {
      role: "organizer",
      organizerId: organizer.id,
      name: organizer.name,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });
    return res.status(200).json({ authenticated: true });
  } catch (error) {
    return res.status(500).json({ error: "A Christmas server error occurred. Please try again." });
  }
}
