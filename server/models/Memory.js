const mongoose = require("mongoose");

const STAT_FIELDS = [
  "health",
  "happiness",
  "intelligence",
  "confidence",
  "wealth",
  "socialSkills",
];

const EMBEDDING_DIMENSIONS = Number(
  process.env.GOOGLE_EMBEDDING_DIMENSIONS || 768
);

if (
  !Number.isInteger(EMBEDDING_DIMENSIONS) ||
  EMBEDDING_DIMENSIONS !== 768
) {
  throw new Error(
    "GOOGLE_EMBEDDING_DIMENSIONS must be 768 to match the Atlas vector index."
  );
}

const memorySchema = new mongoose.Schema(
  {
    character: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Character",
      required: true,
      index: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LifeEvent",
      required: true,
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
      default: "",
      trim: true,
      maxlength: 2000,
    },
    selectedChoice: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    decisionMode: {
      type: String,
      enum: ["manual", "autopilot"],
      default: "manual",
    },
    effects: {
      health: { type: Number, default: 0 },
      happiness: { type: Number, default: 0 },
      intelligence: { type: Number, default: 0 },
      confidence: { type: Number, default: 0 },
      wealth: { type: Number, default: 0 },
      socialSkills: { type: Number, default: 0 },
    },
    embedding: {
      type: [Number],
      default: undefined,
      validate: {
        validator: (values) =>
          values === undefined ||
          (values.length === EMBEDDING_DIMENSIONS &&
            values.every(Number.isFinite)),
        message: `Embedding must contain exactly ${EMBEDDING_DIMENSIONS} finite numbers.`,
      },
    },
    embeddingStatus: {
      type: String,
      enum: ["pending", "processing", "embedded", "failed"],
      default: "pending",
      index: true,
    },
    processingAt: {
      type: Date,
      default: null,
    },
    embeddingModel: {
      type: String,
      default: null,
    },
    embeddingDimensions: {
      type: Number,
      default: null,
    },
    embeddedAt: {
      type: Date,
      default: null,
    },
    embeddingError: {
      type: String,
      default: null,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

const statEffectValidator = (value) =>
  Number.isFinite(value) && Number.isInteger(value);

for (const field of STAT_FIELDS) {
  memorySchema.path(`effects.${field}`).validate({
    validator: statEffectValidator,
    message: `${field} effect must be a finite whole number.`,
  });
}

memorySchema.index(
  { event: 1 },
  {
    unique: true,
    name: "one_memory_per_event",
  }
);

memorySchema.index({
  character: 1,
  embeddingStatus: 1,
});

memorySchema.index({
  embeddingStatus: 1,
  processingAt: 1,
});

module.exports = mongoose.model("Memory", memorySchema);