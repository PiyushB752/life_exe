require("dotenv").config();

const {
  generateDocumentEmbedding,
  generateQueryEmbedding,
  DIMENSIONS,
  MODEL,
} = require("../services/embeddingService");

async function testEmbedding() {
  try {
    console.log("Testing Google Embeddings...");
    console.log("Model:", MODEL);
    console.log("Dimensions:", DIMENSIONS);

    const documentVector = await generateDocumentEmbedding(
      "The character experienced bullying during childhood."
    );

    const queryVector = await generateQueryEmbedding(
      "Previous negative social experiences"
    );

    console.log("\nDocument embedding generated.");
    console.log("Document dimensions:", documentVector.length);

    console.log("\nQuery embedding generated.");
    console.log("Query dimensions:", queryVector.length);

    console.log("\nEmbedding integration successful.");
  } catch (error) {
    console.error("Embedding test failed:", error.message);
    process.exitCode = 1;
  }
}

testEmbedding();