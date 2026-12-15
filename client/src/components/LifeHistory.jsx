function LifeHistory({ memories = [] }) {
  const history = Array.isArray(memories) ? memories : [];

  return (
    <section className="life-history">
      <h2>Life Memories</h2>

      {history.length === 0 ? (
        <p>Your life story is just beginning.</p>
      ) : (
        history.map((memory, index) => (
          <article
            className="memory-item"
            key={memory?._id || index}
          >
            <span className="memory-age">
              Age {memory?.age ?? "Unknown"}
            </span>

            <h3>
              {memory?.title || "A Moment to Remember"}
            </h3>

            <p>
              {memory?.description || "A new memory was created."}
            </p>

            <p>
              <strong>Your decision:</strong>{" "}
              {memory?.selectedChoice || "No decision recorded"}
            </p>

            <small>
              Decision mode: {memory?.decisionMode || "Manual"}
            </small>
          </article>
        ))
      )}
    </section>
  );
}

export default LifeHistory;