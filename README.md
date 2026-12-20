# Life.exe — AI-Powered Life Simulation

**One character. Countless possibilities. One lifetime.**

What if you could simulate an entire human life with AI?

Life.exe is an AI-powered human life simulation application where users create a virtual character and experience life from birth to old age. Using Large Language Models (LLMs), the application generates personalized life events, makes decisions through AI Autopilot, remembers past experiences, and creates a final biography based on the character's journey.

Unlike a traditional story generator, Life.exe maintains persistent character state, retrieves relevant past experiences, and uses previous decisions to influence future events.

The project combines full-stack development, Generative AI, Retrieval-Augmented Generation (RAG), vector search, and agentic AI workflows.

## Features

### 1. Character Creation

Create a virtual human character by defining:

- Name and gender
- Physical appearance
- Personality
- Family background
- Environment

Each character maintains an independent profile, life history, and memory system.

### 2. AI Life Event Generation

- Generates personalized, age-appropriate life events.
- Considers personality, family background, environment, and current statistics.
- Generates three meaningful choices for each event.
- Uses previous experiences to maintain continuity.
- Validates AI-generated JSON before accepting an event.
- Includes fallback events when AI generation fails.
- Checks event titles against completed events to reduce repetition.

### 3. Interactive Decision Making

- Choose how your character responds to life events.
- Every decision affects the character's statistics.
- Decisions and their consequences are permanently recorded.
- Character statistics are updated through backend-controlled logic.

### 4. AI Autopilot

Let AI make decisions on behalf of your character.

The Autopilot agent:

- Observes the character's current profile and statistics.
- Retrieves relevant past memories.
- Evaluates available choices using an LLM.
- Selects a valid choice and provides a reason.
- Uses a bounded reasoning loop with validation and limited iterations.

The AI recommends a decision; the backend validates and executes it. The agent cannot directly modify database records.

### 5. Character Statistics

Track six important attributes throughout life:

| Statistic | Description |
|---|---|
| Health | Physical well-being |
| Happiness | Emotional well-being |
| Intelligence | Learning and knowledge |
| Confidence | Self-belief |
| Wealth | Financial condition |
| Social Skills | Social interactions |

Each statistic ranges from 0 to 100.

### 6. Life Progression

The simulation follows seven life stages:

| Life Stage | Age |
|---|---:|
| Infant | 0–2 |
| Childhood | 3–12 |
| Teenage | 13–19 |
| Young Adult | 20–29 |
| Adult | 30–59 |
| Senior | 60–74 |
| Elder | 75–120 |

Players control when to advance their character's age.

### 7. Persistent AI Memory System

Life.exe stores completed experiences and decisions in MongoDB.

Each memory contains:

- Character and event references
- Age and event details
- Selected decision
- Decision mode
- Resulting statistic changes
- Embedding status and metadata

Memories are converted into vector embeddings using Google's Gemini embedding model.

MongoDB Atlas Vector Search retrieves relevant memories using semantic similarity and character-specific filtering.

This allows the AI to consider previous experiences instead of treating every event as an isolated interaction.

### 8. Retrieval-Augmented Generation (RAG)

Life.exe integrates RAG into its event generation and biography workflows.

The process:

1. Convert the current context into a query embedding.
2. Retrieve relevant memories from MongoDB Atlas.
3. Filter memories by character and embedding status.
4. Provide relevant experiences to the LLM.
5. Generate context-aware content using retrieved information.

For biographies, retrieved memories are additionally checked against the authoritative completed event history.

### 9. AI-Generated Biography

At the end of a character's life, the application generates a personalized biography.

The biography uses:

- Character profile and personality
- Complete chronological life history
- Previous decisions and consequences
- Relevant verified memories

The generated biography includes an introduction, chronological chapters, and a final legacy.

The completed event history remains authoritative, preventing retrieved memories from introducing unsupported life experiences.

### 10. AI Reliability and Monitoring

The backend includes several mechanisms to improve AI reliability:

- Structured JSON validation
- Bounded generation retries
- Transient API error handling
- Response truncation detection
- Duplicate event title detection
- Fallback event generation
- Embedding dimension validation
- AI operation metrics

Metrics capture operation type, provider, model, execution time, success status, token usage, and additional metadata.

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- REST APIs

### Database
- MongoDB
- Mongoose
- MongoDB Atlas Vector Search

### Generative AI
- Groq API
- LLM integration
- Prompt engineering
- Structured JSON generation
- Bounded agentic workflows

### Embeddings and Retrieval
- Google Gemini Embedding API
- `gemini-embedding-001`
- 768-dimensional vector embeddings
- Retrieval-Augmented Generation (RAG)
- Semantic vector search

## System Architecture

```text
Life.exe/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── DecisionCard.jsx
│   │   │   └── LifeHistory.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── CharacterCreation.jsx
│   │   │   ├── Game.jsx
│   │   │   └── LifeSummary.jsx
│   │   │
│   │   ├── services/
│   │   │   └── api.js
│   │   │
│   │   ├── styles/
│   │   │   └── global.css
│   │   │
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   └── package.json
│
└── server/
    ├── config/
    │   └── db.js
    │
    ├── controllers/
    │   ├── characterController.js
    │   ├── lifeEventController.js
    │   └── biographyController.js
    │
    ├── models/
    │   ├── Character.js
    │   ├── LifeEvent.js
    │   └── Memory.js
    │
    ├── routes/
    │   ├── characterRoutes.js
    │   ├── lifeEventRoutes.js
    │   └── biographyRoutes.js
    │
    ├── services/
    │   ├── groqClient.js
    │   ├── llmService.js
    │   ├── lifeEngine.js
    │   ├── autopilotService.js
    │   ├── agentService.js
    │   ├── ageService.js
    │   ├── memoryService.js
    │   ├── embeddingService.js
    │   ├── vectorSearchService.js
    │   ├── biographyService.js
    │   └── aiMetricsService.js
    │
    ├── scripts/
    │   ├── backfillMemoryEmbeddings.js
    │   ├── checkMemoryStatus.js
    │   ├── testEmbedding.js
    │   ├── testLLMReliability.js
    │   └── testVectorSearch.js
    │
    ├── server.js
    └── package.json
```

