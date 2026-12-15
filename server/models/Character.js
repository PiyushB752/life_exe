const mongoose = require("mongoose");

const statsSchema = new mongoose.Schema(
  {
    health: { type: Number, min: 0, max: 100, default: 80 },
    happiness: { type: Number, min: 0, max: 100, default: 60 },
    intelligence: { type: Number, min: 0, max: 100, default: 60 },
    confidence: { type: Number, min: 0, max: 100, default: 60 },
    wealth: { type: Number, min: 0, max: 100, default: 40 },
    socialSkills: { type: Number, min: 0, max: 100, default: 60 },
  },
  { _id: false },
);

const characterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 30,
    },

    age: {
      type: Number,
      default: 0,
      min: 0,
      max: 120,
    },

    gender: {
      type: String,
      enum: ["Male", "Female", "Other", "Unspecified"],
      default: "Unspecified",
    },

    appearance: {
      type: String,
      default: "Default",
    },

    personality: {
      type: String,
      enum: [
        "Ambitious",
        "Introverted",
        "Extroverted",
        "Creative",
        "Adventurous",
        "Kind",
        "Analytical",
      ],
      required: true,
    },

    family: {
      type: String,
      enum: ["Low Income", "Middle Class", "Wealthy"],
      required: true,
    },

    environment: {
      type: String,
      enum: ["Small Town", "Big City", "Village", "Suburban Area"],
      required: true,
    },

    career: {
      type: String,
      default: "Not started",
    },

    relationships: {
      type: [String],
      default: [],
    },

    stats: {
      type: statsSchema,
      default: () => ({}),
    },

    status: {
      type: String,
      enum: ["alive", "deceased"],
      default: "alive",
    },

    biographyStatus: {
      type: String,
      enum: ["not_started", "generating", "completed"],
      default: "not_started",
    },

    lifecycleVersion: {
      type: Number,
      default: 0,
      min: 0,
    },

    biography: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    endedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Character", characterSchema);
