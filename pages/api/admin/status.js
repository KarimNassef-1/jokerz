import { getSession, getValidatedAssignments, validateMapping } from "../../../lib/server";
import { PARTICIPANTS } from "../../../lib/data";

export default function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const session = getSession(req);
  if (!session || session.role !== "organizer") return res.status(401).json({ error: "Unauthorized" });
  try {
    const assignments = getValidatedAssignments();
    const validation = validateMapping(assignments);
    return res.status(200).json({
      status: "published",
      participantCount: PARTICIPANTS.length,
      assignmentCount: Object.keys(assignments).length,
      participants: PARTICIPANTS,
      assignments: Object.entries(assignments).map(([giver, recipient]) => ({ giver, recipient })),
      validation: {
        noSelf: validation.valid,
        uniqueRecipients: validation.valid,
        allAssigned: validation.valid,
        salmaYasser: assignments["Salma yasser"] === "Yomna",
        reciprocal: assignments["Habeba galal"] === "ali nagy" && assignments["ali nagy"] === "Habeba galal",
        exactFemale: validation.valid,
        allValid: validation.valid,
      },
    });
  } catch (error) {
    console.error("Organizer draw status failed:", error);
    return res.status(503).json({ error: "The fixed draw is not configured correctly. Please contact the organizer." });
  }
}
