const mongoose = require("mongoose");
const Memory = require("../models/Memory");

const STAT_FIELDS = [
  "health",
  "happiness",
  "intelligence",
  "confidence",
  "wealth",
  "socialSkills",
];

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
  });

  await memory.save(session ? { session } : {});

  return memory;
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
};