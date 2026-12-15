const { getGroqClient, getGroqModel } = require("./groqClient");

const getAutopilotDecision = async (character, event) => {
  if (!character || !event || !Array.isArray(event.choices)) {
    throw new Error("Invalid character or event supplied to autopilot.");
  }

  const choices = event.choices.map((choice, index) => ({
    index,
    text: choice.text,
    effects: choice.effects?.toObject
      ? choice.effects.toObject()
      : choice.effects,
  }));

  if (choices.length === 0) {
    throw new Error("No choices are available for autopilot.");
  }

  const profile = {
    name: character.name,
    age: character.age,
    personality: character.personality,
    family: character.family,
    stats: character.stats?.toObject
      ? character.stats.toObject()
      : character.stats,
  };

  const groq = getGroqClient();

  const completion = await groq.chat.completions.create({
    model: getGroqModel(),
    messages: [
      {
        role: "system",
        content: `
You are the Autopilot decision-maker in Life.exe.

Your task is to select exactly one choice from the provided options.

Consider:
- The character's personality.
- Their current age and life stage.
- Their current statistics.
- The immediate and long-term consequences.
- Their overall wellbeing.

Rules:
1. Select only an index that exists in the supplied choices.
2. Never invent or modify a choice.
3. Never invent or modify stat effects.
4. Give a short explanation for your decision.
5. Return one valid JSON object only.

Required JSON structure:
{
  "choiceIndex": 0,
  "reason": "Short explanation of the selected choice."
}

Both fields are required.
choiceIndex must be an integer.
reason must be a string.
        `.trim(),
      },
      {
        role: "user",
        content: JSON.stringify({
          character: profile,
          event: {
            title: event.title,
            description: event.description,
            choices,
          },
        }),
      },
    ],
    response_format: {
      type: "json_object",
    },
    temperature: 0.2,
    max_completion_tokens: 1024,
  });

  const content = completion.choices[0]?.message?.content;

  if (!content) {
    throw new Error("AI returned an empty autopilot decision.");
  }

  let result;

  try {
    result = JSON.parse(content);
  } catch {
    throw new Error("AI returned invalid JSON for the autopilot decision.");
  }

  if (
    !Number.isInteger(result.choiceIndex) ||
    result.choiceIndex < 0 ||
    result.choiceIndex >= choices.length
  ) {
    throw new Error("AI returned an invalid decision index.");
  }

  if (typeof result.reason !== "string" || !result.reason.trim()) {
    throw new Error("AI returned an invalid decision reason.");
  }

  return {
    choiceIndex: result.choiceIndex,
    reason: result.reason.trim().slice(0, 300),
  };
};

module.exports = {
  getAutopilotDecision,
};
