const { generateAIEvent } = require("./llmService");
const { getLifeStage } = require("./ageService");

const ALL_STATS = {
  health: 0,
  happiness: 0,
  intelligence: 0,
  confidence: 0,
  wealth: 0,
  socialSkills: 0,
};

const ALLOWED_CATEGORIES = [
  "Education",
  "Career",
  "Family",
  "Friendship",
  "Personal",
  "Health",
];

const fallbackEvents = {
  infant: [
    {
      title: "Your First Steps",
      description:
        "You are beginning to explore the world around you. Your family encourages you to take your first steps.",
      category: "Family",
      choices: [
        {
          text: "Try walking independently",
          effects: { confidence: 8, health: 3 },
        },
        {
          text: "Stay close to your family",
          effects: { happiness: 7, socialSkills: 3 },
        },
        {
          text: "Explore your surroundings",
          effects: { intelligence: 5, confidence: 4 },
        },
      ],
    },
  ],

  childhood: [
    {
      title: "Your First School Day",
      description:
        "You are going to school for the first time. How will you approach this new experience?",
      category: "Education",
      choices: [
        {
          text: "Make new friends",
          effects: { happiness: 8, socialSkills: 10, confidence: 4 },
        },
        {
          text: "Focus on studying",
          effects: { intelligence: 10, confidence: 3 },
        },
        {
          text: "Stay quiet and observe",
          effects: { intelligence: 5, happiness: -2 },
        },
      ],
    },
  ],

  teenage: [
    {
      title: "Choosing Your Future",
      description:
        "Your teachers ask what you want to pursue. What will you do?",
      category: "Education",
      choices: [
        {
          text: "Focus on academics",
          effects: { intelligence: 10, confidence: 5, happiness: -2 },
        },
        {
          text: "Explore creative interests",
          effects: { happiness: 8, confidence: 7, intelligence: 3 },
        },
        {
          text: "Build social connections",
          effects: { socialSkills: 10, happiness: 5 },
        },
      ],
    },
  ],

  youngAdult: [
    {
      title: "Starting Your Independent Life",
      description:
        "You are entering a new chapter of independence. How will you approach it?",
      category: "Personal",
      choices: [
        {
          text: "Move out and become independent",
          effects: { confidence: 10, wealth: -5, happiness: 5 },
        },
        {
          text: "Continue studying",
          effects: { intelligence: 10, wealth: -3 },
        },
        {
          text: "Focus on relationships",
          effects: { happiness: 8, socialSkills: 8 },
        },
      ],
    },
  ],

  adult: [
    {
      title: "Your First Job Opportunity",
      description:
        "You receive an opportunity to start your career. What will you choose?",
      category: "Career",
      choices: [
        {
          text: "Accept the job",
          effects: { wealth: 12, confidence: 6, happiness: 3 },
        },
        {
          text: "Continue studying",
          effects: { intelligence: 10, wealth: -3 },
        },
        {
          text: "Start a small business",
          effects: { wealth: 8, confidence: 10, health: -3 },
        },
      ],
    },
  ],

  senior: [
    {
      title: "Planning Your Retirement",
      description:
        "You are approaching retirement and thinking about how to spend your time.",
      category: "Personal",
      choices: [
        {
          text: "Spend more time with family",
          effects: { happiness: 10, socialSkills: 5 },
        },
        {
          text: "Continue working",
          effects: { wealth: 5, confidence: 4, health: -3 },
        },
        {
          text: "Explore old hobbies",
          effects: { happiness: 8, intelligence: 3 },
        },
      ],
    },
  ],

  elder: [
    {
      title: "Reflecting on Your Life",
      description:
        "You look back at the life you have lived and consider what matters most now.",
      category: "Personal",
      choices: [
        {
          text: "Share your experiences with family",
          effects: { happiness: 8, socialSkills: 5 },
        },
        {
          text: "Spend peaceful time alone",
          effects: { happiness: 5, confidence: 3 },
        },
        {
          text: "Reconnect with old friends",
          effects: { happiness: 8, socialSkills: 8 },
        },
      ],
    },
  ],
};

const normalizeEvent = (event) => {
  if (
    !event ||
    typeof event.title !== "string" ||
    !event.title.trim() ||
    typeof event.description !== "string" ||
    !event.description.trim() ||
    !Array.isArray(event.choices) ||
    event.choices.length < 2 ||
    event.choices.length > 5
  ) {
    throw new Error("Generated life event has an invalid structure.");
  }

  const category =
    typeof event.category === "string" && event.category.trim()
      ? event.category.trim()
      : "Personal";

  if (!ALLOWED_CATEGORIES.includes(category)) {
    throw new Error("Generated event contains an invalid category.");
  }

  return {
    title: event.title.trim().slice(0, 120),
    description: event.description.trim().slice(0, 2000),
    category,

    choices: event.choices.map((choice) => {
      if (
        !choice ||
        typeof choice.text !== "string" ||
        !choice.text.trim()
      ) {
        throw new Error("Generated event contains an invalid choice.");
      }

      const suppliedEffects = choice.effects || {};

      if (
        typeof suppliedEffects !== "object" ||
        Array.isArray(suppliedEffects)
      ) {
        throw new Error("Generated event contains invalid stat effects.");
      }

      const effects = { ...ALL_STATS };

      for (const [key, value] of Object.entries(suppliedEffects)) {
        if (!Object.hasOwn(ALL_STATS, key)) {
          continue;
        }

        if (!Number.isInteger(value) || !Number.isFinite(value)) {
          throw new Error(`Invalid ${key} effect in generated event.`);
        }

        effects[key] = Math.max(-100, Math.min(100, value));
      }

      return {
        text: choice.text.trim().slice(0, 300),
        effects,
      };
    }),
  };
};

const generateLifeEvent = async (character) => {
  if (
    !character ||
    !Number.isInteger(character.age) ||
    character.age < 0 ||
    character.age > 120
  ) {
    throw new Error("A valid character with an age between 0 and 120 is required.");
  }

  try {
    const event = await generateAIEvent(character);
    return normalizeEvent(event);
  } catch (error) {
    console.error("AI event generation failed:", error.message);

    const stage = getLifeStage(character.age).name;
    const events = fallbackEvents[stage];

    if (!events || events.length === 0) {
      throw new Error(`No fallback events available for stage: ${stage}`);
    }

    const selected = events[Math.floor(Math.random() * events.length)];

    return normalizeEvent(selected);
  }
};

module.exports = {
  generateLifeEvent,
};