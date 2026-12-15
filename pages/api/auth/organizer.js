import { getOrganizerPinHash, ORGANIZER_NAME } from "../../../lib/data";
import { getValidatedAssignments, setSessionCookie, verifyPin } from "../../../lib/server";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { name, pin } = req.body || {};
    if (typeof name !== "string" || typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
      return res.status(401).json({ error: "Oops! Santa couldn't verify the organizer." });
    }
    getValidatedAssignments();
    if (name !== ORGANIZER_NAME || !verifyPin(pin, getOrganizerPinHash())) {
      return res.status(401).json({ error: "Oops! Santa couldn't verify the organizer." });
    }
    setSessionCookie(res, {
      role: "organizer",
      name: ORGANIZER_NAME,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });
    return res.status(200).json({ authenticated: true });
  } catch (error) {
    console.error("Organizer authentication failed:", error);
    return res.status(503).json({ error: "Secret Santa sign-in is not configured yet. Please contact the organizer." });
  }
}
