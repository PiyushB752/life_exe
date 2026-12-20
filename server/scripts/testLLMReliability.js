const path = require("path");

let responses = [];
let recentEvents = [];
let requestCount = 0;

const setMock = (relativePath, exports) => {
  const resolvedPath = require.resolve(
    path.join(__dirname, relativePath)
  );

  require.cache[resolvedPath] = {
    id: resolvedPath,
    filename: resolvedPath,
    loaded: true,
    exports,
  };
};

const validEvent = (title) => ({
  title,
  description: "A new experience in the character's life.",
  category: "Personal",
  choices: [
    {
      text: "Choice one",
      effects: {
        health: 1,
        happiness: 2,
        intelligence: 1,
        confidence: 2,
        wealth: 0,
        socialSkills: 1,
      },
    },
    {
      text: "Choice two",
      effects: {
        health: 0,
        happiness: 1,
        intelligence: 2,
        confidence: 1,
        wealth: 1,
        socialSkills: 2,
      },
    },
    {
      text: "Choice three",
      effects: {
        health: 2,
        happiness: 0,
        intelligence: 1,
        confidence: 0,
        wealth: 2,
        socialSkills: 1,
      },
    },
  ],
});

const makeCompletion = (
  event,
  finishReason = "stop"
) => ({
  choices: [
    {
      finish_reason: finishReason,
      message: {
        content:
          typeof event === "string"
            ? event
            : JSON.stringify(event),
      },
    },
  ],
  usage: {
    prompt_tokens: 100,
    completion_tokens: 200,
    total_tokens: 300,
  },
});

// Mock Groq client.
const mockGroq = {
  chat: {
    completions: {
      create: async () => {
        requestCount++;

        if (responses.length === 0) {
          throw new Error("No mock response remaining.");
        }

        const nextResponse = responses.shift();

        if (typeof nextResponse === "function") {
          return nextResponse();
        }

        return nextResponse;
      },
    },
  },
};

// Mock dependencies before loading llmService.
setMock("../services/groqClient", {
  getGroqClient: () => mockGroq,
  getGroqModel: () => "mock-model",
});

setMock("../services/aiMetricsService", {
  logAIMetric: () => {},
  extractTokenUsage: (usage) => usage || null,
});

setMock("../services/vectorSearchService", {
  retrieveRelevantMemories: async () => [],
});

setMock("../models/LifeEvent", {
  find: () => ({
    select() {
      return this;
    },
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    lean: async () => recentEvents,
  }),
});

const { generateAIEvent } = require("../services/llmService");

const character = {
  _id: "mock-character-id",
  name: "Test Character",
  age: 5,
  personality: "Curious",
  family: {},
  environment: {},
  career: "Not started",
  stats: {
    health: 80,
    happiness: 70,
    intelligence: 60,
    confidence: 65,
    wealth: 30,
    socialSkills: 55,
  },
};

const runTest = async (
  name,
  mockResponses,
  expectedRequests,
  history = []
) => {
  console.log(`\n--- ${name} ---`);

  responses = [...mockResponses];
  recentEvents = history;
  requestCount = 0;

  try {
    const result = await generateAIEvent(character);

    if (requestCount !== expectedRequests) {
      throw new Error(
        `Expected ${expectedRequests} requests, got ${requestCount}.`
      );
    }

    console.log("PASS:", name);
    console.log("Generated event:", result.title);
    console.log("Groq requests:", requestCount);

    return true;
  } catch (error) {
    console.error("FAIL:", name);
    console.error(error.message);
    return false;
  }
};

const main = async () => {
  let passed = 0;
  let failed = 0;

  const tests = [
    {
      name: "Invalid JSON triggers generation retry",
      responses: [
        makeCompletion("This is not valid JSON"),
        makeCompletion(validEvent("First Art Class")),
      ],
      expectedRequests: 2,
    },
    {
      name: "Truncated output triggers generation retry",
      responses: [
        makeCompletion(
          validEvent("Incomplete Event"),
          "length"
        ),
        makeCompletion(validEvent("First Music Lesson")),
      ],
      expectedRequests: 2,
    },
    {
      name: "Duplicate event triggers generation retry",
      responses: [
        makeCompletion(validEvent("First Pediatric Checkup")),
        makeCompletion(validEvent("First Library Visit")),
      ],
      expectedRequests: 2,
      history: [
        {
          title: "First Pediatric Checkup",
          description: "Previous completed checkup.",
          category: "Health",
          age: 1,
        },
      ],
    },
    {
      name: "Groq 429 triggers API retry",
      responses: [
        () => {
          const error = new Error("Rate limit exceeded");
          error.status = 429;
          error.headers = {
            get: (name) =>
              name === "retry-after" ? "0" : null,
          };
          throw error;
        },
        makeCompletion(validEvent("First School Visit")),
      ],
      expectedRequests: 2,
    },
  ];

  for (const test of tests) {
    const success = await runTest(
      test.name,
      test.responses,
      test.expectedRequests,
      test.history || []
    );

    if (success) {
      passed++;
    } else {
      failed++;
    }
  }

  console.log("\n========== TEST SUMMARY ==========");
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log("==================================");

  if (failed > 0) {
    process.exitCode = 1;
  }
};

main();