const mongoose = require("mongoose");
const Character = require("../models/Character");

const ALLOWED_STATS = [
  "health",
  "happiness",
  "intelligence",
  "confidence",
  "wealth",
  "socialSkills",
];

const createCharacter = async (req, res) => {
  try {
    const {
      name,
      gender,
      appearance,
      personality,
      family,
      environment,
      stats,
    } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !gender ||
      !personality ||
      !family ||
      !environment
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name, gender, personality, family, and environment are required.",
      });
    }

    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 30) {
      return res.status(400).json({
        success: false,
        message: "Name must contain between 2 and 30 characters.",
      });
    }

    if (
      typeof gender !== "string" ||
      typeof personality !== "string" ||
      typeof family !== "string" ||
      typeof environment !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Character details must be valid text values.",
      });
    }

    if (
      appearance !== undefined &&
      typeof appearance !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Appearance must be a text value.",
      });
    }

    if (
      stats !== undefined &&
      (!stats || typeof stats !== "object" || Array.isArray(stats))
    ) {
      return res.status(400).json({
        success: false,
        message: "Stats must be a valid object.",
      });
    }

    if (stats) {
      for (const [key, value] of Object.entries(stats)) {
        if (!ALLOWED_STATS.includes(key)) {
          return res.status(400).json({
            success: false,
            message: `Invalid stat: ${key}`,
          });
        }

        if (
          typeof value !== "number" ||
          !Number.isFinite(value) ||
          value < 0 ||
          value > 100
        ) {
          return res.status(400).json({
            success: false,
            message: `Stat ${key} must be a number between 0 and 100.`,
          });
        }
      }
    }

    const character = await Character.create({
      name: trimmedName,
      gender: gender.trim(),
      appearance: appearance?.trim() || "Default",
      personality: personality.trim(),
      family: family.trim(),
      environment: environment.trim(),
      stats,
    });

    return res.status(201).json({
      success: true,
      message: "Character created successfully.",
      character,
    });
  } catch (error) {
    console.error("Create character error:", error);

    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create character.",
    });
  }
};

const getCharacters = async (req, res) => {
  try {
    const characters = await Character.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: characters.length,
      characters,
    });
  } catch (error) {
    console.error("Get characters error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch characters.",
    });
  }
};

const getCharacterById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid character ID.",
      });
    }

    const character = await Character.findById(id);

    if (!character) {
      return res.status(404).json({
        success: false,
        message: "Character not found.",
      });
    }

    return res.status(200).json({
      success: true,
      character,
    });
  } catch (error) {
    console.error("Get character error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch character.",
    });
  }
};

module.exports = {
  createCharacter,
  getCharacters,
  getCharacterById
};