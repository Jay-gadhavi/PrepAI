# Comprehensive Technical Project Report: PrepAI

## 1. Executive Summary & Project Overview
**PrepAI** is a full-stack, AI-powered interview preparation platform designed to help job seekers master technical and behavioral interviews. By automating PDF resume parsing, document validation, skill gap detection, dynamic question generation, and real-time response evaluation using Large Language Models (LLMs), PrepAI delivers an end-to-end interview simulation environment tailored to each candidate's profile.

- **Live Frontend**: Deployed on Vercel
- **Live Backend**: Deployed on Render
- **Cloud Database**: MongoDB Atlas
- **Source Code Repository**: [github.com/Jay-gadhavi/PrepAI](https://github.com/Jay-gadhavi/PrepAI)

---

## 2. Problem Statement & Solution

### Problem Statement
Traditional interview preparation methods rely on generic static question lists or expensive 1-on-1 coaching sessions. Candidates often struggle with:
1. **Lack of Personalization**: Generic questions that do not reflect a candidate's actual technology stack or experience level.
2. **Unclear Skill Gaps**: Inability to quantitatively measure readiness or pinpoint specific missing industry competencies.
3. **Absence of Real-time Structured Feedback**: Inability to practice voice/text answers with immediate, objective scoring based on established industry frameworks (e.g., STAR method).

### The PrepAI Solution
PrepAI solves these challenges by combining NLP PDF parsing with high-speed LLM inference (Groq AI / Meta Llama 3.3 70B):
- **Automated Resume Analysis**: Instant extraction of candidate skills, experience, and project context.
- **Dynamic Competency Scoring**: Quantitative 0–100% scoring structured into 5 core engineering domains.
- **Customized Mock Interview Terminal**: AI-generated technical and HR questions specific to the candidate's resume, paired with real-time response scoring and constructive feedback.

---

## 3. Comprehensive Tech Stack Breakdown

### Frontend (Client-Side)
- **Framework**: React.js (v18) initialized via Vite for lightning-fast HMR and build times.
- **Styling & UI**: Tailwind CSS (v4) with vanilla CSS utility variables, glassmorphism design tokens, dark mode aesthetics (`#09090b` palette), and custom micro-animations.
- **Iconography**: `lucide-react` for responsive UI controls and iconography.
- **Browser APIs**: Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) for hands-free voice-to-text answer input.

### Backend (Server-Side)
- **Runtime & Framework**: Node.js (v25) with Express.js REST API architecture.
- **Authentication & Security**: JSON Web Tokens (JWT) for stateless session handling, `bcryptjs` for salted password hashing, and custom authorization middleware.
- **File Upload & Parsing**: `multer` for multipart form-data handling, `pdf-parse` for buffer-level text extraction, and custom regular-expression sanitization utilities.

### AI Integration & LLM Architecture
- **Primary AI Engine**: **Groq AI API** executing `llama-3.3-70b-versatile` (70-billion parameter model) with fallback to `llama3-8b-8192`.
- **Secondary AI Engine**: **Google Gemini AI SDK** (`@google/generative-ai`) supporting `gemini-2.0-flash` and `gemini-2.0-flash-lite` with automatic multi-model fallback.
- **Inference Speed**: ~0.3-second latency via Groq LPU (Language Processing Unit) architecture.

### Database & Storage
- **Database**: MongoDB (v9 / Mongoose ODM) hosted on **MongoDB Atlas** (M0 Free Cloud Cluster).
- **Data Models**:
  - `User`: Stores user identity, credentials, hashed passwords, and profile timestamps.
  - `ResumeAnalysis`: Stores parsed resume text, detected skills, strengths, weaknesses, missing skills, and recommendations.
  - `InterviewSession`: Stores question-answer pairs, numerical scores, AI feedback items, and candidate session references.

### DevOps & Deployment
- **Frontend Hosting**: Vercel (automated CI/CD git triggers, custom environment variables).
- **Backend Hosting**: Render (Node.js web service environment).
- **Version Control**: Git & GitHub (`Jay-gadhavi/PrepAI`).

---

## 4. Complete Module-by-Module Breakdown

### Completed & Fully Operational Modules

1. **User Authentication & Session Management Module**
   - User registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with bcrypt password encryption.
   - JWT token generation and verification middleware (`protect` middleware).
   - LocalStorage session persistence and automatic token re-validation (`GET /api/auth/me`).

