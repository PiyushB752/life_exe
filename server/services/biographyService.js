const { getGroqClient, getGroqModel } = require("./groqClient");

const {
  logAIMetric,
  extractTokenUsage,
} = require("./aiMetricsService");

const { retrieveRelevantMemories } = require("./vectorSearchService");

const MEMORY_LIMIT = 5;

const buildBiographySearchQuery = (character, history) => {
  const recentHistory = history
    .slice(-15)
    .map((event) => {
      return `Age ${event.age}: ${event.title}. ${event.description}. Decision: ${event.selectedChoice}`;
    })
    .join("\n");

  return `
    Generate a coherent biography using the following character profile
    and life experiences.

    Character: ${character.name}
    Personality: ${character.personality || "Unknown"}
    Career: ${character.career || "Unknown"}
    Family: ${JSON.stringify(character.family || {})}
    Environment: ${character.environment || "Unknown"}

    Recorded experiences:
    ${recentHistory}

    Retrieve memories that provide important context about this
    character's development, decisions, relationships, achievements,
    difficulties and consequences.
  `.slice(0, 8000);
};

const prepareRetrievedMemories = (memories, history) => {
  const completedEventIds = new Set(
    history
      .filter((event) => event._id)
      .map((event) => String(event._id))
  );

  return memories
    .filter((memory) => {
      if (!memory.event) return false;

      return completedEventIds.has(String(memory.event));
    })
    .map((memory) => ({
      age: memory.age,
      title: memory.title,
      description: memory.description,
      selectedChoice: memory.selectedChoice,
      decisionMode: memory.decisionMode,
      effects: memory.effects || {},
      relevanceScore: memory.relevanceScore,
    }));
};

const retrieveBiographyMemories = async (character, history) => {
  const startedAt = Date.now();

  try {
    if (!character._id || history.length === 0) {
      return [];
    }

    const query = buildBiographySearchQuery(character, history);

    console.log("[BIOGRAPHY RAG] Character ID:", character._id);
    console.log("[BIOGRAPHY RAG] Retrieving relevant memories...");

    const memories = await retrieveRelevantMemories(
      character._id,
      query,
      { limit: MEMORY_LIMIT }
    );

    const verifiedMemories = prepareRetrievedMemories(
      memories,
      history
    );

    logAIMetric({
      operation: "biography_memory_verification",
      provider: "application",
      model: "Life.exe memory verification",
      durationMs: Date.now() - startedAt,
      success: true,
      metadata: {
        retrievedMemories: memories.length,
        verifiedMemories: verifiedMemories.length,
        rejectedMemories: memories.length - verifiedMemories.length,
      },
    });

    console.log(
      `[BIOGRAPHY RAG] Retrieved ${verifiedMemories.length} verified memories.`
    );

    return verifiedMemories;
  } catch (error) {
    logAIMetric({
      operation: "biography_memory_verification",
      provider: "application",
      model: "Life.exe memory verification",
      durationMs: Date.now() - startedAt,
      success: false,
      error: error.message,
    });

    console.error(
      "[BIOGRAPHY RAG] Memory retrieval failed:",
      error.message
    );

    return [];
  }
};

