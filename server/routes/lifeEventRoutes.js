const express = require("express");
const router = express.Router();

const {
  createLifeEvent,
  chooseLifeEvent,
  autopilotChooseLifeEvent,
  advanceAge,
  getMemories
} = require("../controllers/lifeEventController");

router.post("/:characterId/events", createLifeEvent);

router.post(
  "/:characterId/events/:eventId/choose",
  chooseLifeEvent
);

router.post(
  "/:characterId/events/:eventId/autopilot",
  autopilotChooseLifeEvent
);

router.post("/:characterId/advance-age", advanceAge);
router.get("/:characterId/memories", getMemories);

module.exports = router;