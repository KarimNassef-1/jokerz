import { useRouter } from "next/router";
import ChristmasAmbience from "../components/ChristmasAmbience";

export default function Home() {
  const router = useRouter();
  return (
    <main className="christmas-page landing-page">
      <ChristmasAmbience />
      <section className="landing-card">
        <img className="christmas-logo" src="/kidzania-christmas-logo.png" alt="KidZania Christmas" />
        <p className="logo-caption">KIDZANIA EDITION</p>
        <div className="tree-scene" aria-label="Decorated Christmas tree">
          <div className="star">★</div>
          <div className="tree tree-top" />
          <div className="tree tree-middle" />
          <div className="tree tree-bottom" />
          <div className="trunk" />
          <div className="gift gift-one" />
          <div className="gift gift-two" />
        </div>
        <p className="festive-divider" aria-hidden="true">✦ &nbsp; ❄ &nbsp; ✦</p>
        <p className="eyebrow">ONE TEAM · ONE CHRISTMAS · ONE MYSTERY GIFT</p>
        <h1>JOKERZ<br /><span>SECRET SANTA</span></h1>
        <p className="subtitle">Christmas is coming to KidZania!</p>
        <button className="primary-button" onClick={() => router.push("/login")}>
          REVEAL MY SECRET SANTA
        </button>
        <p className="awaits">Your Christmas mission awaits. Are you ready?</p>
      </section>
    </main>
  );
}
