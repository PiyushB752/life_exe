const express = require("express");
const router = express.Router();

const {
  generateCharacterBiography,
} = require("../controllers/biographyController");

router.post("/:characterId/end-life", generateCharacterBiography);

module.exports = router;