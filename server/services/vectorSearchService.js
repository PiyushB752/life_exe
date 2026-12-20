const mongoose = require("mongoose");
const Memory = require("../models/Memory");

const {
  generateQueryEmbedding,
  DIMENSIONS,
} = require("./embeddingService");

const { logAIMetric } = require("./aiMetricsService");

const VECTOR_INDEX_NAME = "life_memory_vector_index";

const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 20;
const NUM_CANDIDATES = 100;

const retrieveRelevantMemories = async (
  characterId,
  queryText,
  options = {}
) => {
  const startedAt = Date.now();

  try {
    if (!mongoose.isValidObjectId(characterId)) {
      throw new Error("A valid character ID is required.");
    }

    if (typeof queryText !== "string" || !queryText.trim()) {
      throw new Error("A non-empty search query is required.");
    }

    const requestedLimit = Number(options.limit ?? DEFAULT_LIMIT);

    if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
      throw new Error("Search limit must be a positive integer.");
    }

    const limit = Math.min(requestedLimit, MAX_LIMIT);

    const queryVector = await generateQueryEmbedding(queryText.trim());

    if (
      !Array.isArray(queryVector) ||
      queryVector.length !== DIMENSIONS ||
      !queryVector.every(Number.isFinite)
    ) {
      throw new Error("Invalid query embedding generated.");
    }

    const memories = await Memory.aggregate([
      {
        $vectorSearch: {
          index: VECTOR_INDEX_NAME,
          path: "embedding",
          queryVector,
          numCandidates: Math.max(NUM_CANDIDATES, limit * 20),
          limit,
          filter: {
            character: {
              $eq: new mongoose.Types.ObjectId(characterId),
            },
            embeddingStatus: {
              $eq: "embedded",
            },
          },
        },
      },
      {
        $set: {
          relevanceScore: {
            $meta: "vectorSearchScore",
          },
        },
      },
      {
        $project: {
          embedding: 0,
          embeddingError: 0,
        },
      },
    ]);

    const scores = memories
      .map((memory) => memory.relevanceScore)
      .filter(Number.isFinite);

    const averageRelevanceScore = scores.length
      ? Number(
          (
            scores.reduce((total, score) => total + score, 0) /
            scores.length
          ).toFixed(4)
        )
      : null;

    logAIMetric({
      operation: "vector_search_total",
      provider: "mongodb",
      model: "Atlas Vector Search",
      durationMs: Date.now() - startedAt,
      success: true,
      metadata: {
        memoriesRetrieved: memories.length,
        requestedLimit: limit,
        averageRelevanceScore,
      },
    });

    return memories;
  } catch (error) {
    logAIMetric({
      operation: "vector_search_total",
      provider: "mongodb",
      model: "Atlas Vector Search",
      durationMs: Date.now() - startedAt,
      success: false,
      metadata: {
        requestedLimit: options.limit ?? DEFAULT_LIMIT,
      },
      error: error.message,
    });

    throw error;
  }
};

module.exports = {
  retrieveRelevantMemories,
};