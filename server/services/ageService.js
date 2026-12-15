const LIFE_STAGES = [
  { name: "infant", label: "Infant", minAge: 0, maxAge: 2 },
  { name: "childhood", label: "Childhood", minAge: 3, maxAge: 12 },
  { name: "teenage", label: "Teenage", minAge: 13, maxAge: 19 },
  { name: "youngAdult", label: "Young Adult", minAge: 20, maxAge: 29 },
  { name: "adult", label: "Adult", minAge: 30, maxAge: 59 },
  { name: "senior", label: "Senior", minAge: 60, maxAge: 74 },
  { name: "elder", label: "Elder", minAge: 75, maxAge: 120 },
];

const getLifeStage = (age) => {
  if (!Number.isInteger(age) || age < 0 || age > 120) {
    throw new Error("Age must be an integer between 0 and 120.");
  }

  return LIFE_STAGES.find(
    (stage) => age >= stage.minAge && age <= stage.maxAge
  );
};

const calculateAgeProgression = (character) => {
  if (!character || !Number.isInteger(character.age)) {
    throw new Error("A valid character age is required.");
  }

  if (character.age >= 120) {
    throw new Error("Maximum age reached.");
  }

  const currentStage = getLifeStage(character.age);
  const newAge = character.age + 1;
  const nextStage = getLifeStage(newAge);

  return {
    newAge,
    newStage: nextStage.label,
    stageName: nextStage.name,
    stageChanged: currentStage.name !== nextStage.name,
    previousStage: currentStage.label,
  };
};

module.exports = {
  LIFE_STAGES,
  getLifeStage,
  calculateAgeProgression,
};