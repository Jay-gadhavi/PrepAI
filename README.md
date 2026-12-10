# PrepAI — Resume Review & Mock Interview Studio

**PrepAI** is a full-stack AI interview preparation web application built with a **3-stage Document-Review Canvas** workflow (`1. Upload` → `2. Resume Review` → `3. Mock Interview`). Candidates upload a PDF resume (with an optional target role and job description), inspect their extracted document alongside inline ATS bullet rewrites and skill-gap scores, and practice tailored technical & HR rounds with real-time AI evaluation.

---

## Screenshots

| 1. Upload & Job Description | 2. Document-Review Canvas |
| :---: | :---: |
| ![Upload Resume](docs/screenshots/01-upload.png) | ![Resume Review](docs/screenshots/02-resume-review.png) |

| 3. Mock Interview & Evaluation | 4. AMOLED Dark Mode |
| :---: | :---: |
| ![Mock Interview](docs/screenshots/03-mock-interview.png) | ![AMOLED Dark Mode](docs/screenshots/04-dark-mode.png) |

---

## Key Features

- **In-Memory PDF Parsing & Validation:** Extracts and normalizes resume text via `multer.memoryStorage()` and `pdf-parse` with zero disk writes, rejecting non-resume or empty PDFs automatically.
- **Target Role & Job Description Matching:** Benchmarks candidate skills against an optional `targetRole` and `jobDescription` to surface missing competencies and role-specific gaps.
- **Annotated Document Review:** Displays the parsed resume side-by-side with domain competency scores, verified strengths, focus areas, ATS optimization tips, and copyable bullet-point rewrites.
- **Customizable Mock Interview & Round Summary:** Supports `Mixed`, `Technical`, and `HR / STAR` modes across `Junior`, `Mid`, and `Senior` levels, with `Ctrl + Enter` submission, strict relevance scoring (`0%` for gibberish/empty input), and end-of-round hiring summaries.
- **Saved History & Authentication:** JWT + `bcryptjs` authentication with a slide-over history drawer to reopen or delete past resume reviews (including persisted interview questions).
- **UI/UX Craft:** Paper White light mode and AMOLED Black dark mode (`T` shortcut) with Emerald Teal accents, GSAP transitions (`prefers-reduced-motion` aware), skeleton loaders, toast notifications, password visibility toggle, and accessible keyboard navigation.
- **Security & Reliability:** Sliding-window rate limiting, prompt-injection delimiters, sanitized inputs, CORS origin allowlisting, `GET /api/health` monitoring, and graceful `503` responses when MongoDB is unavailable.

---

## Tech Stack

- **Frontend:** React 18 (Vite), Tailwind CSS v4, GSAP, Lucide Icons
- **Backend:** Node.js, Express 5, MongoDB (Mongoose 9)
- **AI Integration:** Groq API (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`) with structured JSON enforcement and local fallbacks
- **Auth & Processing:** JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `multer`, `pdf-parse`

---

## Project Structure

```text
PrepAI/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/     # Navbar, ResumeUpload, SkillDashboard, MockInterview, HistoryPanel, AuthModal, Footer
│   │   ├── api.js          # API base URL configuration
│   │   ├── App.jsx         # 3-stage Document-Review Canvas & global state
│   │   └── index.css       # Paper White / AMOLED Dark theme tokens & scrollbar
│   └── vite.config.js
└── server/                 # Express + MongoDB backend
    ├── config/db.js        # MongoDB connection & health helper
    ├── middleware/         # JWT auth (protect / optionalAuth) & rate limiter
    ├── models/             # User, ResumeAnalysis, InterviewSession
    ├── routes/             # /api/auth/* and /api/* (upload, analyze, questions, evaluate, history, health)
    ├── services/           # groqService.js
    ├── utils/              # resumeCleaner.js, resumeValidator.js
    └── tests/              # Automated node --test suite
```

---

## API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server, MongoDB, and AI configuration status |
| `POST` | `/api/upload` | Parse and validate an uploaded PDF resume in memory |
| `POST` | `/api/analyze` | Extract skills, gaps, ATS tips, and bullet rewrites |
| `POST` | `/api/questions` | Generate tailored technical / HR interview questions |
| `POST` | `/api/evaluate` | Score a candidate's answer with STAR feedback |
| `POST` | `/api/interview-summary` | Generate an overall hiring summary for a round |
| `GET` | `/api/history` | Fetch authenticated user's saved analyses & sessions |
| `PATCH` | `/api/history/:id/questions` | Persist generated questions on a saved analysis |
| `DELETE` | `/api/history/:id` | Delete a saved analysis and its interview sessions |
| `POST` | `/api/auth/register` | Register a new candidate account |
| `POST` | `/api/auth/login` | Authenticate and receive a JWT |
| `GET` | `/api/auth/me` | Fetch current authenticated user & history |

---

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB running locally (`mongodb://localhost:27017`) or a MongoDB Atlas URI
- Groq API Key from [console.groq.com/keys](https://console.groq.com/keys)

### 1. Clone the repository

```bash
git clone https://github.com/Jay-gadhavi/PrepAI.git
cd PrepAI
```

### 2. Configure & start the backend

```bash
cd server
npm install
```

Create `server/.env` based on `server/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/prepai
JWT_SECRET=your_jwt_secret_here
GROQ_API_KEY=gsk_your_groq_api_key_here
```

Start the server:

```bash
npm run dev
```

### 3. Start the frontend

In a separate terminal:

```bash
cd client
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Verification & Tests

Run backend unit/schema tests (`node --test`):

```bash
cd server
npm test
```

Build the frontend for production:

```bash
cd client
npm run build
```