## How It Works

```text
       Create Character
              |
              v
       Generate Life Event
              |
              v
    Retrieve Relevant Memories
              |
              v
       Present Three Choices
              |
              v
    Player Choice / AI Autopilot
              |
              v
       Validate Decision
              |
              v
      Update Character Stats
              |
              v
   Save Life Event and Memory
              |
              v
    Generate Memory Embedding
              |
              v
      Store Vector in MongoDB
              |
              v
      Generate Next Life Event
              |
              v
      Advance Character Age
              |
              v
    Repeat Throughout Life
              |
              v
     Generate Final Biography
```

## AI Architecture

### 1. Life Event Generation — Groq

The event generation service sends the character profile, current statistics, relevant memories, and recent completed events to an LLM.

The LLM generates:

- A life event
- A description of the situation
- Three meaningful choices
- Six statistical effects for each choice

The backend validates the response, checks event titles against completed events, and retries rejected generations within configured limits.

### 2. AI Autopilot — Agentic Workflow

The Autopilot system implements a bounded agent workflow:

```text
Observe Character
       |
       v
Retrieve Relevant Memories
       |
       v
Prepare Character Context
       |
       v
LLM Decision Reasoning
       |
       v
Validate Selected Choice
       |
       v
Return Decision to Backend
```

The agent has a limited number of reasoning iterations and cannot directly modify database records.

### 3. Persistent Memory — Gemini + MongoDB Atlas

Completed life experiences are converted into textual representations and embedded using Google's `gemini-embedding-001` model.

The application uses:

- 768-dimensional embeddings
- `RETRIEVAL_DOCUMENT` for stored memories
- `RETRIEVAL_QUERY` for retrieval queries
- MongoDB Atlas Vector Search with cosine similarity
- Character-specific and embedding-status filters

### 4. Retrieval-Augmented Generation

Retrieved memories provide additional context during event generation and biography generation.

This helps maintain continuity across a character's simulated life.

The biography service also verifies retrieved memory references against completed life events before using them as additional context.

### 5. AI-Generated Biography — Groq

At the end of a character's life, Groq generates a structured biography using the complete recorded history and verified memories.

The backend validates the returned JSON before storing the final biography and updating the character's lifecycle status.

## Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account
- Groq API key
- Google AI API key
- MongoDB Atlas Vector Search support

### 1. Clone the repository

```bash
git clone https://github.com/PiyushB752/life_exe.git
cd life_exe
```

### 2. Install frontend dependencies

```bash
cd client
npm install
```

### 3. Install backend dependencies

```bash
cd ../server
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `server` directory:

```env
PORT=5000

MONGODB_URI=your_mongodb_connection_string

CLIENT_URL=http://localhost:5173

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_groq_model

GOOGLE_API_KEY=your_google_api_key
GOOGLE_EMBEDDING_MODEL=gemini-embedding-001
GOOGLE_EMBEDDING_DIMENSIONS=768
```

Never commit actual API keys or database credentials.

### 5. Configure MongoDB Atlas Vector Search

Create a Vector Search index on the `memories` collection.

**Index name:**

```text
life_memory_vector_index
```

**Index definition:**

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "character"
    },
    {
      "type": "filter",
      "path": "embeddingStatus"
    }
  ]
}
```

Ensure the index is ready before testing memory retrieval.

### 6. Start the backend

From the `server` directory:

```bash
npm run dev
```

### 7. Start the frontend

Open another terminal:

```bash
cd client
npm run dev
```

Open the local Vite URL displayed in your terminal.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/characters` | Create a character |
| GET | `/api/characters` | Retrieve all characters |
| GET | `/api/characters/:id` | Retrieve character details |
| POST | `/api/characters/:characterId/events` | Generate a life event |
| POST | `/api/characters/:characterId/events/:eventId/choose` | Submit a manual decision |
| POST | `/api/characters/:characterId/events/:eventId/autopilot` | Execute an AI decision |
| POST | `/api/characters/:characterId/advance-age` | Advance character age |
| GET | `/api/characters/:characterId/memories` | Retrieve character memories |
| POST | `/api/biography/:characterId/end-life` | End life and generate biography |

## Key Engineering Concepts

- Full-stack application development
- RESTful API architecture
- MongoDB schema design and relationships
- Database transactions and lifecycle consistency
- LLM integration and prompt engineering
- Structured AI output validation
- Retrieval-Augmented Generation (RAG)
- Vector embeddings and semantic search
- Persistent, character-specific AI memory
- Bounded agentic AI workflows
- Context-aware content generation
- Duplicate event title detection
- Retry mechanisms and fallback handling
- AI latency and token-usage monitoring

## Project Goal

Life.exe explores how Generative AI can be combined with traditional application logic to create interactive experiences that evolve through user decisions.

Rather than simply generating stories, it maintains a persistent simulation with character state, meaningful decisions, consequences, memories, and a final life history.

**One character. Countless possibilities. One lifetime.**

## Live Application

[Try Life.exe](https://life-exe-rose.vercel.app/)
