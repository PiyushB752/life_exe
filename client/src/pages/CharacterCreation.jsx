import { useState } from "react";

const OPTIONS = {
  gender: ["Unspecified", "Male", "Female", "Other"],
  appearance: ["Default", "Casual", "Sporty", "Formal"],
  personality: [
    "Ambitious",
    "Introverted",
    "Extroverted",
    "Creative",
    "Adventurous",
    "Kind",
    "Analytical",
  ],
  family: ["Low Income", "Middle Class", "Wealthy"],
  environment: ["Small Town", "Big City", "Village", "Suburban Area"],
};

function CharacterCreation({ onBack, onCreate }) {
  const [name, setName] = useState("");
  const [appearance, setAppearance] = useState("Default");
  const [personality, setPersonality] = useState("Ambitious");
  const [family, setFamily] = useState("Middle Class");
  const [environment, setEnvironment] = useState("Small Town");
  const [gender, setGender] = useState("Unspecified");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateField = (setter) => (e) => {
    setter(e.target.value);
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (trimmedName.length > 30) {
      setError("Name cannot exceed 30 characters.");
      return;
    }

    const characterData = {
      name: trimmedName,
      gender,
      appearance,
      personality,
      family,
      environment,
    };

    try {
      setLoading(true);

      if (typeof onCreate !== "function") {
        throw new Error("Character creation is currently unavailable.");
      }

      await onCreate(characterData);
    } catch (err) {
      setError(
        err?.message ||
          "Unable to create your character. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const renderSelect = (id, label, value, setter, options) => (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>

      <select
        id={id}
        value={value}
        onChange={updateField(setter)}
        disabled={loading}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <main className="creation-page">
      <nav className="navbar" aria-label="Creation navigation">
        <h2>LIFE.EXE</h2>

        <button
          type="button"
          className="text-btn"
          onClick={onBack}
          disabled={loading}
        >
          ← Back
        </button>
      </nav>

      <section className="creation-container">
        <p className="eyebrow">CHAPTER 01 — THE BEGINNING</p>

        <h1>Create a new life.</h1>

        <p className="muted">
          Every journey starts somewhere. Who will you become?
        </p>

        <form onSubmit={handleSubmit} className="creation-form">
          <div className="form-group">
            <label htmlFor="character-name">Character Name</label>

            <input
              id="character-name"
              type="text"
              placeholder="Enter a name..."
              value={name}
              onChange={updateField(setName)}
              maxLength={30}
              minLength={2}
              autoComplete="off"
              required
              disabled={loading}
            />
          </div>

          <div className="form-grid">
            {renderSelect(
              "gender",
              "Gender",
              gender,
              setGender,
              OPTIONS.gender
            )}

            {renderSelect(
              "appearance",
              "Appearance",
              appearance,
              setAppearance,
              OPTIONS.appearance
            )}
          </div>

          {renderSelect(
            "personality",
            "Personality",
            personality,
            setPersonality,
            OPTIONS.personality
          )}

          {renderSelect(
            "family",
            "Family Background",
            family,
            setFamily,
            OPTIONS.family
          )}

          {renderSelect(
            "environment",
            "Starting Environment",
            environment,
            setEnvironment,
            OPTIONS.environment
          )}

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="primary-btn full-btn"
            disabled={loading}
          >
            {loading
              ? "Creating Character..."
              : "Create My Character →"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default CharacterCreation;