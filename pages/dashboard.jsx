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

  const revealedCount = participants.filter((participant) => participant.drew).length;
  const pendingCount = participants.length - revealedCount;

  return (
    <main className="dashboard christmas-dashboard">
      <ChristmasAmbience />
      <header className="dashboard-header">
        <div className="dashboard-brand">
          <img className="christmas-logo dashboard-logo" src="/kidzania-christmas-logo.png" alt="KidZania Christmas" />
          <div>
            <p className="eyebrow">KIDZANIA · JOKERZ</p>
            <h1>Live Draw Status</h1>
            <p>Only gifts opened by participants appear here. Updates every 5 seconds.</p>
          </div>
        </div>
        <button className="outline-button" type="button" onClick={signOut}>SIGN OUT</button>
      </header>
      {error && <div className="error-message dashboard-error" role="alert">{error} Displayed results may be out of date.</div>}
      <section className="dashboard-summary" aria-label="Reveal summary">
        <article>
          <span className="summary-icon">✦</span>
          <div><strong>{participants.length}</strong><small>Participants</small></div>
        </article>
        <article className="summary-revealed">
          <span className="summary-icon">🎁</span>
          <div><strong>{revealedCount}</strong><small>Gifts opened</small></div>
        </article>
        <article>
          <span className="summary-icon">❄</span>
          <div><strong>{pendingCount}</strong><small>Still waiting</small></div>
        </article>
      </section>
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE CHRISTMAS DRAW</p>
            <h2>Participant status</h2>
          </div>
          <span className="live-badge"><i /> LIVE</span>
        </div>
        <div className="table-wrap">
          <table aria-live="polite">
            <thead>
              <tr><th>Participant</th><th>Draw</th><th>Received from</th><th>Status</th></tr>
            </thead>
            <tbody>
              {participants.map((participant) => (
                <tr key={participant.name}>
                  <td className="participant-name"><span className="name-ornament" aria-hidden="true">✦</span>{participant.name}</td>
                  <td><span className={participant.drew ? "draw-value revealed" : "draw-value pending"}>{participant.drew || "Waiting..."}</span></td>
                  <td><span className={participant.drawnBy.length ? "draw-value revealed" : "draw-value pending"}>{participant.drawnBy.length ? participant.drawnBy.join(", ") : "Waiting..."}</span></td>
                  <td><span className={participant.drew ? "status-pill opened" : "status-pill"}>{participant.drew ? "Opened" : "Pending"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
