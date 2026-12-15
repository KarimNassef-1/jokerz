import { getSession, getValidatedAssignments } from "../../lib/server";
import { PARTICIPANTS } from "../../lib/data";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try {
    const session = getSession(req);
    if (!session || session.role !== "participant") return res.status(401).json({ error: "Unauthorized" });
    const mapping = getValidatedAssignments();
    if (!PARTICIPANTS.some((participant) => participant.name === session.name)) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    return res.status(200).json({ recipient: mapping[session.name] });
  } catch (error) {
    console.error("Assignment lookup failed:", error);
    return res.status(503).json({ error: "The Secret Santa draw is not ready yet. Please ask the event host for help." });
  }
}
