const mongoose = require("mongoose");
const Memory = require("../models/Memory");

const {
  generateDocumentEmbedding,
  DIMENSIONS,
  MODEL,
} = require("./embeddingService");

const STAT_FIELDS = [
  "health",
  "happiness",
  "intelligence",
  "confidence",
  "wealth",
  "socialSkills",
];

const buildMemoryEmbeddingText = (memory) => {
  const effectsText = STAT_FIELDS.map(
    (stat) => `${stat}: ${memory.effects?.[stat] ?? 0}`
  ).join(", ");

  return `
Life experience:
Age: ${memory.age}
Event: ${memory.title}
Description: ${memory.description || "No description provided."}
Decision: ${memory.selectedChoice}
Decision mode: ${memory.decisionMode}
Stat effects: ${effectsText}
  `.trim();
};

const saveMemory = async (character, event, choice, session) => {
  if (
    !character?._id ||
    !event?._id ||
    !choice ||
    typeof choice.text !== "string" ||
    !choice.text.trim()
  ) {
    throw new Error("Character, event, and selected choice are required.");
  }

  if (
    !mongoose.isValidObjectId(character._id) ||
    !mongoose.isValidObjectId(event._id)
  ) {
    throw new Error("Invalid character or event ID.");
  }

  const rawEffects = choice.effects?.toObject
    ? choice.effects.toObject()
    : choice.effects || {};

  const effects = {};

  for (const stat of STAT_FIELDS) {
    const value = rawEffects[stat];

    if (!Number.isInteger(value)) {
      throw new Error(`Invalid ${stat} effect supplied for memory.`);
    }

    effects[stat] = value;
  }

  if (!Number.isInteger(event.age) || event.age < 0 || event.age > 120) {
    throw new Error("Invalid event age supplied for memory.");
  }

  const memory = new Memory({
    character: character._id,
    event: event._id,
    age: event.age,
    title: event.title,
    description: event.description,
    selectedChoice: choice.text.trim().slice(0, 300),
    decisionMode: event.decisionMode,
    effects,
    embeddingStatus: "pending",
  });

  await memory.save(session ? { session } : {});

  return memory;
};

const generateMemoryEmbedding = async (memoryId) => {
  if (!mongoose.isValidObjectId(memoryId)) {
    return {
      success: false,
      error: "A valid memory ID is required.",
    };
  }

  const memory = await Memory.findById(memoryId);

  if (!memory) {
    return {
      success: false,
      error: "Memory not found.",
    };
  }

  if (memory.embeddingStatus === "embedded") {
    return {
      success: true,
      alreadyEmbedded: true,
      memoryId: memory._id,
    };
  }

  try {
    const embeddingText = buildMemoryEmbeddingText(memory);

    const embedding = await generateDocumentEmbedding(embeddingText);

    if (
      !Array.isArray(embedding) ||
      embedding.length !== DIMENSIONS ||
      !embedding.every(Number.isFinite)
    ) {
      throw new Error("Generated embedding has invalid dimensions or values.");
    }

    const result = await Memory.updateOne(
      {
        _id: memory._id,
        embeddingStatus: { $ne: "embedded" },
      },
      {
        $set: {
          embedding,
          embeddingStatus: "embedded",
          embeddingModel: MODEL,
          embeddingDimensions: DIMENSIONS,
          embeddedAt: new Date(),
          embeddingError: null,
        },
      }
    );

    return {
      success: true,
      memoryId: memory._id,
      dimensions: DIMENSIONS,
      alreadyEmbedded: result.modifiedCount === 0,
    };
  } catch (error) {
    const errorMessage = String(
      error?.message || "Unknown embedding error."
    ).slice(0, 500);

    await Memory.updateOne(
      {
        _id: memory._id,
        embeddingStatus: { $ne: "embedded" },
      },
      {
        $set: {
          embeddingStatus: "failed",
          embeddingError: errorMessage,
        },
      }
    );

    return {
      success: false,
      memoryId: memory._id,
      error: errorMessage,
    };
  }
};

const getCharacterMemories = async (characterId) => {
  if (!mongoose.isValidObjectId(characterId)) {
    throw new Error("A valid character ID is required.");
  }

  return Memory.find({ character: characterId })
    .sort({ age: 1, createdAt: 1 });
};

module.exports = {
  saveMemory,
  getCharacterMemories,
  generateMemoryEmbedding,
  buildMemoryEmbeddingText,
};