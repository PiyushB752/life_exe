require("dotenv").config();

const mongoose = require("mongoose");
const Memory = require("../models/Memory");

async function checkMemoryStatus() {
  try {
    const characterId = process.argv[2];

    if (!mongoose.isValidObjectId(characterId)) {
      throw new Error("Provide a valid character ID.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const filter = { character: characterId };

    const total = await Memory.countDocuments(filter);

    const embedded = await Memory.countDocuments({
      ...filter,
      embeddingStatus: "embedded",
      embedding: { $exists: true },
    });

    const pending = await Memory.countDocuments({
      ...filter,
      embeddingStatus: "pending",
    });

    const failed = await Memory.countDocuments({
      ...filter,
      embeddingStatus: "failed",
    });

    const missingStatus = await Memory.countDocuments({
      ...filter,
      embeddingStatus: { $exists: false },
    });

    console.log("\nMEMORY EMBEDDING STATUS");
    console.log("-----------------------");
    console.log("Total memories:", total);
    console.log("Embedded:", embedded);
    console.log("Pending:", pending);
    console.log("Failed:", failed);
    console.log("Missing status:", missingStatus);

    const samples = await Memory.find(filter)
      .select("title age embeddingStatus embeddingDimensions embeddingModel")
      .limit(10)
      .lean();

    console.log("\nSAMPLE MEMORIES:");

    samples.forEach((memory, index) => {
      console.log(`\n${index + 1}. ${memory.title}`);
      console.log("Age:", memory.age);
      console.log("Status:", memory.embeddingStatus || "missing");
      console.log("Dimensions:", memory.embeddingDimensions || "missing");
      console.log("Model:", memory.embeddingModel || "missing");
    });
  } catch (error) {
    console.error("Status check failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

checkMemoryStatus();