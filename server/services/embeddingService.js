const { GoogleGenAI } = require("@google/genai");

const {
  logAIMetric,
  extractTokenUsage,
} = require("./aiMetricsService");

const MODEL =
  process.env.GOOGLE_EMBEDDING_MODEL;

const DIMENSIONS = Number(
  process.env.GOOGLE_EMBEDDING_DIMENSIONS
);

if (!Number.isInteger(DIMENSIONS)) {
  throw new Error(
    "GOOGLE_EMBEDDING_DIMENSIONS must be an integer."
  );
}

let googleAI;

function getGoogleAI() {
  const apiKey = process.env.GOOGLE_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    throw new Error("GOOGLE_API_KEY is not configured.");
  }

  if (!googleAI) {
    googleAI = new GoogleGenAI({
      apiKey,
    });
  }

  return googleAI;
}

function validateText(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Embedding text must be a non-empty string.");
  }

  return text.trim();
}

function validateEmbedding(values) {
  if (!Array.isArray(values) || values.length !== DIMENSIONS) {
    throw new Error(
      `Invalid embedding dimensions. Expected ${DIMENSIONS}, received ${
        values?.length || 0
      }.`
    );
  }

  if (!values.every(Number.isFinite)) {
    throw new Error("Embedding contains invalid numeric values.");
  }

  return values;
}

async function generateEmbedding(
  text,
  taskType = "RETRIEVAL_DOCUMENT"
) {
  const cleanText = validateText(text);

  const allowedTaskTypes = [
    "RETRIEVAL_DOCUMENT",
    "RETRIEVAL_QUERY",
  ];

  if (!allowedTaskTypes.includes(taskType)) {
    throw new Error("Unsupported embedding task type.");
  }

  const ai = getGoogleAI();
  const startedAt = Date.now();

  try {
    const response = await ai.models.embedContent({
      model: MODEL,
      contents: cleanText,
      config: {
        taskType,
        outputDimensionality: DIMENSIONS,
      },
    });

    const values = response.embeddings?.[0]?.values;
    const embedding = validateEmbedding(values);

    logAIMetric({
      operation: "generate_embedding",
      provider: "google",
      model: MODEL,
      durationMs: Date.now() - startedAt,
      success: true,
      tokenUsage: extractTokenUsage(
        response.usageMetadata
      ),
      metadata: {
        taskType,
        dimensions: embedding.length,
      },
    });

    return embedding;
  } catch (error) {
    logAIMetric({
      operation: "generate_embedding",
      provider: "google",
      model: MODEL,
      durationMs: Date.now() - startedAt,
      success: false,
      metadata: {
        taskType,
        dimensions: DIMENSIONS,
      },
      error: error.message,
    });

    throw error;
  }
}

async function generateDocumentEmbedding(text) {
  return generateEmbedding(text, "RETRIEVAL_DOCUMENT");
}

async function generateQueryEmbedding(text) {
  return generateEmbedding(text, "RETRIEVAL_QUERY");
}

module.exports = {
  generateEmbedding,
  generateDocumentEmbedding,
  generateQueryEmbedding,
  DIMENSIONS,
  MODEL,
};