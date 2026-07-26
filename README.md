<div align="center">

<h1>🧠 MindMap AI</h1>

<p>AI-powered 3D knowledge mapping & collaborative study platform</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase" />
  <img src="https://img.shields.io/badge/Firebase-Realtime-FFCA28?style=flat-square&logo=firebase" />
  <img src="https://img.shields.io/badge/Three.js-3D-black?style=flat-square&logo=three.js" />
  <img src="https://img.shields.io/badge/React_Native-Expo-0000FF?style=flat-square&logo=expo" />
  <img src="https://img.shields.io/badge/Gemini-AI-4285F4?style=flat-square&logo=googlegemini" />
</p>

<p>
  <a href="#features">Features</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#project-structure">Structure</a> ·
  <a href="#api-routes">API Routes</a> ·
  <a href="#deployment">Deployment</a>
</p>

</div>

---

## Overview

MindMap AI is a full-stack graduation project that turns passive studying into active, visual, AI-assisted learning. Students upload PDFs or Word documents (or paste notes) — Gemini extracts concepts and builds an interactive 3D knowledge graph. They can then study with an AI tutor, collaborate in real-time, take AI-generated active-recall quizzes with AI-graded answers, and track their progress over time.

The repository is a monorepo containing two apps: the Next.js web app in `mindmap-web` and the React Native (Expo) mobile app in `mindmap-mobile`.

---

## Features

### 🗺️ 3D Knowledge Maps
- Interactive WebGL graph rendered with **Three.js**
- Nodes as glowing 3D spheres, edges as connecting lines
- GSAP camera fly-in animations and node pop-in transitions
- Click any node to inspect, summarize, or ask the AI about it
- Drag to orbit, scroll to zoom

### 🤖 AI Features (Google AI Studio — Gemini)
- **PDF/DOCX → Map generation** — upload a PDF or Word document, Gemini extracts concepts and auto-builds the graph
- **AI Tutor** — streaming chat contextually aware of your map and selected node
- **Active recall quiz generation** — Gemini generates a mix of multiple-choice and short-answer (typed) questions from your map nodes
- **AI answer grading** — typed answers are graded by Gemini for correctness/partial credit, not just exact string match
- **Node summarizer** — one-click AI summary for any concept
- **Semantic search** — find nodes by meaning using pgvector embeddings

### 👥 Real-time Collaboration (Firebase)
- Live node position sync across all editors (<50ms via Firebase RTDB)
- User presence bar — see who's online with colored avatar bubbles
- Cursor tracking per user
- Invite by email with Editor/Viewer roles
- In-session comments via Firestore

### 📱 Mobile App (React Native + Expo)
- Supabase auth with session persistence
- Browse and search all your maps
- Per-map screen with Concepts, Graph, People, and Notes tabs
- Orbital and network graph views of your map
- **Dedicated AI Tutor screen** — opened from a floating action button on the map screen, with streaming chat and multi-thread conversation history per map
- 3D flip flashcard review with Reanimated
- FCM push notifications — study reminders, collab invites, quiz nudges
- Full offline flashcard mode

### 📊 Analytics & Progress
- 30-day activity bar chart
- Per-map mastery rings (SVG donut charts)
- Quiz session history with score trends
- Weekly study report card

### 🌐 Public Explore
- Browse community knowledge maps
- Search by title or description
- Sort by popular / recent / most forked
- One-click fork — deep-clones all nodes and edges to your account
- 5-star rating system

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16 App Router, shadcn/ui, Tailwind CSS |
| **Animations** | Framer Motion (UI), GSAP (3D canvas + timelines) |
| **3D Rendering** | Three.js + custom raycasting |
| **Backend** | Next.js API Routes + Server Actions |
| **Auth** | Supabase Auth (email + Google OAuth) |
| **Database** | Supabase PostgreSQL + Prisma ORM |
| **Vector Search** | pgvector (1536-dim embeddings) |
| **File Storage** | Supabase Storage |
| **Realtime** | Firebase Realtime Database |
| **Presence** | Firebase Presence + onDisconnect() |
| **Push Notifications** | Firebase Cloud Messaging (FCM) |
| **In-session data** | Firestore |
| **Mobile** | React Native (Expo) + NativeWind |
| **Mobile animations** | React Native Reanimated + Gesture Handler |
| **Mobile graphics** | react-native-svg + expo-linear-gradient |
| **AI** | Google AI Studio — Gemini API (gemini-2.5-flash) |
| **State management** | Zustand |
| **Form validation** | React Hook Form + Zod |
| **CI/CD** | GitHub Actions → Vercel |

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Client Layer                      │
│   Next.js App (Web)        React Native (Mobile)    │
│   Three.js + GSAP          Expo + Reanimated        │
│   Framer Motion            NativeWind               │
└───────────────┬─────────────────────┬───────────────┘
                │                     │
                ▼                     ▼
