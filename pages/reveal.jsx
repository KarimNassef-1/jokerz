import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import ChristmasAmbience from "../components/ChristmasAmbience";

export default function Reveal() {
  const router = useRouter();
  const [stage, setStage] = useState(1);
  const [name, setName] = useState("");
  const [recipient, setRecipient] = useState("");
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const me = await fetch("/api/me");
        if (!me.ok) return router.replace("/login");
        const meData = await me.json();
        setName(meData.name);
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, [router]);

  async function openGift() {
    setError("");
    setOpening(true);
    try {
      const [response] = await Promise.all([
        fetch("/api/assignment", { method: "POST" }),
        new Promise((resolve) => window.setTimeout(resolve, 900)),
      ]);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to reveal your mission.");
      setRecipient(data.recipient);
      setStage(3);
    } catch (err) {
      setError(err.message);
      setOpening(false);
    }
  }

  if (error && !name) {
    return (
      <main className="christmas-page reveal-page">
        <ChristmasAmbience />
        <section className="reveal-card"><div className="error-message">{error}</div></section>
      </main>
    );
  }

  return (
    <main className="christmas-page reveal-page">
      <ChristmasAmbience />
      {stage === 3 && <div className="confetti" aria-hidden="true">{Array.from({ length: 40 }).map((_, i) => <i key={i} />)}</div>}
      <section className={`reveal-card stage-${stage}`}>
        <img className="christmas-logo reveal-logo" src="/kidzania-christmas-logo.png" alt="KidZania Christmas" />
        {stage === 1 && (
          <>
            <p className="eyebrow">YOUR CHRISTMAS MISSION</p>
            <h1>Welcome, <span>{name || "Jokerz Friend"}!</span></h1>
            <p className="reveal-subtitle">Santa has a special mission for you this Christmas...</p>
            <button className="primary-button" onClick={() => setStage(2)}>CONTINUE</button>
          </>
        )}
        {stage === 2 && (
          <>
            <div className={`gift-box ${opening ? "opening" : ""}`} aria-label="Christmas gift">
              <div className="gift-lid"><span /></div>
              <div className="gift-body"><span /></div>
            </div>
            <p className="mission-copy">Somewhere in the Jokerz team, there's someone waiting for a special Christmas surprise.</p>
            {error && <div className="error-message" role="alert">{error}</div>}
            <button className="primary-button" onClick={openGift} disabled={opening}>OPEN MY GIFT</button>
          </>
        )}
        {stage === 3 && (
          <>
            <p className="eyebrow">YOUR SECRET SANTA MISSION!</p>
            <p className="reveal-label">THIS CHRISTMAS, YOU'RE SHOPPING FOR...</p>
            <h1 className="recipient-name">🎁 {recipient || "..." } 🎁</h1>
            <p className="reveal-subtitle">Your mission is to make their Christmas special!</p>
            <button className="primary-button" onClick={() => setStage(4)}>I'VE GOT MY MISSION!</button>
          </>
        )}
        {stage === 4 && (
          <>
            <div className="golden-star">★</div>
            <h1 className="final-heading">KEEP THE MAGIC SECRET</h1>
            <p className="final-copy">Choose a gift, wrap it with love, and keep your identity a secret!</p>
            <p className="secret-copy">Don't tell anyone who you got. That's the magic of Secret Santa!</p>
            <div className="final-message">
              <strong>THE BEST GIFTS AREN'T JUST WRAPPED. THEY'RE THOUGHTFUL.</strong>
              <span>Happy Holidays, Jokerz Team! ❤️</span>
              <small>— KidZania Christmas Celebration</small>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
