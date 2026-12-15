function Home({ onStart }) {
  return (
    <main className="home-page">
      <nav className="navbar" aria-label="Main navigation">
        <h2>LIFE.EXE</h2>
        <span>EVERY LIFE IS DIFFERENT</span>
      </nav>

      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">
            AN AI-POWERED LIFE SIMULATOR
          </p>

          <h1>
            One life.
            <br />
            <span>Infinite possibilities.</span>
          </h1>

          <p className="hero-description">
            Start from birth. Make decisions. Build relationships.
            Experience an entire lifetime shaped by your choices
            and artificial intelligence.
          </p>

          <button
            type="button"
            className="primary-btn"
            onClick={onStart}
            disabled={typeof onStart !== "function"}
          >
            Start a New Life →
          </button>

          <p className="small-note">
            YOUR STORY BEGINS WITH A SINGLE DECISION.
          </p>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="sun"></div>
          <div className="mountain mountain-back"></div>
          <div className="mountain mountain-front"></div>
          <div className="house">⌂</div>
          <div className="hero-ground"></div>

          <span className="art-caption">
            A WORLD WAITING FOR YOU
          </span>
        </div>
      </section>

      <footer>
        LIFE.EXE © 2026 — SIMULATE YOUR EXISTENCE
      </footer>
    </main>
  );
}

export default Home;