┌─────────────────────────────────────────────────────┐
│                  Next.js API Layer                  │
│  /api/maps   /api/nodes   /api/ai/*   /api/explore  │
│  /api/flashcards   /api/quiz-sessions /api/analytics│
└──────┬──────────────┬──────────────┬────────────────┘
       │              │              │
       ▼              ▼              ▼
┌──────────┐  ┌──────────────┐  ┌───────────────────┐
│ Supabase │  │   Firebase   │  │  Google AI Studio │
│          │  │              │  │      (Gemini)     │
│ Postgres │  │ Realtime DB  │  │ Map generation    │
│ Auth     │  │ Firestore    │  │ AI tutor chat     │
│ Storage  │  │ Presence     │  │ Quiz generation   │
│ pgvector │  │ FCM          │  │ Answer grading    │
│          │  │              │  │ Node summarizer   │
└──────────┘  └──────────────┘  └───────────────────┘
```

### Data split: Supabase vs Firebase

| Concern | Provider | Why |
|---|---|---|
| Users, maps, nodes, edges | Supabase PostgreSQL | Relational, consistent, SQL queries |
| Auth sessions | Supabase Auth | RLS policies enforce per-user access |
| PDF/DOCX uploads, avatars | Supabase Storage | Integrated with RLS |
| Vector embeddings | pgvector (Supabase) | Same DB, cosine similarity search |
| Live node positions | Firebase RTDB | Sub-50ms sync, ephemeral data |
| User presence / cursors | Firebase RTDB | onDisconnect() auto-cleanup |
| In-session comments | Firestore | Nested document model |
| Push notifications | FCM | Native mobile push |

---

## Getting Started

### Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project
- A [Firebase](https://console.firebase.google.com) project
- A [Google AI Studio](https://aistudio.google.com) API key

### 1. Clone the repo

```bash
git clone https://github.com/your-username/mindmap-ai.git
cd mindmap-ai/mindmap-web
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.local.example .env.local
```

Fill in all values in `.env.local`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Firebase (client)
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_DATABASE_URL=

# Firebase (admin — server only)
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

# AI
GEMINI_API_KEY=

# Database
DATABASE_URL=
DIRECT_URL=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Set up the database

```bash
# Generate Prisma client
npx prisma generate

# Push schema to Supabase
npx prisma db push

# Run setup SQL (pgvector, RLS policies, storage buckets)
# Open Supabase SQL editor → paste supabase/setup.sql → Run
# Open Supabase SQL editor → paste supabase/storage.sql → Run
```

### 5. Install shadcn/ui components

```bash
npx shadcn@latest init
npx shadcn@latest add button card dialog input badge avatar tabs tooltip
```

### 6. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Project Structure

```
mindmap-ai/
├── mindmap-web/                   # Next.js web app (deployed to Vercel)
│   ├── prisma/
│   │   └── schema.prisma          # 11 tables — maps, nodes, edges, users...
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/            # Login, register pages
│   │   │   │   ├── login/page.tsx
│   │   │   │   └── register/page.tsx
│   │   │   ├── (dashboard)/       # Protected app pages
│   │   │   │   ├── dashboard/page.tsx # Stats + recent maps
│   │   │   │   ├── maps/          # Map list + editor
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   └── [id]/page.tsx  # 3D map editor
│   │   │   │   ├── study/page.tsx     # Flashcard + quiz review
│   │   │   │   ├── explore/           # Public map discovery
│   │   │   │   ├── analytics/page.tsx # Progress charts
│   │   │   │   └── settings/          # Profile, security, etc.
│   │   │   ├── api/
│   │   │   │   ├── maps/          # CRUD + fork + rate
│   │   │   │   ├── nodes/         # Node creation
│   │   │   │   ├── flashcards/    # Flashcard fetch
│   │   │   │   ├── quiz-sessions/ # Save quiz results
│   │   │   │   ├── upload/        # File upload → Supabase Storage
│   │   │   │   ├── explore/       # Public map search
│   │   │   │   ├── analytics/     # Progress stats
│   │   │   │   ├── collaborators/ # Invite management
│   │   │   │   ├── ai/
│   │   │   │   │   ├── chat/      # Streaming Gemini tutor
│   │   │   │   │   ├── generate-map/  # PDF/DOCX → map generation
│   │   │   │   │   ├── quiz/      # Active-recall quiz generation
│   │   │   │   │   ├── grade/     # AI grading of typed quiz answers
│   │   │   │   │   └── summarize/ # Node summarizer
│   │   │   │   ├── sitemap/       # Auto-generated sitemap.xml
│   │   │   │   └── user/
│   │   │   │       ├── profile/   # GET + PATCH user
│   │   │   │       ├── export/    # Data export as JSON
│   │   │   │       └── delete/    # Account deletion
│   │   │   └── auth/callback/     # Supabase OAuth callback
│   │   ├── components/
│   │   │   ├── ui/                # shadcn/ui base components
│   │   │   ├── map/               # Three.js 3D components
│   │   │   ├── ai/                # AiTutorPanel — streaming chat panel
│   │   │   ├── flashcards/        # FlashcardDeck — 3D flip card deck
│   │   │   ├── collab/            # Presence, cursors, invite modal
│   │   │   ├── analytics/         # Charts, heatmap, weekly report
│   │   │   ├── explore/           # Public map cards, filters
│   │   │   └── shared/            # Sidebar, navbar
│   │   ├── hooks/                 # useAuth, useMap, useCollaboration...
│   │   ├── lib/                   # supabase, firebase, prisma, ai clients
│   │   ├── store/                 # Zustand stores
│   │   └── types/                 # map.ts, analytics.ts
│   └── middleware.ts             # Supabase auth session refresh
│
└── mindmap-mobile/                # React Native (Expo) app
    ├── assets/                    # icon.png, adaptive-icon.png, splash-icon.png
    ├── google-services.json       # Firebase Android config (FCM)
    └── app/
        ├── _layout.tsx            # Root stack + notifications registration
        ├── (tabs)/                # Home, maps, study, profile
        └── map/
            └── [id]/
                ├── index.tsx      # Map screen — Concepts / Graph / People / Notes + Tutor FAB
                └── tutor.tsx      # Full-screen AI Tutor chat for that map
```

---

## API Routes

| Method | Route | Description |
|---|---|---|
| GET | `/api/maps` | List all maps for current user |
| POST | `/api/maps` | Create a new map |
| GET | `/api/maps/:id` | Get single map with nodes + edges |
| PATCH | `/api/maps/:id` | Update map title/description/visibility |
| DELETE | `/api/maps/:id` | Delete map |
| POST | `/api/maps/:id/fork` | Deep-clone a public map |
| POST | `/api/maps/:id/rate` | Rate a map (1–5 stars) |
| POST | `/api/nodes` | Create a node |
| GET | `/api/flashcards?mapId=` | Get flashcards for a map |
| POST | `/api/quiz-sessions` | Save a completed quiz session |
| POST | `/api/upload` | Upload PDF or DOCX to Supabase Storage |
| GET | `/api/explore` | Search public maps (paginated) |
| GET | `/api/analytics` | Full progress stats |
| POST | `/api/collaborators` | Invite collaborator by email |
| POST | `/api/ai/chat` | Streaming Gemini tutor |
| POST | `/api/ai/generate-map` | PDF/DOCX text → map nodes + edges |
| POST | `/api/ai/quiz` | Generate active-recall quiz (MCQ + typed) from nodes |
| POST | `/api/ai/grade` | Grade a typed quiz answer with AI |
| POST | `/api/ai/summarize` | Summarize a single node |
| GET | `/api/user/profile` | Get user profile + stats |
| PATCH | `/api/user/profile` | Update profile |
| GET | `/api/user/export` | Export all data as JSON |
| DELETE | `/api/user/delete` | Delete account + cascade |
| GET | `/api/sitemap` | Auto-generated sitemap.xml |

---

## Mobile App

The React Native app lives in `/mindmap-mobile` (a separate Expo project) and uses Expo Router for file-based navigation.

### Features
- Email/password auth with Supabase session persistence
- Browse and search all maps
- Map detail screen with **Concepts**, **Graph**, **People**, and **Notes** tabs
- Orbital and network graph views, with node focus + bond highlighting
- **AI Tutor** on its own screen, launched from a floating action button on the map screen — streaming Gemini chat with per-map, multi-thread conversation history
- 3D flip flashcard deck with Reanimated
- Score tracking + session save
- FCM push notifications

### Mobile routes (Expo Router)

```
mindmap-mobile/
└── app/
    ├── _layout.tsx                # Root stack + notifications registration
    ├── (tabs)/                    # Home, maps, study, profile
    └── map/
        └── [id]/
            ├── index.tsx          # Map screen — Concepts / Graph / People / Notes + Tutor FAB
            └── tutor.tsx          # Full-screen AI Tutor chat for that map
```

### Setup
```bash
cd mindmap-mobile
cp .env.example .env
# Fill EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY,
# EXPO_PUBLIC_FIREBASE_*, EXPO_PUBLIC_API_BASE_URL
```

Place your Firebase Android config at `mindmap-mobile/google-services.json`. Its
`package_name` must match `expo.android.package` in `app.json` (currently
`com.mazen.mindmap`), or the Android build fails with "No matching client found".

### ⚠️ Development build required (not Expo Go)

As of **Expo SDK 53**, Android push notifications were removed from Expo Go, so this app cannot run in Expo Go — it uses `expo-notifications` for FCM. Use a **development build** instead:

```bash
# One-time: install the EAS CLI and log in
npm install -g eas-cli
eas login

# Build a development client (cloud build)
eas build --profile development --platform android

# Install the resulting APK on your device, then run the dev server
npx expo start --dev-client
```

The development build behaves just like Expo Go (scan the QR, fast refresh on save) but includes the app's native modules. See the [development builds guide](https://docs.expo.dev/develop/development-builds/introduction/) for details.

---

## Deployment

### Web app → Vercel

The web app is deployed from the `mindmap-web` subfolder of the monorepo.

```bash
# Install and log in
npm install -g vercel
vercel login

# Deploy from inside the web app folder
cd mindmap-web
vercel            # first run: links the project, preview deploy
vercel --prod     # production deploy
```

Notes for a clean deploy:

- **Root Directory** — if importing via the Vercel dashboard, set the project's Root Directory to `mindmap-web`. Running the CLI from inside `mindmap-web` handles this automatically.
- **Environment variables** — add every variable from `.env.local` in the Vercel dashboard (Settings → Environment Variables). `NEXT_PUBLIC_*` values are baked in at build time, so they must be present before the build. Paste `FIREBASE_PRIVATE_KEY` exactly as it appears locally (matching the `\n` handling in your code).
- **Prisma** — ensure `mindmap-web/package.json` has `"postinstall": "prisma generate"` so Vercel regenerates the Prisma client on install.
- **Type checking** — run `npx tsc --noEmit` locally before pushing; Vercel fails the build on any type error.

### Mobile app → EAS

```bash
cd mindmap-mobile
eas build --platform all --profile production
```

### Other services

```bash
# Push schema to Supabase
npx prisma db push

# Deploy Firebase rules
firebase deploy --only database,firestore:rules
```

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for the full step-by-step guide.

---

## Database Schema

11 tables managed by Prisma:

```
users ──< maps ──< nodes ──< node_embeddings
                    │
                    ├──< edges
                    ├──< collaborators >── users
                    ├──< flashcards ──< quiz_answers
                    ├──< quiz_sessions ──< quiz_answers
                    ├──< comments >── users
                    └──< documents
```

- **flashcards** carry a `type` (multiple-choice / typed) plus `options` for MCQ items
- **quiz_answers** record `isCorrect`, set either by direct match (MCQ) or by AI grading (typed)
- **documents** store uploaded PDF/DOCX filenames processed into a map

Full entity-relationship diagram: [`docs/erd.png`](./docs/erd.png)

![ERD](./docs/erd.png)

---

## Use Case Diagram

Covers all actors (Guest, Registered User, Map Owner, Collaborator) and system boundaries (Gemini, Firebase, Supabase): [`docs/usecase.png`](./docs/usecase.png)

![Use Case Diagram](./docs/usecase.png)

---

## Ethical Considerations

- **AI transparency** — every AI-generated element is visually labeled
- **Data minimalism** — uploaded documents deleted after processing, no behavioral data sold
- **No dark patterns** — no streak-shaming, no addictive loops
- **Accessibility** — 2D fallback map, ARIA labels, reduced-motion mode
- **Academic integrity** — AI output watermarked, no essay generation

---

## Built With

| Tool | Purpose |
|---|---|
| [Next.js](https://nextjs.org) | Full-stack framework |
| [Supabase](https://supabase.com) | Auth, database, storage |
| [Firebase](https://firebase.google.com) | Realtime, presence, push |
| [Three.js](https://threejs.org) | 3D knowledge graph |
| [GSAP](https://gsap.com) | Timeline animations |
| [Framer Motion](https://framer.motion.com) | React UI animations |
| [shadcn/ui](https://ui.shadcn.com) | Component library |
| [Prisma](https://prisma.io) | ORM + migrations |
| [Google AI Studio (Gemini)](https://aistudio.google.com) | AI features |
| [Expo](https://expo.dev) | React Native build tooling |

---

## License

MIT — built as a senior graduation project.

---

<div align="center">
  <p>Built with ❤️ as a senior graduation project</p>
</div>
