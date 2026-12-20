const { runLifeAgent } = require("./agentService");

const getAutopilotDecision = async (character, event) => {
  if (!character || !event || !Array.isArray(event.choices)) {
    throw new Error("Invalid character or event supplied to autopilot.");
  }

  if (event.choices.length === 0) {
    throw new Error("No choices are available for autopilot.");
  }

  const decision = await runLifeAgent(character, event);

  if (
    !Number.isInteger(decision.choiceIndex) ||
    decision.choiceIndex < 0 ||
    decision.choiceIndex >= event.choices.length
  ) {
    throw new Error("Agent returned an invalid choice index.");
  }

  return {
    choiceIndex: decision.choiceIndex,
    reason: decision.reason,
    agentMetadata: decision.agentMetadata,
  };
};

module.exports = {
  getAutopilotDecision,
};