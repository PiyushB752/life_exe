const mongoose = require("mongoose");
const Character = require("../models/Character");
const LifeEvent = require("../models/LifeEvent");
const Memory = require("../models/Memory");

const { generateLifeEvent } = require("../services/lifeEngine");
const { getAutopilotDecision } = require("../services/autopilotService");
const { calculateAgeProgression } = require("../services/ageService");

const {
  saveMemory,
  getCharacterMemories,
  generateMemoryEmbedding,
} = require("../services/memoryService");

const STAT_FIELDS = [
  "health",
  "happiness",
  "intelligence",
  "confidence",
  "wealth",
  "socialSkills",
];

const isValidId = (id) => mongoose.isValidObjectId(id);

const sendError = (res, error, fallbackMessage) => {
  console.error(fallbackMessage, error);

  if (error.status) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
    });
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A conflicting life operation already exists.",
    });
  }

  if (
    error.code === 112 ||
    error.codeName === "WriteConflict" ||
    error.hasErrorLabel?.("TransientTransactionError")
  ) {
    return res.status(409).json({
      success: false,
      message: "Another life operation is in progress. Please try again.",
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

const createLifeEvent = async (req, res) => {
  try {
    const { characterId } = req.params;

    if (!isValidId(characterId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid character ID.",
      });
    }

    const character = await Character.findById(characterId);

    if (!character) {
      return res.status(404).json({
        success: false,
        message: "Character not found.",
      });
    }

    if (character.status !== "alive") {
      return res.status(400).json({
        success: false,
        message: "Cannot create an event for a deceased character.",
      });
    }

    if (character.biographyStatus === "generating") {
      return res.status(409).json({
        success: false,
        message: "The character's biography is currently being generated.",
      });
    }

    const pendingEvent = await LifeEvent.findOne({
      character: characterId,
      completed: false,
    });

    if (pendingEvent) {
      return res.status(409).json({
        success: false,
        message: "Complete the pending life event first.",
        event: pendingEvent,
      });
    }

    const startingAge = character.age;
    const startingLifecycleVersion = character.lifecycleVersion ?? 0;

    const generatedEvent = await generateLifeEvent(character);

    const session = await mongoose.startSession();
    let createdEvent;

    try {
      await session.withTransaction(async () => {
        const currentCharacter = await Character.findById(characterId).session(
          session
        );

        if (!currentCharacter) {
          const error = new Error("Character not found.");
          error.status = 404;
          throw error;
        }

        if (currentCharacter.status !== "alive") {
          const error = new Error("This character is no longer alive.");
          error.status = 400;
          throw error;
        }

        if (currentCharacter.biographyStatus === "generating") {
          const error = new Error(
            "The character's biography is currently being generated."
          );
          error.status = 409;
          throw error;
        }

        if (
          currentCharacter.age !== startingAge ||
          (currentCharacter.lifecycleVersion ?? 0) !==
            startingLifecycleVersion
        ) {
          const error = new Error(
            "The character's life changed while the event was being generated. Please try again."
          );
          error.status = 409;
          throw error;
        }

        const existingPendingEvent = await LifeEvent.findOne({
          character: characterId,
          completed: false,
        }).session(session);

        if (existingPendingEvent) {
          const error = new Error("A pending life event already exists.");
          error.status = 409;
          throw error;
        }

        currentCharacter.lifecycleVersion =
          (currentCharacter.lifecycleVersion || 0) + 1;

        await currentCharacter.save({ session });

        const [event] = await LifeEvent.create(
          [
            {
              character: characterId,
              age: currentCharacter.age,
              title: generatedEvent.title,
              description: generatedEvent.description,
              category: generatedEvent.category,
              choices: generatedEvent.choices,
            },
          ],
          { session }
        );

        createdEvent = event;
      });
    } finally {
      await session.endSession();
    }

    return res.status(201).json({
      success: true,
      message: "Life event created successfully.",
      event: createdEvent,
    });
  } catch (error) {
    return sendError(res, error, "Create life event failed.");
  }
};

const applyChoice = async (
  characterId,
  eventId,
  choiceIndex,
  decisionMode,
  aiReason = null
) => {
  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      const event = await LifeEvent.findOne({
        _id: eventId,
        character: characterId,
      }).session(session);

      if (!event) {
        const error = new Error("Life event not found.");
        error.status = 404;
        throw error;
      }

      if (event.completed) {
        const error = new Error("This life event has already been completed.");
        error.status = 409;
        throw error;
      }

      const character = await Character.findById(characterId).session(session);

      if (!character) {
        const error = new Error("Character not found.");
        error.status = 404;
        throw error;
      }

      if (character.status !== "alive") {
        const error = new Error("This character is no longer alive.");
        error.status = 400;
        throw error;
      }

      if (character.biographyStatus === "generating") {
        const error = new Error(
          "The character's biography is currently being generated."
        );
        error.status = 409;
        throw error;
      }

      if (character.age !== event.age) {
        const error = new Error(
          "Character age does not match the life event."
        );
        error.status = 409;
        throw error;
      }

      const choice = event.choices[choiceIndex];

      if (!choice) {
        const error = new Error("Invalid choice index.");
        error.status = 400;
        throw error;
      }

      const effects = choice.effects || {};

      for (const stat of STAT_FIELDS) {
        const effect = effects[stat];

        if (!Number.isInteger(effect)) {
          const error = new Error(`Invalid ${stat} effect in selected choice.`);
          error.status = 400;
          throw error;
        }

        const currentValue = character.stats[stat] ?? 0;

        character.stats[stat] = Math.max(
          0,
          Math.min(100, currentValue + effect)
        );
      }

      character.lifecycleVersion =
        (character.lifecycleVersion || 0) + 1;

      event.selectedChoice = choice.text;
      event.completed = true;
      event.decisionMode = decisionMode;

      if (decisionMode === "autopilot") {
        event.aiReason = aiReason;
      }

      await character.save({ session });
      await event.save({ session });

      const memory = await saveMemory(character, event, choice, session);

      result = {
        character,
        event,
        memory,
      };
    });
  } finally {
    await session.endSession();
  }

  const embeddingResult = await generateMemoryEmbedding(
    result.memory._id
  );

  result.memory = await Memory.findById(result.memory._id);
  result.embedding = embeddingResult;
  return result;
};

