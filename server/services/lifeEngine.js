const { generateAIEvent } = require("./llmService");
const { getLifeStage } = require("./ageService");
const LifeEvent = require("../models/LifeEvent");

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

const DUPLICATE_SIMILARITY_THRESHOLD = 0.82;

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
    {
      title: "Your First Favorite Toy",
      description:
        "You discover a toy that catches your attention. Playing with it becomes one of your favorite activities.",
      category: "Personal",
      choices: [
        {
          text: "Explore how the toy works",
          effects: { intelligence: 7, confidence: 3 },
        },
        {
          text: "Play with your family",
          effects: { happiness: 8, socialSkills: 5 },
        },
        {
          text: "Share the toy with another child",
          effects: { socialSkills: 8, happiness: 5 },
        },
      ],
    },
    {
      title: "A Day at the Playground",
      description:
        "Your family takes you to a playground where you encounter new sights, sounds, and experiences.",
      category: "Family",
      choices: [
        {
          text: "Explore the playground",
          effects: { confidence: 6, health: 4 },
        },
        {
          text: "Play with other children",
          effects: { socialSkills: 8, happiness: 6 },
        },
        {
          text: "Stay close to your parents",
          effects: { happiness: 7, confidence: 2 },
        },
      ],
    },
    {
      title: "Learning to Feed Yourself",
      description:
        "You begin trying to eat independently, discovering new foods and developing your coordination.",
      category: "Personal",
      choices: [
        {
          text: "Try feeding yourself",
          effects: { confidence: 7, intelligence: 3 },
        },
        {
          text: "Explore different foods",
          effects: { health: 5, happiness: 4 },
        },
        {
          text: "Ask your family for help",
          effects: { happiness: 6, socialSkills: 3 },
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
    {
      title: "Discovering a New Hobby",
      description:
        "You discover an activity that interests you and have the opportunity to develop a new hobby.",
      category: "Personal",
      choices: [
        {
          text: "Practice every day",
          effects: { intelligence: 7, confidence: 6 },
        },
        {
          text: "Explore different hobbies",
          effects: { happiness: 7, intelligence: 4 },
        },
        {
          text: "Share the hobby with friends",
          effects: { socialSkills: 8, happiness: 5 },
        },
      ],
    },
    {
      title: "A School Friendship",
      description:
        "You meet someone at school who could become a close friend. You decide how to build the friendship.",
      category: "Friendship",
      choices: [
        {
          text: "Spend time together",
          effects: { happiness: 8, socialSkills: 8 },
        },
        {
          text: "Work on a school project together",
          effects: { intelligence: 6, socialSkills: 6 },
        },
        {
          text: "Take time to get to know them",
          effects: { confidence: 4, socialSkills: 5 },
        },
      ],
    },
    {
      title: "Your First School Competition",
      description:
        "Your school announces a competition. You have a chance to challenge yourself and demonstrate your abilities.",
      category: "Education",
      choices: [
        {
          text: "Participate confidently",
          effects: { confidence: 9, intelligence: 4 },
        },
        {
          text: "Prepare extensively",
          effects: { intelligence: 8, confidence: 5 },
        },
        {
          text: "Participate with your friends",
          effects: { happiness: 7, socialSkills: 6 },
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
    {
      title: "Preparing for Important Exams",
      description:
        "Important examinations are approaching. You must decide how to manage your time and preparation.",
      category: "Education",
      choices: [
        {
          text: "Follow a strict study schedule",
          effects: { intelligence: 10, confidence: 5, happiness: -3 },
        },
        {
          text: "Study with friends",
          effects: { intelligence: 7, socialSkills: 6 },
        },
        {
          text: "Balance studying and relaxation",
          effects: { intelligence: 5, health: 5, happiness: 4 },
        },
      ],
    },
    {
      title: "Your First Major Responsibility",
      description:
        "Your family gives you an important responsibility and trusts you to handle it independently.",
      category: "Personal",
      choices: [
        {
          text: "Take full responsibility",
          effects: { confidence: 9, intelligence: 5 },
        },
        {
          text: "Ask for guidance",
          effects: { intelligence: 5, socialSkills: 4 },
        },
        {
          text: "Work together with family",
          effects: { happiness: 6, socialSkills: 7 },
        },
      ],
    },
    {
      title: "Joining a School Club",
      description:
        "You have an opportunity to join a school club and meet people with similar interests.",
      category: "Friendship",
      choices: [
        {
          text: "Join a sports club",
          effects: { health: 8, socialSkills: 6 },
        },
        {
          text: "Join an academic club",
          effects: { intelligence: 8, confidence: 4 },
        },
        {
          text: "Join an arts club",
          effects: { happiness: 8, confidence: 5 },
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
    {
      title: "Choosing a Career Path",
      description:
        "You begin thinking seriously about your professional future and the kind of career you want.",
      category: "Career",
      choices: [
        {
          text: "Pursue a technical career",
          effects: { intelligence: 9, wealth: 5 },
        },
        {
          text: "Explore creative opportunities",
          effects: { happiness: 7, confidence: 7 },
        },
        {
          text: "Start working immediately",
          effects: { wealth: 8, confidence: 5 },
        },
      ],
    },
    {
      title: "Building Your Professional Network",
      description:
        "You have an opportunity to meet professionals and develop connections that may influence your future.",
      category: "Career",
      choices: [
        {
          text: "Attend networking events",
          effects: { socialSkills: 9, confidence: 6 },
        },
        {
          text: "Find a mentor",
          effects: { intelligence: 7, confidence: 5 },
        },
        {
          text: "Focus on building your skills",
          effects: { intelligence: 9, confidence: 3 },
        },
      ],
    },
    {
      title: "Managing Your First Salary",
      description:
        "You receive your first regular income and must decide how to manage your finances.",
      category: "Personal",
      choices: [
        {
          text: "Save most of your income",
          effects: { wealth: 10, confidence: 3 },
        },
        {
          text: "Invest in learning and development",
          effects: { intelligence: 8, wealth: -3 },
        },
        {
          text: "Enjoy your financial independence",
          effects: { happiness: 8, wealth: -4 },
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
    {
      title: "A Major Career Decision",
      description:
        "You receive an opportunity that could significantly change your professional direction.",
      category: "Career",
      choices: [
        {
          text: "Accept a new challenge",
          effects: { confidence: 8, wealth: 7 },
        },
        {
          text: "Stay in your current position",
          effects: { wealth: 4, happiness: 3 },
        },
        {
          text: "Start your own venture",
          effects: { confidence: 9, wealth: -5 },
        },
      ],
    },
    {
      title: "Balancing Work and Family",
      description:
        "Your professional responsibilities are increasing, and you must decide how to balance them with your personal life.",
      category: "Family",
      choices: [
        {
          text: "Prioritize family time",
          effects: { happiness: 9, socialSkills: 5 },
        },
        {
          text: "Focus on career growth",
          effects: { wealth: 8, confidence: 5, happiness: -3 },
        },
        {
          text: "Create a balanced routine",
          effects: { health: 5, happiness: 6, confidence: 4 },
        },
      ],
    },
    {
      title: "Planning a Financial Future",
      description:
        "You begin thinking about long-term financial security and the future you want to build.",
      category: "Personal",
      choices: [
        {
          text: "Build long-term savings",
          effects: { wealth: 10, confidence: 4 },
        },
        {
          text: "Invest in personal development",
          effects: { intelligence: 7, wealth: -3 },
        },
        {
          text: "Focus on enjoying the present",
          effects: { happiness: 8, wealth: -3 },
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
    {
      title: "Reconnecting With Old Friends",
      description:
        "You come across an opportunity to reconnect with people from earlier chapters of your life.",
      category: "Friendship",
      choices: [
        {
          text: "Arrange a reunion",
          effects: { happiness: 9, socialSkills: 8 },
        },
        {
          text: "Reconnect individually",
          effects: { happiness: 7, socialSkills: 6 },
        },
        {
          text: "Spend time reflecting",
          effects: { confidence: 5, happiness: 4 },
        },
      ],
    },
    {
      title: "Discovering a New Interest",
      description:
        "You find yourself interested in an activity you have never explored before.",
      category: "Personal",
      choices: [
        {
          text: "Learn something completely new",
          effects: { intelligence: 7, happiness: 6 },
        },
        {
          text: "Join a local community",
          effects: { socialSkills: 8, happiness: 6 },
        },
        {
          text: "Enjoy the activity independently",
          effects: { happiness: 7, confidence: 4 },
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
    {
      title: "Sharing Your Life Lessons",
      description:
        "You have gathered many experiences throughout your life and have an opportunity to share what you have learned.",
      category: "Family",
      choices: [
        {
          text: "Guide younger family members",
          effects: { happiness: 8, socialSkills: 6 },
        },
        {
          text: "Write down your experiences",
          effects: { intelligence: 5, confidence: 4 },
        },
        {
          text: "Share stories with friends",
          effects: { happiness: 7, socialSkills: 7 },
        },
      ],
    },
    {
      title: "A Peaceful New Routine",
      description:
        "You consider how to make your everyday life more meaningful and comfortable.",
      category: "Health",
      choices: [
        {
          text: "Focus on health and wellness",
          effects: { health: 8, happiness: 5 },
        },
        {
          text: "Spend more time outdoors",
          effects: { health: 6, happiness: 7 },
        },
        {
          text: "Enjoy time with loved ones",
          effects: { happiness: 9, socialSkills: 5 },
        },
      ],
    },
  ],
};

// Normalize titles before comparing them.
const normalizeTitle = (title) => {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
};

// Calculate similarity between two titles using Levenshtein distance.
const calculateTitleSimilarity = (first, second) => {
  const a = normalizeTitle(first);
  const b = normalizeTitle(second);

  if (!a || !b) return 0;
  if (a === b) return 1;

  const matrix = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0)
  );

  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;

      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  const distance = matrix[a.length][b.length];
  const maxLength = Math.max(a.length, b.length);

  return 1 - distance / maxLength;
};

// Check whether a candidate title is too similar to a completed event.
const isDuplicateFallback = (candidateTitle, completedTitles) => {
  return completedTitles.some((completedTitle) => {
    const similarity = calculateTitleSimilarity(
      candidateTitle,
      completedTitle
    );

    return similarity >= DUPLICATE_SIMILARITY_THRESHOLD;
  });
};

// Select an unused fallback event for the character.
const selectFallbackEvent = async (character, stage) => {
  const events = fallbackEvents[stage];

  if (!events || events.length === 0) {
    throw new Error(`No fallback events available for stage: ${stage}`);
  }

  if (!character._id) {
    throw new Error("Character ID is required for fallback duplicate detection.");
  }

  const completedEvents = await LifeEvent.find({
    character: character._id,
    completed: true,
  })
    .select("title")
    .lean();

  const completedTitles = completedEvents.map((event) => event.title);

  const availableEvents = events.filter(
    (event) => !isDuplicateFallback(event.title, completedTitles)
  );

  if (availableEvents.length === 0) {
    console.error(
      `[FALLBACK] All fallback events have already been used for stage: ${stage}`
    );

    throw new Error(
      `No unused fallback events remain for life stage: ${stage}`
    );
  }

  const selected =
    availableEvents[Math.floor(Math.random() * availableEvents.length)];

  console.log(
    `[FALLBACK] Selected "${selected.title}" for stage "${stage}".`
  );

  return selected;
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
    throw new Error(
      "A valid character with an age between 0 and 120 is required."
    );
  }

  try {
    const event = await generateAIEvent(character);
    return normalizeEvent(event);
  } catch (error) {
    console.error("AI event generation failed:", error.message);

    const stage = getLifeStage(character.age).name;

    const selected = await selectFallbackEvent(character, stage);

    return normalizeEvent(selected);
  }
};

module.exports = {
  generateLifeEvent,
};