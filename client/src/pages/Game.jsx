import { useCallback, useEffect, useRef, useState } from "react";
import DecisionCard from "../components/DecisionCard";
import LifeHistory from "../components/LifeHistory";

import {
  generateLifeEvent,
  chooseLifeEvent,
  runAutopilot,
  advanceCharacterAge,
  endCharacterLife,
  getCharacterMemories,
} from "../services/api";

const STAT_LABELS = {
  health: "Health",
  happiness: "Happiness",
  intelligence: "Intelligence",
  confidence: "Confidence",
  wealth: "Wealth",
  socialSkills: "Social Skills",
};

const getLifeStage = (age = 0) => {
  if (age < 3) return "Infant";
  if (age < 13) return "Childhood";
  if (age < 20) return "Teenage";
  if (age < 30) return "Young Adult";
  if (age < 60) return "Adult";
  if (age < 75) return "Senior";
  return "Elder";
};

function Game({ character: initialCharacter, onHome, onFinishLife }) {
  const [character, setCharacter] = useState(initialCharacter);
  const [event, setEvent] = useState(null);
  const [memories, setMemories] = useState([]);

  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(
    Boolean(initialCharacter?._id)
  );

  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");

  const [ending, setEnding] = useState(false);
  const [pendingFinish, setPendingFinish] = useState(null);

  const actionLockRef = useRef(false);

  const characterId = character?._id;
  const age = character?.age ?? 0;
  const stats = character?.stats || {};
  const lifeStage = getLifeStage(age);

  const isDeceased = character?.status === "deceased";
  const hasPendingEvent = Boolean(event && !event.completed);
  const eventCompleted = Boolean(event?.completed);

  // ------------------------------------------
  // LOAD MEMORIES
  // ------------------------------------------

  const loadMemories = useCallback(async () => {
    if (!characterId) {
      setHistoryError("Character information is unavailable.");
      setHistoryLoading(false);
      return;
    }

    try {
      setHistoryLoading(true);
      setHistoryError("");

      const savedMemories = await getCharacterMemories(characterId);

      setMemories(
        Array.isArray(savedMemories) ? savedMemories : []
      );
    } catch (err) {
      setHistoryError(
        err.message || "Could not load life history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, [characterId]);

  useEffect(() => {
    if (!characterId) return;

    let cancelled = false;

    const fetchMemories = async () => {
      try {
        const savedMemories = await getCharacterMemories(characterId);

        if (!cancelled) {
          setHistoryError("");
          setMemories(
            Array.isArray(savedMemories) ? savedMemories : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setHistoryError(
            err.message || "Could not load life history."
          );
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    };

    fetchMemories();

    return () => {
      cancelled = true;
    };
  }, [characterId]);

  // ------------------------------------------
  // GENERATE LIFE EVENT
  // ------------------------------------------

  const handleGenerateEvent = useCallback(async () => {
    if (
      !characterId ||
      actionLockRef.current ||
      ending ||
      isDeceased ||
      event
    ) {
      return;
    }

    try {
      actionLockRef.current = true;
      setLoading(true);
      setError("");

      const newEvent = await generateLifeEvent(characterId);

      if (!newEvent) {
        throw new Error("The server did not return a life event.");
      }

      setEvent(newEvent);
    } catch (err) {
      setError(
        err.message || "Could not generate life event."
      );
    } finally {
      actionLockRef.current = false;
      setLoading(false);
    }
  }, [characterId, ending, isDeceased, event]);

  // ------------------------------------------
  // AUTOMATIC FIRST EVENT / NEXT EVENT
  // ------------------------------------------

  useEffect(() => {
    if (
      event ||
      loading ||
      error ||
      ending ||
      isDeceased ||
      !characterId
    ) {
      return;
    }

    // Defer the request so state updates do not happen
    // synchronously inside this effect.
    const timer = setTimeout(() => {
      handleGenerateEvent();
    }, 0);

    return () => clearTimeout(timer);
  }, [
    event,
    loading,
    error,
    ending,
    isDeceased,
    characterId,
    handleGenerateEvent,
  ]);

  // ------------------------------------------
  // AUTOMATIC NEXT EVENT AFTER 5 SECONDS
  // ------------------------------------------

  useEffect(() => {
    if (
      !eventCompleted ||
      loading ||
      ending ||
      isDeceased
    ) {
      return;
    }

    const timer = setTimeout(() => {
      setEvent(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [eventCompleted, event, loading, ending, isDeceased]);

  // ------------------------------------------
  // FINAL BIOGRAPHY TRANSITION
  // ------------------------------------------

  useEffect(() => {
    if (!ending || !pendingFinish) return;

    const timer = setTimeout(() => {
      onFinishLife?.(pendingFinish);
    }, 2200);

    return () => clearTimeout(timer);
  }, [ending, pendingFinish, onFinishLife]);

  // ------------------------------------------
  // PLAYER DECISION
  // ------------------------------------------

  const handleChoose = async (choiceIndex) => {
    if (
      actionLockRef.current ||
      !event ||
      event.completed ||
      ending ||
      isDeceased
    ) {
      return;
    }

    try {
      actionLockRef.current = true;
      setLoading(true);
      setError("");

      const result = await chooseLifeEvent(
        characterId,
        event._id,
        choiceIndex
      );

      if (!result?.character || !result?.event) {
        throw new Error("The decision response was incomplete.");
      }

      setCharacter(result.character);
      setEvent(result.event);

      await loadMemories();
    } catch (err) {
      setError(
        err.message || "Could not submit your decision."
      );
    } finally {
      actionLockRef.current = false;
      setLoading(false);
    }
  };

  // ------------------------------------------
  // AI AUTOPILOT
  // ------------------------------------------

  const handleAutopilot = async () => {
    if (
      actionLockRef.current ||
      !event ||
      event.completed ||
      ending ||
      isDeceased
    ) {
      return;
    }

    try {
      actionLockRef.current = true;
      setLoading(true);
      setError("");

      const result = await runAutopilot(
        characterId,
        event._id
      );

      if (!result?.character || !result?.event) {
        throw new Error("The Autopilot response was incomplete.");
      }

      setCharacter(result.character);
      setEvent(result.event);

      await loadMemories();
    } catch (err) {
      setError(
        err.message || "Autopilot could not make a decision."
      );
    } finally {
      actionLockRef.current = false;
      setLoading(false);
    }
  };

  // ------------------------------------------
  // MANUAL AGE PROGRESSION
  // ------------------------------------------

  const handleAgeProgression = async () => {
    if (
      actionLockRef.current ||
      !event?.completed ||
      ending ||
      isDeceased ||
      age >= 120
    ) {
      return;
    }

    try {
      actionLockRef.current = true;
      setLoading(true);
      setError("");

      const result = await advanceCharacterAge(characterId);

      if (!result?.character) {
        throw new Error("Could not retrieve updated character data.");
      }

      setCharacter(result.character);
      setEvent(null);
    } catch (err) {
      setError(
        err.message || "Could not advance character age."
      );
    } finally {
      actionLockRef.current = false;
      setLoading(false);
    }
  };

  // ------------------------------------------
  // MANUAL END LIFE
  // ------------------------------------------

  const handleEndLife = async () => {
    if (
      actionLockRef.current ||
      ending ||
      isDeceased
    ) {
      return;
    }

    if (hasPendingEvent) {
      setError(
        "Complete your current life event before ending this life."
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to end ${character.name}'s life and generate their biography? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      actionLockRef.current = true;
      setLoading(true);
      setError("");

      const result = await endCharacterLife(characterId);

      if (!result?.biography || !result?.character) {
        throw new Error(
          "The biography response was incomplete."
        );
      }

      setCharacter(result.character);
      setPendingFinish(result);
      setEnding(true);
    } catch (err) {
      setError(
        err.message || "Could not generate life biography."
      );
    } finally {
      actionLockRef.current = false;
      setLoading(false);
    }
  };

  // ------------------------------------------
  // RENDER
  // ------------------------------------------

  return (
    <main className="game-page">
      {ending && (
        <div className="farewell-overlay">
          <div className="farewell-content">
            <p className="summary-eyebrow">
              LIFE.EXE — FINAL MOMENTS
            </p>

            <div className="farewell-divider" />

            <h1>
              {character.name}'s journey has come to an end.
            </h1>

            <p>
              Every decision, every memory, every little moment
              became part of a life.
            </p>

            <span>Preparing the final story...</span>
          </div>
        </div>
      )}

      <header className="game-header">
        <div>
          <h1>Life.exe</h1>
          <p>{character.name}'s Life Journey</p>

          <span className="life-stage-label">
            Age {age} · {lifeStage}
          </span>
        </div>

        <button
          onClick={onHome}
          disabled={loading || ending}
        >
          Home
        </button>
      </header>

      <section className="game-layout">
        <div className="world-section">
          <section className="life-status">
            <span className="summary-eyebrow">
              YOUR LIFE SO FAR
            </span>

            <h2>{character.name}</h2>

            <p>
              You are {age} years old. You are currently in the{" "}
              {lifeStage.toLowerCase()} stage of your life.
            </p>

            <div className="life-status-details">
              <span>Age {age}</span>
              <span>{lifeStage}</span>
              <span>{isDeceased ? "Deceased" : "Alive"}</span>
            </div>
          </section>

          {!event && !isDeceased && (
            <section className="event-start-section">
              <span className="summary-eyebrow">
                THE NEXT CHAPTER
              </span>

              <h2>
                {loading
                  ? "Discovering what happens..."
                  : "Your story continues"}
              </h2>

              <p>
                {loading
                  ? "A new moment in your life is being created."
                  : "Preparing your next life event..."}
              </p>

              {loading && (
                <p className="event-loading-message">
                  Your next life moment is being created...
                </p>
              )}

              {error && (
                <button
                  className="primary-btn"
                  onClick={() => {
                    setError("");
                  }}
                  disabled={loading || ending}
                >
                  Retry Life Event
                </button>
              )}
            </section>
          )}

          {event && (
            <section className="current-event-section">
              <span className="summary-eyebrow">
                LIFE EVENT · AGE {age}
              </span>

              <DecisionCard
                event={event}
                onChoose={handleChoose}
                loading={loading || ending}
              />
            </section>
          )}

          {hasPendingEvent && (
            <button
              className="autopilot-btn"
              onClick={handleAutopilot}
              disabled={loading || ending}
            >
              {loading ? "AI is deciding..." : "Let AI Decide"}
            </button>
          )}

          {eventCompleted && (
            <section className="autopilot-result">
              {event.decisionMode === "autopilot" ? (
                <>
                  <strong>AI Autopilot Decision</strong>

                  {event.aiReason && <p>{event.aiReason}</p>}
                </>
              ) : (
                <strong>Your Decision</strong>
              )}

              <p>
                Selected:{" "}
                <strong>
                  {event.selectedChoice || "Decision recorded"}
                </strong>
              </p>

              <p className="event-loading-message">
                Your next life event will appear shortly...
              </p>
            </section>
          )}

          {!isDeceased && (
            <section className="next-year-section">
              <span className="summary-eyebrow">
                CONTROL YOUR JOURNEY
              </span>

              <h2>Increase Your Age</h2>

              <p>
                Move forward by one year whenever you want.
                Your next life event will then be generated
                automatically.
              </p>

              <button
                className="primary-btn"
                onClick={handleAgeProgression}
                disabled={
                  loading ||
                  ending ||
                  !eventCompleted ||
                  age >= 120
                }
              >
                {loading && eventCompleted
                  ? "Moving forward..."
                  : age >= 120
                    ? "Maximum Age Reached"
                    : hasPendingEvent
                      ? "Complete Current Event First"
                      : `Increase Age · ${age + 1}`}
              </button>
            </section>
          )}

          {!isDeceased && (
            <button
              className="end-life-btn"
              onClick={handleEndLife}
              disabled={loading || ending || hasPendingEvent}
            >
              {loading
                ? "Writing Your Story..."
                : "End Life & Generate Biography"}
            </button>
          )}

          {isDeceased && (
            <section className="life-status">
              <span className="summary-eyebrow">
                LIFE COMPLETED
              </span>

              <h2>This journey has ended.</h2>

              <p>
                Your life's story is ready to be remembered.
              </p>
            </section>
          )}

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <section className="life-history-section">
            <h2>Life Memories</h2>

            {historyLoading && <p>Loading memories...</p>}

            {historyError && (
              <p className="error-message" role="alert">
                {historyError}
              </p>
            )}

            {!historyLoading && !historyError && (
              <LifeHistory memories={memories} />
            )}

            {!historyLoading && historyError && (
              <button
                className="secondary-btn"
                onClick={loadMemories}
              >
                Retry Loading Memories
              </button>
            )}
          </section>
        </div>

        <aside className="stats-panel">
          <h2>Life Stats</h2>

          {Object.entries(STAT_LABELS).map(([key, label]) => {
            const rawValue = Number(stats[key] ?? 0);

            const value = Number.isFinite(rawValue)
              ? Math.max(0, Math.min(100, rawValue))
              : 0;

            return (
              <div className="stat-item" key={key}>
                <div className="stat-heading">
                  <span>{label}</span>
                  <span>{value}/100</span>
                </div>

                <div
                  className="stat-track"
                  role="progressbar"
                  aria-label={label}
                  aria-valuenow={value}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="stat-fill"
                    style={{ width: `${value}%` }}
                  />
                </div>
              </div>
            );
          })}

          <div className="character-details">
            <h3>Character Details</h3>

            <p>Name: {character.name || "Unknown"}</p>
            <p>Age: {age}</p>
            <p>Life Stage: {lifeStage}</p>
            <p>Personality: {character.personality || "Not specified"}</p>
            <p>Family: {character.family || "Not specified"}</p>
            <p>Environment: {character.environment || "Not specified"}</p>
            <p>Career: {character.career || "Not started"}</p>
            <p>Status: {isDeceased ? "Deceased" : "Alive"}</p>
          </div>
        </aside>
      </section>
    </main>
  );
}

export default Game;