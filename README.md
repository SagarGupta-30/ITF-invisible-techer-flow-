
# ITF (Invisible Teacher Flow)
> **AI SmartBoard Lesson Generator & 60fps Output Studio**  
> *Transforming static question images and teacher voice notes into synchronized, handwritten EdTech whiteboard video lessons.*

[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Gemini 2.5 Flash](https://img.shields.io/badge/AI-Gemini%202.5%20Flash-4285F4?logo=google&logoColor=white)](https://deepmind.google/technologies/gemini/)

**Live Links:**
- **Live Frontend (Vercel):** https://itf-studio.vercel.app/
- **Backend API (Render):** https://itf-backend.onrender.com
- **GitHub Repository:** https://github.com/SagarGupta-30/ITF-invisible-techer-flow-

---

## 💡 Executive Summary & Problem Statement

In online education and doubt resolution (such as Physics Wallah, Khan Academy, and Unacademy), teachers face a major bottleneck:
- **The Problem:** Creating a concise 1-minute video solution requires screen recording software, pen tablets, microphone calibration, and post-production video editing—taking **30 to 60 minutes per problem**.
- **The ITF Solution:** A teacher simply captures a photo/screenshot of the question slide and speaks their natural explanation into a phone or microphone. **ITF automatically listens, understands the pedagogical intent, and synthesizes an authentic 60fps handwritten SmartBoard lesson** complete with question text highlighting, a preliminary physics diagram, calculus derivations, an emerald answer box, option circling, synchronized laser pointer tracking, and native audio—all exportable to high-definition MP4/WebM video in real time.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client (React + Vite SPA)"]
        UI["Landing Page / Upload Dropzone"]
        Studio["Output Studio (SmartCanvas 60fps)"]
        Exporter["Video Exporter (Web Audio + MediaRecorder)"]
    end

    subgraph Backend ["Backend API (Express.js on Render)"]
        Route["POST /api/generate"]
        Hasher["SHA-256 Buffer Hasher"]
        
        subgraph Layer1 ["Layer 1: Resilient Cache (<20ms)"]
            Mongo[("MongoDB Atlas")]
            MemCache["In-Memory LRU Map"]
        end
        
        subgraph Layer2 ["Layer 2: Multimodal AI Cascade"]
            T1["Tier 1: Gemini 2.5 Flash (Vision + Audio)"]
            T2["Tier 2: Gemini 2.5 Flash-Lite"]
            T3["Tier 3: Groq LLaMA 3.3 + Whisper"]
        end
        
        subgraph Layer3 ["Layer 3: Deterministic Failsafe"]
            Offline["Curated Kinematics Pedagogical Fallback"]
        end
    end

    UI -->|"Upload Slide Image + Teacher Audio"| Route
    Route --> Hasher
    Hasher -->|"Query Content Hash"| Layer1
    Layer1 -->|"Cache Hit (<20ms, 0 AI calls)"| Studio
    Layer1 -->|"Cache Miss"| Layer2
    Layer2 -->|"Quota / Rate Limit Fallback"| Layer3
    Layer2 -->|"Save New Lesson"| Layer1
    Layer3 -->|"Save New Lesson"| Layer1
    Layer1 -->|"Return Structured Timeline JSON"| Studio
    Studio -->|"Export Synced Lesson"| Exporter
```

---

## 🎓 3-Phase Teaching Pedagogy ("Diagram First!")

ITF enforces authentic Indian competitive coaching pedagogy (JEE/NEET standard):

```
       Phase 1 (0s–14s)                 Phase 2 (14s–22s)                  Phase 3 (22s–55s)
┌────────────────────────────┐    ┌────────────────────────────┐    ┌────────────────────────────┐
│   UNDERSTAND THE QUESTION  │    │   VISUALIZE WITH DIAGRAM   │    │  STEP-BY-STEP DERIVATION   │
│ • Laser pointer scanning   │───▶│ • "Diagram First" Rule     │───▶│ • Calculus: v = ds/dt      │
│ • Yellow text highlighting │    │ • 1D Motion track line     │    │ • Factor 3t(4 - t) = 0     │
│ • Red wavy formula underline│   │ • Start & End state dots   │    │ • Emerald Answer Box       │
│ • Key condition detection  │    │ • Trajectory arrow (s(t))  │    │ • Option (B) looped in oval│
└────────────────────────────┘    └────────────────────────────┘    └────────────────────────────┘
```

1. **Phase 1: Understand the Question (0s – 14s)**
   - Red laser pointer guides the student's eyes across the problem text.
   - Yellow semi-transparent marker highlights `"starting from rest (at t = 0)"`.
   - Red teacher ink underlines the displacement function `$s = 6t^2 - t^3$`.
   - Yellow marker highlights the question condition `"velocity becomes zero again"`.

2. **Phase 2: Visualize with a Diagram (14s – 22s)**
   - **Pedagogical Rule:** *Never write equations without first anchoring physical intuition.*
   - Progressive horizontal motion track line drawn at the top of the solution board.
   - Start point `•` labeled with handwriting: `t = 0, v = 0 (Rest)`.
   - Trajectory motion vector arrow: `Particle Motion s(t) ──▶`.
   - End point `•` labeled with handwriting: `t = ?, v = 0 (Stops again)`.

3. **Phase 3: Step-by-Step Derivation & Answer (22s – 55s)**
   - Definition of instantaneous velocity: `v = ds/dt = d/dt(6t² - t³)`.
   - Time derivative evaluation: `v(t) = 12t - 3t²`.
   - Setting target velocity: `12t - 3t² = 0`.
   - Factored roots: `3t(4 - t) = 0  =>  t = 0 s  or  t = 4 s`.
   - Emerald hand-drawn answer box: `Ans: t = 4 s ✓`.
   - Curved directional arrow pointing to Option `(B)`.
   - Option `(B) 4 s` looped in an emerald oval.

---

## ⚡ 3-Layer Zero-Limit Architecture

| Layer | Component | Latency | Cost | Function |
| :--- | :--- | :--- | :--- | :--- |
| **Layer 1** | **SHA-256 Content-Hash Cache** | `< 20ms` | `$0.00` | Immediate retrieval of identical `image + audio` uploads from MongoDB Atlas (or in-memory LRU). Deduplicates duplicate file uploads automatically. |
| **Layer 2** | **Multi-Model Multimodal AI Cascade** | `1.5s – 4s` | Minimal | Analyzes slide image + audio explanation in parallel: <br>• **Tier 1:** Gemini 2.5 Flash via `@google/genai`<br>• **Tier 2:** Gemini 2.5 Flash-Lite<br>• **Tier 3:** Groq LLaMA 3.3 + Whisper |
| **Layer 3** | **Deterministic Offline Failsafe** | `< 5ms` | `$0.00` | Zero-crash fallback ensuring 100% demo uptime even without internet, invalid API keys, or rate limits. |

---

## 🚀 Free Cloud Deployment Guide

ITF is pre-configured for zero-cost deployment using **Render** (Backend) and **Vercel** (Frontend).

### 1. Deploy Backend to Render (Free Web Service)

1. Fork or push your ITF repository to GitHub.
2. Sign in to [Render Dashboard](https://dashboard.render.com/) and click **New + $\rightarrow$ Web Service**.
3. Select your repository and specify:
   - **Name:** `itf-backend`
   - **Root Directory:** `backend`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add the following **Environment Variables** in the Render UI:
   ```env
   NODE_ENV=production
   PORT=5000
   FRONTEND_URL=https://itf-studio.vercel.app,http://localhost:3000
   JWT_SECRET=your_strong_jwt_secret_here
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/itf?retryWrites=true&w=majority
   GEMINI_API_KEY=your_gemini_api_key_here
   GROQ_API_KEY=your_groq_api_key_here
   ```
5. Click **Create Web Service**. Note your public URL (e.g., `https://itf-backend.onrender.com`).

---

### 2. Deploy Frontend to Vercel (Free Static / SPA)

1. Sign in to [Vercel](https://vercel.com/) and click **Add New... $\rightarrow$ Project**.
2. Select your repository and configure:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
3. Add the **Environment Variable**:
   ```env
   VITE_API_URL=https://itf-backend.onrender.com
   ```
4. Click **Deploy**. Vercel will build the frontend, and the included `frontend/vercel.json` rewrite rule guarantees that client-side routing works seamlessly on reloads!

---

## 💻 Local Development Setup

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0

### Quick Start (Full Monorepo)

```bash
# 1. Clone repository
git clone https://github.com/SagarGupta-30/ITF-invisible-techer-flow-.git
cd ITF-invisible-techer-flow-

# 2. Install root and sub-package dependencies
npm run install:all

# 3. Setup backend environment variables
cp backend/.env.example backend/.env
# Edit backend/.env and add your GEMINI_API_KEY and MONGODB_URI (optional)

# 4. Setup frontend environment variables
cp frontend/.env.example frontend/.env

# 5. Run both Frontend & Backend concurrently
npm run dev
```

- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:5000](http://localhost:5000)
- **Health Check:** [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## 📡 REST API Reference

### 1. Health Check
`GET /api/health`
```json
{
  "success": true,
  "app": "ITF - Invisible Teacher Flow",
  "stage": "Layer 2 AI Cascade Ready",
  "database": "MongoDB Atlas Connected",
  "cachedCount": "MongoDB Managed",
  "aiProviders": { "gemini": true, "groq": true },
  "tierStatus": {
    "tier1": "gemini-2.5-flash (Active)",
    "tier2": "gemini-2.5-flash-lite (Active)",
    "tier3": "groq-whisper-llama (Active)",
    "tier4": "offline-fallback (Always Ready)"
  }
}
```

### 2. Generate Teacher Flow
`POST /api/generate`  
- **Headers:** `Content-Type: multipart/form-data`
- **Body:**
  - `image` or `slide`: Image file (`.png`, `.jpg`, `.jpeg`, `.webp`)
  - `audio`: Audio file (`.mp3`, `.wav`, `.m4a`, `.webm`, `.ogg`)
- **Response:** Structured SmartBoard JSON with `contentHash`, `imageUrl`, `audioUrl`, `totalDuration`, and an array of progressive pedagogical `actions`.

### 3. List & Update Lessons
- `GET /api/lessons` — Retrieve recent lessons from cache.
- `GET /api/lessons/:id` — Retrieve lesson details by `_id` or `contentHash`.
- `PUT /api/lessons/:id` — Persist edited timeline actions and annotations updated via the SmartBoard Edit Drawer.

---

## 🎨 Frontend Studio Experience & UI Highlights

The frontend (`frontend/src/`) guides educators through a 4-stage workflow, with centralized API routing in `frontend/src/config.js` (`API_BASE_URL` resolving `http://localhost:5000` locally and `https://itf-backend.onrender.com` in production):

1. **Educator Authentication (`AuthPage.jsx`):** Clean **Email (Gmail) + Password** Sign Up (`Full Name`, `Email`, `Password`) and Log In backed by JWT.
2. **Studio Homepage (`WelcomeHome.jsx`):** Wide-range orbital STEM subject preview cards (Mathematics, Physics, Biology) and a **Cinema Demo Modal** playing the bundled 43.5s Kinematics lesson (`/instant-demo.webm` / `/instant-demo.mp4`).
3. **Work Dashboard (`LandingPage.jsx`):** Dual upload workspace for question slide images and teacher audio, paired with a dynamic 3-slot **Recent Generated Lessons** strip synced with `GET /api/lessons` and `localStorage` (`itf_recent_lessons`).
4. **SmartBoard Studio (`OutputStudio.jsx`):** 60fps synchronized whiteboard player with an interactive Edit Drawer and silent background video export.

---

## 🎥 Video Export & Audio Synchronization

The SmartBoard output player features real-time canvas capture synchronized with Web Audio:
- **Silent Background Recording:** Clicking **Export Video** immediately pauses interactive playback and routes Web Audio exclusively through `MediaStreamAudioDestinationNode` so the synced lesson renders and downloads silently in the background without emitting audio through speakers.
- **60fps HTML5 Canvas Recording:** Driven by `canvas.captureStream(60)`.
- **Progress Feedback:** Displays live progress (`"Recording Synced Lesson... 00:14 / 00:55"`).
- **Direct Download:** Automatically packages and downloads the synced lesson video as `.webm` / `.mp4`.

---

## 🔐 Authentication & Per-User Data Isolation
- **Email (Gmail) + Password Auth:** Users register (`POST /api/auth/register`) with `name`, normalized `email`, and `password` (`bcryptjs` hashed), receiving a signed JWT (`JWT_SECRET` required in production) and sequential `userNumber`.
- **Login & Session Verification:** `POST /api/auth/login` authenticates by normalized `email` + `password`; `GET /api/auth/me` verifies active JWT sessions. (`POST /api/auth/google` is disabled and returns `403`).
- **Per-User Lesson Scoping:** Lesson endpoints (`/api/lessons`, `/api/projects`, `/api/generate`) are protected by `requireAuth` and scoped strictly to `userId`, with client-side session (`itf_token`, `itf_current_user`) and lesson cache (`itf_recent_lessons*`) cleanup on logout or `401`.

---

## 📄 License
MIT License. Built for Physics Wallah EdTech Innovation.
