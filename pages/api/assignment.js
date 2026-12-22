import { getSession, getValidatedAssignments } from "../../lib/server";
import { PARTICIPANTS } from "../../lib/data";
import { recordReveal } from "../../lib/firebase";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const session = getSession(req);
    if (!session || session.role !== "participant") return res.status(401).json({ error: "Unauthorized" });
    const mapping = getValidatedAssignments();
    if (!PARTICIPANTS.some((participant) => participant.name === session.name)) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    await recordReveal(session.name, mapping[session.name]);
    return res.status(200).json({ recipient: mapping[session.name] });
  } catch (error) {
    console.error("Assignment reveal failed:", error);
    return res.status(503).json({ error: "Unable to record your reveal right now. Please try again or ask the event host for help." });
  }
}
