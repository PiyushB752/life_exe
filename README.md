# Life.exe — AI-Powered Life Simulation

**What if you could simulate an entire human life with AI?**

Life.exe is an AI-powered human life simulation application where users create a character and experience life from birth to old age. Using Large Language Models (LLMs), the application generates personalized life events, makes autonomous decisions through AI Autopilot, tracks life experiences, and creates a final biography based on the character's journey.

The project combines traditional full-stack development with Generative AI to create a dynamic, context-aware life simulation.

## Features

### 1. Character Creation
Create a virtual human character by defining:
- Name and gender
- Physical appearance
- Personality
- Family background
- Environment

### 2. AI Life Event Generation
- Generates realistic, age-appropriate life events.
- Considers personality, family background, environment and current stats.
- Provides three meaningful choices for every event.
- Uses AI-generated situations rather than relying entirely on predefined stories.

### 3. Interactive Decision Making
- Choose how your character responds to life events.
- Every decision affects the character's stats.
- Experience different outcomes based on decisions.

### 4. AI Autopilot
- Allows AI to make decisions automatically.
- Analyzes available choices and character context.
- Selects an appropriate decision and provides a reason.

### 5. Character Stats
Track six important attributes throughout life:

| Stat | Description |
|---|---|
| Health | Physical well-being |
| Happiness | Emotional well-being |
| Intelligence | Learning and knowledge |
| Confidence | Self-belief |
| Wealth | Financial condition |
| Social Skills | Social interactions |

Each stat ranges from 0 to 100.

### 6. Life Progression
The simulation follows seven life stages:

| Life Stage | Age |
|---|---|
| Infant | 0–2 |
| Childhood | 3–12 |
| Teenage | 13–19 |
| Young Adult | 20–29 |
| Adult | 30–59 |
| Senior | 60–74 |
| Elder | 75–120 |

Players control when to advance their character's age.

### 7. Memory System
- Stores completed life events and decisions.
- Tracks the character's experiences and their consequences.
- Maintains a persistent history of the simulated life.

### 8. AI-Generated Biography
At the end of life, the AI generates a personalized biography using the character's profile, completed events and stored memories.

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

### AI Integration
- Groq API
- Large Language Models (LLMs)
- Prompt Engineering
- Structured JSON Generation

## Project Architecture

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
    │   ├── ageService.js
    │   ├── memoryService.js
    │   └── biographyService.js
    │
    ├── .env
    ├── server.js
    └── package.json
```

## How It Works

```text
Create Character
       |
       v
Generate AI Life Event
       |
       v
Present Three Choices
       |
       v
Player Choice / AI Autopilot
       |
       v
Update Character Stats
       |
       v
Save Life Memory
       |
       v
Generate Next Event
       |
       v
Player Advances Age
       |
       v
Repeat Until End of Life
       |
       v
Generate AI Biography
```

## AI Integration

Life.exe uses an LLM through the Groq API for three primary tasks:

**1. Life Event Generation**

The LLM receives the character's profile, age, personality and stats, then generates a context-aware life event with three choices and their corresponding stat effects.

**2. AI Autopilot**

The LLM evaluates available choices against the character's current circumstances and selects one automatically.

**3. Biography Generation**

The LLM uses stored memories and completed events to generate a personalized life story.

The backend validates AI-generated JSON before applying decisions or saving generated content.

## Installation and Setup

### Prerequisites
- Node.js
- MongoDB or MongoDB Atlas
- Groq API key
- npm

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
cd life-exe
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
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_groq_model
CLIENT_URL=http://localhost:5173
```

Never commit your actual API keys or database credentials.

### 5. Start the backend

```bash
cd server
npm run dev
```

### 6. Start the frontend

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
| GET | `/api/characters` | Get all characters |
| GET | `/api/characters/:id` | Get character details |
| POST | `/api/characters/:characterId/events` | Generate a life event |
| POST | `/api/characters/:characterId/events/:eventId/choose` | Submit a decision |
| POST | `/api/characters/:characterId/events/:eventId/autopilot` | Let AI decide |
| POST | `/api/characters/:characterId/advance-age` | Advance character age |
| GET | `/api/characters/:characterId/memories` | Retrieve life memories |
| POST | `/api/biography/:characterId/end-life` | End life and generate biography |

## Key Engineering Concepts

- RESTful API design
- MongoDB schema design and relationships
- LLM integration and prompt engineering
- Structured AI output validation
- Context-aware content generation
- Persistent memory management
- AI decision-making
- Database transactions
- Error handling and fallback mechanisms
- Age-based state management

## Project Goal

Life.exe explores how Generative AI can be combined with traditional application logic to create interactive experiences that evolve with user decisions.

Rather than simply generating a story, it simulates a character's life through persistent state, meaningful decisions, consequences and memories.

**One character. Countless possibilities. One lifetime.**

## Deployed Link

Live Application Link  - https://life-exe-rose.vercel.app/
