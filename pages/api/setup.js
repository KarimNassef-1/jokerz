import { setupDatabase } from "../../lib/server";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!process.env.SETUP_TOKEN || req.headers["x-setup-token"] !== process.env.SETUP_TOKEN) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    await setupDatabase();
    return res.status(200).json({ ok: true, mode: process.env.POSTGRES_URL ? "database" : "local-demo" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
