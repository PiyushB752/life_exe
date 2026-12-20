require("dotenv").config();

const mongoose = require("mongoose");

const {
  retrieveRelevantMemories,
} = require("../services/vectorSearchService");

async function testVectorSearch() {
  try {
    const characterId = process.argv[2];

    if (!characterId) {
      throw new Error(
        "Provide a character ID: node scripts/testVectorSearch.js CHARACTER_ID"
      );
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Connected to MongoDB.");
    console.log("Testing semantic memory retrieval...\n");

    const query =
      "Has this character experienced difficult social situations before?";

    const memories = await retrieveRelevantMemories(
      characterId,
      query,
      { limit: 5 }
    );

    console.log("Query:", query);
    console.log("Retrieved memories:", memories.length);

    memories.forEach((memory, index) => {
      console.log(`\nMemory ${index + 1}`);
      console.log("Age:", memory.age);
      console.log("Title:", memory.title);
      console.log("Description:", memory.description);
      console.log("Choice:", memory.selectedChoice);
      console.log(
        "Relevance:",
        memory.relevanceScore?.toFixed(4)
      );
    });

    console.log("\nVector search test completed.");
  } catch (error) {
    console.error("Vector search test failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

testVectorSearch();