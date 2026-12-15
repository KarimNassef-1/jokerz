import { getParticipantPinHashes, PARTICIPANTS } from "../../../lib/data";
import { getValidatedAssignments, setSessionCookie, verifyPin } from "../../../lib/server";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { name, pin } = req.body || {};
    if (typeof name !== "string" || typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
      return res.status(401).json({ error: "Oops! Santa couldn't verify your identity. Check your name and PIN again!" });
    }
    const participant = PARTICIPANTS.find((person) => person.name === name);
    const hashes = getParticipantPinHashes();
    getValidatedAssignments();
    if (!participant || !verifyPin(pin, hashes[name])) {
      return res.status(401).json({ error: "Oops! Santa couldn't verify your identity. Check your name and PIN again!" });
    }
    setSessionCookie(res, {
      role: "participant",
      name: participant.name,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });
    return res.status(200).json({ authenticated: true, drawPublished: true });
  } catch (error) {
    console.error("Participant authentication failed:", error);
    return res.status(503).json({ error: "The Secret Santa setup is incomplete. Please ask the event host for help." });
  }
}
