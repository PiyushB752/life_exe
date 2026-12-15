const STATS = [
  { key: "health", label: "Health" },
  { key: "happiness", label: "Happiness" },
  { key: "intelligence", label: "Intelligence" },
  { key: "confidence", label: "Confidence" },
  { key: "wealth", label: "Wealth" },
  { key: "socialSkills", label: "Social Skills" },
];

function LifeSummary({ character, biography, onHome }) {
  const characterName = character?.name || "Your Character";

  if (!biography || typeof biography !== "object") {
    return (
      <main className="summary-page">
        <h1>Life record unavailable</h1>
        <p>We couldn't find the biography for this character.</p>

        <button
          type="button"
          className="primary-btn"
          onClick={onHome}
        >
          Return Home
        </button>
      </main>
    );
  }

  const chapters = Array.isArray(biography.chapters)
    ? biography.chapters
    : [];

  const finalStats = character?.stats || {};

  return (
    <main className="summary-page">
      <header className="summary-header">
        <p className="summary-eyebrow">
          LIFE.EXE — FINAL RECORD
        </p>

        <h1>
          {biography.title || `${characterName}'s Life Story`}
        </h1>

        <p className="summary-subtitle">
          The life of <strong>{characterName}</strong>
        </p>

        <div className="summary-meta">
          <span>Age at end: {character?.age ?? "Unknown"}</span>
          <span>Life chapters: {chapters.length}</span>
          <span>Status: Deceased</span>
        </div>
      </header>

      <section className="summary-intro">
        <p className="summary-section-label">
          01 — THE BEGINNING
        </p>

        <h2>Where the story began</h2>

        <p>
          {biography.introduction ||
            "Every life begins with a first moment."}
        </p>
      </section>

      {chapters.length > 0 && (
        <section className="summary-timeline">
          <p className="summary-section-label">
            02 — THE JOURNEY
          </p>

          <h2>A life in chapters</h2>

          <div className="summary-chapters">
            {chapters.map((chapter, index) => (
              <article
                className="biography-chapter"
                key={chapter?._id || index}
              >
                <span className="chapter-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div>
                  <h3>
                    {chapter?.heading || `Chapter ${index + 1}`}
                  </h3>

                  <p>
                    {chapter?.content ||
                      "No chapter details available."}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="summary-stats">
        <p className="summary-section-label">
          03 — FINAL CHARACTER RECORD
        </p>

        <h2>The final numbers</h2>

        <div className="summary-stat-grid">
          {STATS.map(({ key, label }) => {
            const value = Number(finalStats[key]);

            if (!Number.isFinite(value)) return null;

            const percentage = Math.max(
              0,
              Math.min(100, value)
            );

            return (
              <div className="summary-stat" key={key}>
                <div className="summary-stat-heading">
                  <span>{label}</span>
                  <strong>{value}/100</strong>
                </div>

                <div
                  className="summary-stat-track"
                  role="progressbar"
                  aria-label={label}
                  aria-valuenow={percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="summary-stat-fill"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="summary-legacy">
        <p className="summary-section-label">
          04 — WHAT REMAINS
        </p>

        <h2>The Legacy</h2>

        <p>
          {biography.legacy ||
            "A life lived leaves its mark in the world."}
        </p>
      </section>

      <footer className="summary-footer">
        <p>Every choice became a part of this story.</p>

        <button
          type="button"
          className="primary-btn"
          onClick={onHome}
        >
          Return Home
        </button>
      </footer>
    </main>
  );
}

export default LifeSummary;