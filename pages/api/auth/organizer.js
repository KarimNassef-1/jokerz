import { setSessionCookie, verifyDashboardPassword } from "../../../lib/server";

export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { password } = req.body || {};
    if (!verifyDashboardPassword(password)) {
      return res.status(401).json({ error: "The organizer password is incorrect." });
    }

    setSessionCookie(res, {
      role: "organizer",
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });
    return res.status(200).json({ authenticated: true });
  } catch (error) {
    console.error("Organizer authentication failed:", error);
    return res.status(503).json({ error: "The organizer dashboard is not configured correctly." });
  }
}
