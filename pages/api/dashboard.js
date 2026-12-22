import { buildRevealStatus } from "../../lib/dashboard";
import { getRecordedReveals } from "../../lib/firebase";
import { getSession } from "../../lib/server";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  res.setHeader("Cache-Control", "private, no-store, max-age=0");

  try {
    const session = getSession(req);
    if (!session || session.role !== "organizer") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const reveals = await getRecordedReveals();
    return res.status(200).json({ participants: buildRevealStatus(reveals) });
  } catch (error) {
    console.error("Dashboard status lookup failed:", error);
    return res.status(503).json({ error: "Unable to load live reveal status. Please try again." });
  }
}
