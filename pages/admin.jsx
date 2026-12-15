import { useEffect, useState } from "react";

export default function Admin() {
  const [authenticated, setAuthenticated] = useState(null);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);

  async function checkSession() {
    const response = await fetch("/api/me");
    if (response.ok) {
      const me = await response.json();
      if (me.role === "organizer") setAuthenticated(true);
      else setAuthenticated(false);
    } else {
      setAuthenticated(false);
    }
  }

  async function loadStatus() {
    const response = await fetch("/api/admin/status");
    if (response.ok) setData(await response.json());
  }

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    if (authenticated) loadStatus();
  }, [authenticated]);

  async function login(event) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/auth/organizer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, pin }),
    });
    const result = await response.json();
    if (!response.ok) setError(result.error);
    else setAuthenticated(true);
  }

  async function generate() {
    setBusy(true);
    setError("");
    const response = await fetch("/api/admin/generate", { method: "POST" });
    const result = await response.json();
    if (!response.ok) setError(result.error);
    await loadStatus();
    setBusy(false);
  }

  async function publish() {
    if (!window.confirm("Are you sure you want to publish the Secret Santa draw? Once published, assignments cannot be changed.")) return;
    setBusy(true);
    setError("");
    const response = await fetch("/api/admin/publish", { method: "POST" });
    const result = await response.json();
    if (!response.ok) setError(result.error);
    await loadStatus();
    setBusy(false);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
  }

  if (authenticated === null) return <main className="christmas-page form-page"><div className="loading">Preparing organizer area...</div></main>;

  if (!authenticated) {
    return (
      <main className="christmas-page form-page">
        <section className="login-card organizer-login">
          <p className="eyebrow">PRIVATE ORGANIZER AREA</p>
          <h1>JOKERZ DASHBOARD</h1>
          <form onSubmit={login}>
            <label htmlFor="organizer-name">Organizer name</label>
            <input id="organizer-name" value={name} onChange={(event) => setName(event.target.value)} required />
            <label htmlFor="organizer-pin">Organizer PIN</label>
            <input id="organizer-pin" type="password" inputMode="numeric" maxLength="4" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))} required />
            {error && <div className="error-message">{error}</div>}
            <button className="primary-button" type="submit">ENTER ORGANIZER AREA</button>
          </form>
        </section>
      </main>
    );
  }

  const statusLabel = data?.status === "published" ? "Published" : data?.status === "draft" ? "Draft generated" : "Not generated";

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div><p className="eyebrow">JOKERZ SECRET SANTA</p><h1>Organizer Dashboard</h1></div>
        <button className="outline-button" onClick={logout}>LOG OUT</button>
      </header>
      {error && <div className="error-message dashboard-error">{error}</div>}
      {data && (
        <>
          <section className="stats-grid">
            <article><span>{data.participantCount}</span><small>Participants</small></article>
            <article><span>{statusLabel}</span><small>Draw status</small></article>
            <article><span>{data.assignmentCount}</span><small>Assignments</small></article>
            <article><span>{data.participants.filter((p) => p.last_login).length}</span><small>Logged in</small></article>
          </section>
          <section className="dashboard-actions">
            <button className="primary-button" onClick={generate} disabled={busy || data.status === "published"}>
              {busy ? "WORKING..." : "GENERATE DRAW"}
            </button>
            <button className="publish-button" onClick={publish} disabled={busy || data.status !== "draft" || data.status === "published"}>
              PUBLISH DRAW
            </button>
          </section>
          {data.assignments.length > 0 && (
            <section className="dashboard-section">
              <h2>Assignment validation</h2>
              <div className="validation-grid">
                {[
                  ["No self-assignments", data.validation.noSelf],
                  ["Unique recipients", data.validation.uniqueRecipients],
                  ["All 25 assigned", data.validation.allAssigned],
                  ["Salma yasser → Yomna", data.validation.salmaYasser],
                  ["Habeba galal ↔ ali nagy", data.validation.reciprocal],
                  ["Exactly one female → Salma yasser", data.validation.exactFemale],
                  ["All 25 assignments valid", data.validation.allValid],
                ].map(([label, valid]) => (
                  <div className={valid ? "valid" : "invalid"} key={label}><span>{valid ? "✓" : "!"}</span>{label}</div>
                ))}
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Giver</th><th>Recipient</th></tr></thead>
                  <tbody>{data.assignments.map((row) => <tr key={row.giver}><td>{row.giver}</td><td>{row.recipient}</td></tr>)}</tbody>
                </table>
              </div>
            </section>
          )}
          <section className="dashboard-section">
            <h2>Participant login activity</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Participant</th><th>Status</th><th>Login count</th></tr></thead>
                <tbody>{data.participants.map((participant) => (
                  <tr key={participant.id}>
                    <td>{participant.name}</td>
                    <td>{participant.last_login ? "Logged in" : "Not yet"}</td>
                    <td>{participant.login_count}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
