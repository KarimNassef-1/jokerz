import { getSession } from "../../../lib/server";

export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const session = getSession(req);
  if (!session || session.role !== "organizer") return res.status(401).json({ error: "Unauthorized" });
  return res.status(409).json({ error: "This draw is fixed. Update the private Vercel configuration to change assignments." });
}