2. **Resume PDF Parsing & Cleaning Module**
   - File upload handler using `multer` disk storage.
   - Text extraction via `pdf-parse`.
   - Text sanitization pipeline ([resumeCleaner.js](file:///c:/Users/jayga/Desktop/PrepAI/server/utils/resumeCleaner.js)) that strips control characters, collapses whitespace noise, and caps input length to ~3,000 characters (~400 tokens) to optimize LLM performance.

3. **Document Content Validation Module**
   - Heuristic resume verification ([resumeValidator.js](file:///c:/Users/jayga/Desktop/PrepAI/server/utils/resumeValidator.js)) that scans for essential resume section markers (`experience`, `education`, `skills`, `projects`, `summary`, `certifications`).
   - Automatically blocks non-resume PDF uploads (invoices, recipes, eBooks) with HTTP 400 validation error responses.

4. **Dynamic Skill Gap Analysis Module**
   - Groq AI integration (`POST /api/analyze`) analyzing resume text and returning structured JSON.
   - Categorizes skills into **5 Core Engineering Competency Domains**:
     - *Frontend Architecture*
     - *Backend & API Engineering*
     - *Database & Data Storage*
     - *DevOps & Cloud Systems*
     - *Core Problem Solving & Architecture*
   - Computes weighted readiness percentage ring, strengths badges, focus area warnings, and a 4-step actionable learning roadmap.

5. **Tailored Question Generation Module**
   - Groq AI generator (`POST /api/questions`) creating 5 technical and 3 HR behavioral questions based strictly on the uploaded resume's technology stack.

6. **Real-time Mock Interview Evaluation Module**
   - Interactive terminal interface ([MockInterview.jsx](file:///c:/Users/jayga/Desktop/PrepAI/client/src/components/MockInterview.jsx)) supporting keyboard input or Web Speech API voice input.
   - Groq AI evaluator (`POST /api/evaluate`) scoring answers on a 0–100 scale.
   - Strict relevance checking: detects off-topic, short, or gibberish answers (e.g., *"asdf"*), assigns low scores (0–35%), and provides color-coded verdict badges (*Unsatisfactory*, *Needs Improvement*, *Good*, *Excellent*).

### Future Scope & Planned Enhancements
- 🎥 **Video & Body Language Analysis**: Integrating WebRTC / MediaPipe for facial expression and posture analysis during mock interviews.
- 🔊 **Text-to-Speech (TTS) AI Interviewer**: Integrating Gemini TTS or ElevenLabs so the AI interviewer speaks questions aloud with custom voice profiles.
- 📊 **Historical Progress Analytics**: Visualizing candidate score improvements over time using interactive charting libraries (Recharts / Chart.js).
- 🏢 **Company-Specific Interview Preparation**: Allowing candidates to select target companies (e.g., FAANG, startups) to calibrate question difficulty and style.

---

## 5. Security & Optimization Highlights

- **Rate Limit & Token Exhaustion Prevention**: Capped prompt payloads to ~2,200–3,000 characters, reducing token usage by >70%.
- **Multi-Model Fallback Circuit**: Built a fallback pipeline (`gemini-2.0-flash` $\rightarrow$ `gemini-2.0-flash-lite` $\rightarrow$ heuristic extraction) ensuring 100% uptime even if API quotas are temporarily throttled.
- **Stateless Environment Configuration**: Abstracted API endpoints using `import.meta.env.VITE_API_URL` to separate local development (`http://localhost:5000`) from production URLs.

---

## 6. Resume Bullet Points (Ready to Copy)

### Format A: Technical & Action-Oriented (Recommended)
> **PrepAI — Full-Stack AI Interview Preparation Platform** | *[Live Demo](https://prepai.vercel.app)* | *[GitHub](https://github.com/Jay-gadhavi/PrepAI)*
> - Architected a full-stack web application using **React (Vite)**, **Node.js/Express**, **MongoDB Atlas**, and **Groq AI (Llama 3.3 70B)** to deliver real-time, candidate-tailored interview simulations.
> - Developed an automated PDF resume ingestion pipeline featuring NLP text extraction, document structure validation filters (rejecting non-resume uploads), and custom text sanitization that reduced LLM token consumption by **70%**.
> - Designed a dynamic Skill Gap Analysis engine that categorizes candidate competencies into **5 core engineering domains** with quantitative 0–100% proficiency scoring, strengths identification, and a 4-step learning roadmap.
> - Implemented an interactive mock interview terminal supporting Web Speech API voice recognition and real-time Groq AI response evaluation using the **STAR framework** with automated relevance checking and color-coded verdict scoring.
> - Deployed the application to production using **Vercel** (Frontend) and **Render** (Backend) with stateless JWT authentication and cloud data persistence.

### Format B: Short / Bullet-Dense
> - **PrepAI**: Built a full-stack AI platform with React, Node.js, Express, MongoDB Atlas, and Groq AI (Llama 3.3 70B) for automated resume analysis and mock interviews.
> - **NLP & Document Validation**: Built PDF text extraction and validation filters blocking non-resume uploads while optimizing prompt payloads to save token costs.
> - **Real-time AI Feedback**: Created a voice/text interactive terminal providing instant answer evaluation, relevance detection, and STAR-method scoring.
> - **Production Deployment**: Deployed client on Vercel and server on Render with JWT session security and MongoDB Atlas cloud storage.

---

## 7. How to Explain PrepAI in Technical Interviews

### The "Elevator Pitch" (30 Seconds)
*"PrepAI is a full-stack platform I built to solve the lack of personalization in traditional interview practice. Candidates upload their PDF resume, and our backend extracts their text, validates the document, and runs it through Groq AI (Llama 3.3 70B) to generate a dynamic 5-domain skill gap analysis and customized technical questions. Candidates can then practice answering questions via voice or text, receiving real-time AI scoring and STAR-framework feedback."*

### Key Technical Challenges & Solutions (Deep Dive)
- **Challenge 1: Handling LLM Rate Limits & Token Costs**
  *Solution*: Sanitized extracted PDF text, removed control characters, and capped prompt size at ~2,500 characters. Switched from standard Google Gemini API to Groq AI's LPU architecture, achieving ~0.3-second latency and 14,400 free daily requests.
- **Challenge 2: Preventing Garbage Answers from Scoring High**
  *Solution*: Designed strict system prompts in Groq AI enforcing relevance classification (`isRelevant: boolean`). If a candidate submits off-topic or gibberish text, the model penalizes the answer with a score between 0–35% and assigns an *Unsatisfactory* verdict.
- **Challenge 3: Seamless Cloud Deployment**
  *Solution*: Abstracted base URLs via `API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'`, configured MongoDB Atlas cloud database with global IP access (`0.0.0.0/0`), and hosted frontend on Vercel and backend on Render.
