const mongoose = require("mongoose");

const STAT_FIELDS = [
  "health",
  "happiness",
  "intelligence",
  "confidence",
  "wealth",
  "socialSkills",
];

const choiceSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    effects: {
      health: { type: Number, default: 0 },
      happiness: { type: Number, default: 0 },
      intelligence: { type: Number, default: 0 },
      confidence: { type: Number, default: 0 },
      wealth: { type: Number, default: 0 },
      socialSkills: { type: Number, default: 0 },
    },
  },
  { _id: false }
);

const lifeEventSchema = new mongoose.Schema(
  {
    character: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Character",
      required: true,
      index: true,
    },
    age: {
      type: Number,
      required: true,
      min: 0,
      max: 120,
      validate: {
        validator: Number.isInteger,
        message: "Age must be a whole number.",
      },
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      default: "Personal",
      trim: true,
      enum: [
        "Education",
        "Career",
        "Family",
        "Friendship",
        "Personal",
        "Health",
      ],
    },
    choices: {
      type: [choiceSchema],
      required: true,
      validate: {
        validator: (choices) =>
          Array.isArray(choices) &&
          choices.length >= 2 &&
          choices.length <= 5,
        message: "A life event must contain between 2 and 5 choices.",
      },
    },
    selectedChoice: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    decisionMode: {
      type: String,
      enum: ["manual", "autopilot"],
      default: "manual",
    },
    aiReason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
  },
  { timestamps: true }
);

const statEffectValidator = (value) =>
  Number.isFinite(value) && Number.isInteger(value);

for (const field of STAT_FIELDS) {
  choiceSchema.path(`effects.${field}`).validate({
    validator: statEffectValidator,
    message: `${field} effect must be a finite whole number.`,
  });
}

// A character can have only one pending event at a time.
lifeEventSchema.index(
  { character: 1 },
  {
    unique: true,
    partialFilterExpression: { completed: false },
    name: "one_pending_event_per_character",
  }
);

module.exports = mongoose.model("LifeEvent", lifeEventSchema);