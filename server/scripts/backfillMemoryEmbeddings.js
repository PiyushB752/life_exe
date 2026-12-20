require("dotenv").config();

const mongoose = require("mongoose");
const Memory = require("../models/Memory");

const {
  generateMemoryEmbedding,
} = require("../services/memoryService");

async function backfillMemoryEmbeddings() {
  try {
    const characterId = process.argv[2];

    if (!mongoose.isValidObjectId(characterId)) {
      throw new Error("Provide a valid character ID.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Connected to MongoDB.");
    console.log("Starting memory embedding backfill...\n");

    const memories = await Memory.find({
      character: characterId,
      $or: [
        { embeddingStatus: { $exists: false } },
        { embeddingStatus: { $in: ["pending", "failed"] } },
      ],
    })
      .select("_id title age")
      .sort({ age: 1, createdAt: 1 })
      .lean();

    console.log("Memories requiring embeddings:", memories.length);

    if (memories.length === 0) {
      console.log("No memories need embedding.");
      return;
    }

    let successful = 0;
    let failed = 0;

    for (const memory of memories) {
      console.log(`\nProcessing: ${memory.title}`);
      console.log(`Age: ${memory.age}`);

      const result = await generateMemoryEmbedding(memory._id);

      if (result.success) {
        successful++;
        console.log("Embedding generated successfully.");
        console.log("Dimensions:", result.dimensions || 768);
      } else {
        failed++;
        console.error("Embedding failed:", result.error);
      }
    }

    console.log("\nBACKFILL SUMMARY");
    console.log("----------------");
    console.log("Processed:", memories.length);
    console.log("Successful:", successful);
    console.log("Failed:", failed);
  } catch (error) {
    console.error("Backfill failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

backfillMemoryEmbeddings();