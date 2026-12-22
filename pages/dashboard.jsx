import { useCallback, useEffect, useState } from "react";
import ChristmasAmbience from "../components/ChristmasAmbience";

export default function Dashboard() {
  const [authorized, setAuthorized] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const refreshDashboard = useCallback(async () => {
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      if (response.status === 401) {
        setAuthorized(false);
        return;
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load live reveal status.");
      if (!Array.isArray(data.participants)) throw new Error("The dashboard returned invalid status data.");

      setParticipants(data.participants);
      setAuthorized(true);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (authorized === null) {
      refreshDashboard();
      return undefined;
    }
    if (!authorized) return undefined;

    const interval = window.setInterval(refreshDashboard, 5000);
    return () => window.clearInterval(interval);
  }, [authorized, refreshDashboard]);

  async function signIn(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/organizer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to sign in.");
      setPassword("");
      setAuthorized(true);
      await refreshDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Unable to sign out. Please try again.");
      setParticipants([]);
      setAuthorized(false);
    } catch (err) {
      setError(err.message);
    }
  }

  if (authorized !== true) {
    return (
      <main className="christmas-page form-page">
        <ChristmasAmbience />
        <section className="login-card">
          <img className="christmas-logo login-logo" src="/kidzania-christmas-logo.png" alt="KidZania Christmas" />
          <p className="eyebrow">ORGANIZER ACCESS</p>
          <h1>LIVE DRAW STATUS</h1>
          {authorized === null && !error ? (
            <p className="support">Checking organizer access...</p>
          ) : (
            <form onSubmit={signIn}>
              <label htmlFor="dashboard-password">Organizer password</label>
              <input
                id="dashboard-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              {error && <div className="error-message" role="alert">{error}</div>}
              <button className="primary-button" type="submit" disabled={loading}>
                {loading ? "CHECKING..." : "OPEN DASHBOARD"}
              </button>
            </form>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">KIDZANIA · JOKERZ</p>
          <h1>Live Secret Santa Status</h1>
          <p>Only gifts opened by participants appear here. Updates every 5 seconds.</p>
        </div>
        <button className="outline-button" type="button" onClick={signOut}>SIGN OUT</button>
      </header>
      {error && <div className="error-message dashboard-error" role="alert">{error} Displayed results may be out of date.</div>}
      <section className="dashboard-section">
        <h2>Participant status</h2>
        <div className="table-wrap">
          <table aria-live="polite">
            <thead>
              <tr><th>Participant</th><th>Draws</th><th>Drawn by</th></tr>
            </thead>
            <tbody>
              {participants.map((participant) => (
                <tr key={participant.name}>
                  <td>{participant.name}</td>
                  <td>{participant.drew || "Not revealed yet"}</td>
                  <td>{participant.drawnBy.length ? participant.drawnBy.join(", ") : "Not drawn yet"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
