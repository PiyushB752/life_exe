function DecisionCard({ event, onChoose, loading = false }) {
  if (!event) return null;

  const choices = Array.isArray(event.choices) ? event.choices : [];
  const isCompleted = Boolean(event.completed);
  const canChoose = typeof onChoose === "function";

  return (
    <section className="decision-card">
      <div className="event-category">
        {event.category || "Life Event"}
      </div>

      <h2>{event.title || "A Moment in Your Life"}</h2>

      <p>
        {event.description || "Something is happening in your life."}
      </p>

      {choices.length > 0 ? (
        <div className="decision-options">
          {choices.map((choice, index) => {
            const choiceText =
              typeof choice === "string"
                ? choice
                : choice?.text || `Choice ${index + 1}`;

            return (
              <button
                key={choice?._id || index}
                type="button"
                className="decision-option"
                disabled={loading || isCompleted || !canChoose}
                onClick={() => onChoose(index)}
              >
                {choiceText}
              </button>
            );
          })}
        </div>
      ) : (
        !isCompleted && (
          <p>No decisions are available for this event.</p>
        )
      )}

      {loading && (
        <p role="status">Processing your decision...</p>
      )}

      {isCompleted && (
        <p className="decision-completed">
          You chose: {event.selectedChoice || "Decision completed"}
        </p>
      )}
    </section>
  );
}

export default DecisionCard;