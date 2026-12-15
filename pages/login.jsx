import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import ChristmasAmbience from "../components/ChristmasAmbience";

export default function Login() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [participants, setParticipants] = useState([]);

  useEffect(() => {
    fetch("/api/participants")
      .then((response) => response.json())
      .then((data) => setParticipants(data.participants || []))
      .catch(() => setParticipants([]));
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, pin }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (data.drawPublished) {
        router.push("/reveal");
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError(err.message || "Oops! Santa couldn't verify your identity. Check your name and PIN again!");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="christmas-page form-page">
      <ChristmasAmbience />
      <section className="login-card">
        <button className="back-link" onClick={() => router.push("/")}>← Back to Christmas</button>
        <img className="christmas-logo login-logo" src="/kidzania-christmas-logo.png" alt="KidZania Christmas" />
        <p className="logo-caption">KIDZANIA EDITION</p>
        <p className="eyebrow">JOKERZ TEAM · KIDZANIA</p>
        <h1>JOKERZ SECRET SANTA</h1>
        <p className="subtitle">Christmas is coming to KidZania!</p>
        <p className="support">One team. One Christmas. One mystery gift.</p>
        <form onSubmit={submit}>
          <label htmlFor="participant-name">Select your name</label>
          <select id="participant-name" value={name} onChange={(event) => setName(event.target.value)} required>
            <option value="">Choose a participant</option>
            {participants.map((participantName) => (
              <option key={participantName} value={participantName}>{participantName}</option>
            ))}
          </select>
          <label htmlFor="participant-pin">Enter your 4-digit PIN</label>
          <input
            id="participant-pin"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4}"
            maxLength="4"
            placeholder="••••"
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
            required
          />
          {error && <div className="error-message" role="alert">{error}</div>}
          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? "CHECKING MAGIC..." : "ENTER THE CHRISTMAS MAGIC"}
          </button>
        </form>
      </section>
    </main>
  );
}
