const mongoose = require("mongoose");
const Character = require("../models/Character");
const LifeEvent = require("../models/LifeEvent");
const { generateBiography } = require("../services/biographyService");

const generateCharacterBiography = async (req, res) => {
  const { characterId } = req.params;

  if (!mongoose.isValidObjectId(characterId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid character ID.",
    });
  }

  let lockAcquired = false;

  try {
    const character = await Character.findById(characterId);

    if (!character) {
      return res.status(404).json({
        success: false,
        message: "Character not found.",
      });
    }

    if (character.status !== "alive") {
      return res.status(409).json({
        success: false,
        message: "This character's life has already ended.",
        biography: character.biography,
      });
    }

    if (character.biographyStatus === "generating") {
      return res.status(409).json({
        success: false,
        message: "Biography generation is already in progress.",
      });
    }

    if (character.biographyStatus === "completed") {
      return res.status(409).json({
        success: false,
        message: "This character's biography has already been generated.",
        biography: character.biography,
      });
    }

    // Atomically acquire the biography lock.
    const lockedCharacter = await Character.findOneAndUpdate(
      {
        _id: characterId,
        status: "alive",
        biographyStatus: {
          $nin: ["generating", "completed"],
        },
      },
      {
        $set: {
          biographyStatus: "generating",
        },
        $inc: {
          lifecycleVersion: 1,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!lockedCharacter) {
      const latestCharacter = await Character.findById(characterId).select(
        "status biographyStatus biography"
      );

      if (!latestCharacter) {
        return res.status(404).json({
          success: false,
          message: "Character not found.",
        });
      }

      if (latestCharacter.status !== "alive") {
        return res.status(409).json({
          success: false,
          message: "This character's life has already ended.",
          biography: latestCharacter.biography,
        });
      }

      return res.status(409).json({
        success: false,
        message: "Biography generation cannot start right now.",
      });
    }

    lockAcquired = true;

    // Ensure there are no unfinished events before generating the biography.
    const pendingEvent = await LifeEvent.findOne({
      character: characterId,
      completed: false,
    });

    if (pendingEvent) {
      await Character.updateOne(
        {
          _id: characterId,
          status: "alive",
          biographyStatus: "generating",
        },
        {
          $set: {
            biographyStatus: "not_started",
          },
          $inc: {
            lifecycleVersion: 1,
          },
        }
      );

      lockAcquired = false;

      return res.status(409).json({
        success: false,
        message:
          "Complete the pending life event before ending this character's life.",
        event: pendingEvent,
      });
    }

    const completedEvents = await LifeEvent.find({
      character: characterId,
      completed: true,
    }).sort({ age: 1, createdAt: 1 });

    const biography = await generateBiography(
      lockedCharacter,
      completedEvents
    );

    // Only finish the life if this request still owns the biography lock.
    const updatedCharacter = await Character.findOneAndUpdate(
      {
        _id: characterId,
        status: "alive",
        biographyStatus: "generating",
        lifecycleVersion: lockedCharacter.lifecycleVersion,
      },
      {
        $set: {
          status: "deceased",
          biographyStatus: "completed",
          biography,
          endedAt: new Date(),
        },
        $inc: {
          lifecycleVersion: 1,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedCharacter) {
      const error = new Error(
        "Character state changed before biography could be saved."
      );
      error.status = 409;
      throw error;
    }

    lockAcquired = false;

    return res.status(200).json({
      success: true,
      message: "Character's life has ended and biography was generated.",
      character: updatedCharacter,
      biography: updatedCharacter.biography,
    });
  } catch (error) {
    console.error("Generate biography error:", error);

    // Release the lock after a failed generation so the user can retry.
    if (lockAcquired) {
      try {
        await Character.updateOne(
          {
            _id: characterId,
            status: "alive",
            biographyStatus: "generating",
          },
          {
            $set: {
              biographyStatus: "not_started",
            },
            $inc: {
              lifecycleVersion: 1,
            },
          }
        );
      } catch (releaseError) {
        console.error("Failed to release biography lock:", releaseError);
      }
    }

    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to generate character biography.",
    });
  }
};

module.exports = {
  generateCharacterBiography,
};