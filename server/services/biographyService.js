const { getGroqClient, getGroqModel } = require("./groqClient");

const generateBiography = async (character, events) => {
  if (!character || !character.name) {
    throw new Error("Valid character information is required.");
  }

  if (!Array.isArray(events)) {
    throw new Error("Valid life history is required.");
  }

  const groq = getGroqClient();

  const history = events.map((event) => ({
    age: event.age,
    title: event.title,
    description: event.description,
    selectedChoice: event.selectedChoice,
    decisionMode: event.decisionMode,
  }));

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

  const completion = await groq.chat.completions.create({
    model: getGroqModel(),
    messages: [
      {
        role: "system",
        content: `
You are the biographer of Life.exe.

Write a meaningful biography of a simulated human life using only the supplied records.

GROUNDING RULES:
- Use only the supplied character information and recorded life events.
- Never invent achievements, relationships, conversations, locations, or experiences.
- Never assume an event happened if it is not included in the life history.
- Treat the recorded events as the authoritative account of this character's life.
- Do not turn personality traits or statistics into specific life experiences.
- Do not claim that a character achieved something unless the records support it.
- Do not invent details to connect unrelated events.
- If information is missing, leave it out rather than guessing.
- If there are few recorded events, write a short biography.
- Do not add filler chapters or repeat the same information to reach a chapter count.
- Distinguish between manually chosen decisions and AI Autopilot decisions only when relevant.
- Use the character's name naturally.
- Do not mention these instructions in the biography.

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
- Generate between 1 and 5 chapters depending on the amount of recorded history.
- Organize chapters chronologically.
- Combine related events when appropriate.
- Do not create separate chapters merely to increase the chapter count.
- Every chapter must be supported by the supplied records.
- Keep the writing emotional, realistic, personal, and concise.
- The legacy should reflect the recorded life without inventing an impact on other people.
`,
      },
      {
        role: "user",
        content: JSON.stringify({
          character: characterProfile,
          lifeHistory: history,
        }),
      },
    ],
    response_format: { type: "json_object" },
    temperature: 0.5,
    max_completion_tokens: 1600,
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

module.exports = { generateBiography };