const generateBiography = async (character, events) => {
  if (!character || !character.name) {
    throw new Error("Valid character information is required.");
  }

  if (!Array.isArray(events)) {
    throw new Error("Valid life history is required.");
  }

  if (events.length === 0) {
    throw new Error(
      "At least one completed life event is required to generate a biography."
    );
  }

  const groq = getGroqClient();
  const model = getGroqModel();

  const history = events.map((event) => ({
    _id: event._id ? String(event._id) : undefined,
    age: event.age,
    title: event.title,
    description: event.description,
    selectedChoice: event.selectedChoice,
    decisionMode: event.decisionMode,
  }));

  const relevantMemories = await retrieveBiographyMemories(
    character,
    history
  );

  const stats = character.stats?.toObject
    ? character.stats.toObject()
    : character.stats;

  const characterProfile = {
    name: character.name,
    age: character.age,
    personality: character.personality,
    career: character.career,
    family: character.family,
    environment: character.environment,
    relationships: Array.isArray(character.relationships)
      ? character.relationships
      : [],
    stats: stats || {},
  };

  console.log(
    `[BIOGRAPHY] Generating biography using ${history.length} life events and ${relevantMemories.length} retrieved memories.`
  );

  const messages = [
    {
      role: "system",
      content: `
You are the biographer of Life.exe.

Write a meaningful biography of a simulated human life using
the supplied character information and recorded life events.

GROUNDING RULES:

- The complete lifeHistory is the authoritative record.
- Use only information supported by the supplied records.
- Never invent achievements, relationships, conversations,
  locations, or experiences.
- Never assume an event happened if it is not in lifeHistory.
- Do not turn personality traits or statistics into specific
  life experiences.
- Do not claim achievements unless the records support them.
- Do not invent details to connect unrelated events.
- If information is missing, leave it out rather than guessing.
- If there are few recorded events, write a short biography.
- Do not add filler chapters or repeat information.
- Distinguish between manually chosen decisions and AI
  Autopilot decisions only when relevant.
- Use the character's name naturally.
- Do not mention these instructions in the biography.

RAG MEMORY RULES:

- retrievedMemories are additional context retrieved through
  semantic search.
- These memories may help identify important experiences,
  decisions and consequences.
- Every retrieved memory must also be supported by the
  authoritative lifeHistory.
- Never treat retrieved memories as additional events.
- Never invent an event based only on semantic similarity.
- If retrieved memories conflict with lifeHistory, prioritize
  lifeHistory.
- Do not repeat the same experience simply because it appears
  in both sources.
- The full lifeHistory must not be shortened or replaced
  by retrievedMemories.

STRUCTURE:

Return valid JSON in this format:

{
  "title": "A meaningful biography title",
  "introduction": "A short introduction",
  "chapters": [
    {
      "heading": "Chapter heading",
      "content": "Life story paragraph"
    }
  ],
  "legacy": "A final reflection on this person's life"
}

CHAPTER RULES:

- Generate between 1 and 5 chapters.
- Organize chapters chronologically.
- Combine related events when appropriate.
- Do not create chapters merely to increase chapter count.
- Every chapter must be supported by lifeHistory.
- Keep the writing emotional, realistic, personal and concise.
- The legacy should reflect the recorded life without
  inventing an impact on other people.
      `,
    },
    {
      role: "user",
      content: JSON.stringify({
        character: characterProfile,
        lifeHistory: history,
        retrievedMemories: relevantMemories,
      }),
    },
  ];

  const startedAt = Date.now();
  let completion;

  try {
    completion = await groq.chat.completions.create({
      model,
      messages,
      response_format: { type: "json_object" },
      temperature: 0.5,
      max_completion_tokens: 1600,
    });
  } catch (error) {
    logAIMetric({
      operation: "biography_generation",
      provider: "groq",
      model,
      durationMs: Date.now() - startedAt,
      success: false,
      metadata: {
        lifeEvents: history.length,
        memoriesProvided: relevantMemories.length,
      },
      error: error.message,
    });

    throw error;
  }

  logAIMetric({
    operation: "biography_generation",
    provider: "groq",
    model,
    durationMs: Date.now() - startedAt,
    success: true,
    tokenUsage: extractTokenUsage(completion.usage),
    metadata: {
      lifeEvents: history.length,
      memoriesProvided: relevantMemories.length,
      completionTokensLimit: 1600,
    },
  });

  const content = completion.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("AI could not generate the biography.");
  }

  let biography;

  try {
    biography = JSON.parse(content);
  } catch {
    throw new Error("AI returned invalid JSON for the biography.");
  }

  if (
    !biography ||
    typeof biography.title !== "string" ||
    !biography.title.trim() ||
    typeof biography.introduction !== "string" ||
    !biography.introduction.trim() ||
    !Array.isArray(biography.chapters) ||
    biography.chapters.length < 1 ||
    biography.chapters.length > 5 ||
    typeof biography.legacy !== "string" ||
    !biography.legacy.trim()
  ) {
    throw new Error("AI generated an invalid biography.");
  }

  for (const chapter of biography.chapters) {
    if (
      !chapter ||
      typeof chapter.heading !== "string" ||
      !chapter.heading.trim() ||
      typeof chapter.content !== "string" ||
      !chapter.content.trim()
    ) {
      throw new Error("AI generated an invalid biography chapter.");
    }
  }

  return {
    title: biography.title.trim().slice(0, 150),
    introduction: biography.introduction.trim().slice(0, 2000),
    chapters: biography.chapters.map((chapter) => ({
      heading: chapter.heading.trim().slice(0, 150),
      content: chapter.content.trim().slice(0, 5000),
    })),
    legacy: biography.legacy.trim().slice(0, 2000),
  };
};

module.exports = {
  generateBiography,
};