const chooseLifeEvent = async (req, res) => {
  try {
    const { characterId, eventId } = req.params;
    const { choiceIndex } = req.body || {};

    if (!isValidId(characterId) || !isValidId(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid character or event ID.",
      });
    }

    if (!Number.isInteger(choiceIndex) || choiceIndex < 0) {
      return res.status(400).json({
        success: false,
        message: "A valid choice index is required.",
      });
    }

    const result = await applyChoice(
      characterId,
      eventId,
      choiceIndex,
      "manual"
    );

    return res.status(200).json({
      success: true,
      message: "Life event completed successfully.",
      ...result,
    });
  } catch (error) {
    return sendError(res, error, "Choose life event failed.");
  }
};

const autopilotChooseLifeEvent = async (req, res) => {
  try {
    const { characterId, eventId } = req.params;

    if (!isValidId(characterId) || !isValidId(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid character or event ID.",
      });
    }

    const event = await LifeEvent.findOne({
      _id: eventId,
      character: characterId,
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Life event not found.",
      });
    }

    if (event.completed) {
      return res.status(409).json({
        success: false,
        message: "This life event has already been completed.",
      });
    }

    const character = await Character.findById(characterId);

    if (!character) {
      return res.status(404).json({
        success: false,
        message: "Character not found.",
      });
    }

    if (character.status !== "alive") {
      return res.status(400).json({
        success: false,
        message: "This character is no longer alive.",
      });
    }

    if (character.biographyStatus === "generating") {
      return res.status(409).json({
        success: false,
        message: "The character's biography is currently being generated.",
      });
    }

    if (character.age !== event.age) {
      return res.status(409).json({
        success: false,
        message: "Character age does not match the life event.",
      });
    }

    const decision = await getAutopilotDecision(character, event);

    if (
      !Number.isInteger(decision.choiceIndex) ||
      decision.choiceIndex < 0 ||
      decision.choiceIndex >= event.choices.length
    ) {
      return res.status(500).json({
        success: false,
        message: "AI returned an invalid choice.",
      });
    }

    const result = await applyChoice(
      characterId,
      eventId,
      decision.choiceIndex,
      "autopilot",
      decision.reason
    );

    return res.status(200).json({
      success: true,
      message: "Autopilot completed the life event.",
      decision,
      ...result,
    });
  } catch (error) {
    return sendError(res, error, "Autopilot decision failed.");
  }
};

const advanceAge = async (req, res) => {
  let session;

  try {
    const { characterId } = req.params;

    if (!isValidId(characterId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid character ID.",
      });
    }

    session = await mongoose.startSession();

    let result;

    await session.withTransaction(async () => {
      const character = await Character.findById(characterId).session(session);

      if (!character) {
        const error = new Error("Character not found.");
        error.status = 404;
        throw error;
      }

      if (character.status !== "alive") {
        const error = new Error("Cannot age a deceased character.");
        error.status = 400;
        throw error;
      }

      if (character.biographyStatus === "generating") {
        const error = new Error(
          "The character's biography is currently being generated."
        );
        error.status = 409;
        throw error;
      }

      const pendingEvent = await LifeEvent.findOne({
        character: characterId,
        completed: false,
      }).session(session);

      if (pendingEvent) {
        const error = new Error(
          "Complete the pending life event before advancing age."
        );
        error.status = 409;
        throw error;
      }

      const progression = calculateAgeProgression(character);

      character.age = progression.newAge;
      character.lifecycleVersion =
        (character.lifecycleVersion || 0) + 1;

      await character.save({ session });

      result = {
        character,
        lifeStage: progression.newStage,
        stageChanged: progression.stageChanged,
        message: progression.stageChanged
          ? `Your character has entered the ${progression.newStage} stage.`
          : "Your character has aged one year.",
      };
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return sendError(res, error, "Age advancement failed.");
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

const getMemories = async (req, res) => {
  try {
    const { characterId } = req.params;

    if (!isValidId(characterId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid character ID.",
      });
    }

    const character = await Character.findById(characterId);

    if (!character) {
      return res.status(404).json({
        success: false,
        message: "Character not found.",
      });
    }

    const memories = await getCharacterMemories(characterId);

    return res.status(200).json({
      success: true,
      count: memories.length,
      memories,
    });
  } catch (error) {
    return sendError(res, error, "Get memories failed.");
  }
};

module.exports = {
  createLifeEvent,
  chooseLifeEvent,
  autopilotChooseLifeEvent,
  advanceAge,
  getMemories,
};