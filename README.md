# VIT Chennai - AI Conversation-Based Academic Assessment Portal (MVP)

> **Process-Oriented Academic Assessment Platform**  
> Evaluates the student's *natural learning journey* with an LLM rather than final submitted static code or essays. Measures conceptual discovery, critical feedback correction, and iterative problem solving with verbatim evidence extraction.

---

## 🏛️ Institutional Domain Specifications
- **Faculty / Instructors**: `@vit.ac.in` -> mapped to role `'Teacher'`
- **Students**: `@vitstudent.ac.in` -> mapped to role `'Student'`
- **Administrators**: Configured institutional emails (e.g. `admin@vit.ac.in`) -> mapped to role `'Admin'`

---

## 🏗️ Architecture & Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Zustand, @tanstack/react-query |
| **Backend** | Node.js, Express.js (ESM), TypeScript, Zod |
| **Authentication** | Firebase Authentication (Google Sign-In) + `firebase-admin` JWT verification |
| **Database** | PostgreSQL (Raw SQL with connection pooling via `pg`), typed models |
| **Queue & Cache (Upcoming)** | Redis 7 + BullMQ |
| **AI Evaluation Engine (Upcoming)** | Google Gemini 1.5 Pro via Vertex AI / Google Cloud SDK |

---

## 📁 Repository Structure

```
DAreplacer/
├── docker-compose.yml           # PostgreSQL 16 & Redis 7 local services
├── package.json                 # Monorepo workspace orchestration
├── backend/
│   ├── .env.example             # Backend environment template
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts           # Type-safe environment variables
│   │   │   ├── db.ts            # PostgreSQL pool & in-memory dev fallback
│   │   │   └── firebase.ts      # Firebase Admin SDK initialization
│   │   ├── db/
│   │   │   ├── schema.sql       # Exact institutional PostgreSQL schema
│   │   │   └── migrate.ts       # Idempotent database schema migrator
│   │   ├── types/
│   │   │   └── index.ts         # Strict TypeScript types for DB & API DTOs
│   │   ├── middleware/
│   │   │   ├── auth.ts          # requireAuth & requireRole middlewares
│   │   │   └── error.ts         # Global exception & 404 handlers
│   │   ├── controllers/
│   │   │   ├── auth.controller.ts   # POST /api/v1/auth/verify
│   │   │   ├── user.controller.ts   # PUT /api/v1/users/me/register
│   │   │   └── class.controller.ts  # Class creation, joining, & listing
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   ├── user.routes.ts
│   │   │   ├── class.routes.ts
│   │   │   └── index.ts         # API v1 router aggregator
│   │   ├── app.ts               # Express configuration (CORS, body-parser)
│   │   ├── server.ts            # Server entrypoint
│   │   └── test-sprint1.ts      # Automated Sprint 1 verification test suite
└── frontend/
    ├── .env.example             # Frontend environment template
    ├── package.json
    ├── vite.config.ts           # Vite bundler & API reverse proxy
    ├── tailwind.config.js       # VIT Chennai collegiate design system
    ├── src/
    │   ├── types/index.ts       # Frontend TypeScript definitions
    │   ├── config/firebase.ts   # Firebase Client SDK & Google Auth provider
    │   ├── store/authStore.ts   # Zustand auth & session store
    │   ├── api/client.ts        # Typed fetch client for backend API
    │   ├── components/
    │   │   ├── Navbar.tsx       # Institutional top header & user role badges
    │   │   ├── Sidebar.tsx      # Desktop navigation sidebar
    │   │   ├── CreateClassModal.tsx # Course creation & Join Code modal
    │   │   ├── JoinClassModal.tsx   # Student join course modal
    │   │   └── RegisterNumberModal.tsx # Student roll number registration prompt
    │   ├── pages/
    │   │   ├── LoginPage.tsx    # Google SSO with domain guidance & dev logins
    │   │   └── DashboardPage.tsx# Class grid, React Query cache, actions
    │   ├── App.tsx
    │   └── main.tsx
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v18+ (tested on v22.20.0)
- **Docker** (optional, for local PostgreSQL + Redis)

### 2. Environment Setup

#### Backend (`/backend/.env`)
```bash
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://vit_admin:vit_password_2025@localhost:5432/vit_assessment_db

# Firebase Admin SDK Credentials
FIREBASE_PROJECT_ID=vit-assessment-portal
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."

# Allows immediate developer login & in-memory database if Postgres is not started
ALLOW_DEV_AUTH_BYPASS=true
ADMIN_EMAILS=admin@vit.ac.in,dean.academics@vit.ac.in
```

#### Frontend (`/frontend/.env`)
```bash
VITE_API_URL=http://localhost:5000/api/v1
VITE_FIREBASE_API_KEY=AIzaSyDummyKeyForDevelopment123456789
VITE_FIREBASE_AUTH_DOMAIN=vit-assessment-portal.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=vit-assessment-portal
```

### 3. Spin Up Database (Optional if using Docker)
```bash
docker-compose up -d
```

### 4. Run Migration
```bash
npm run migrate --workspace=backend
```

### 5. Start Development Servers
From the root directory:
```bash
npm run dev
```
Or start individually:
```bash
# Backend (http://localhost:5000)
npm run dev:backend

# Frontend (http://localhost:5173)
npm run dev:frontend
```

---

## 🧪 Sprint 1 Test Suite Execution

Run the comprehensive integration test suite verifying all 5 endpoints, institutional email domain enforcement, registration number validation, and role-based access control:

```bash
npm run test --workspace=backend
```

### Verified Test Cases:
1. `GET /api/v1/health` -> System health check
2. `POST /api/v1/auth/verify` -> Missing token returns `401 Unauthorized`
3. `POST /api/v1/auth/verify` -> Non-VIT domain (`@gmail.com`) returns `403 Forbidden`
4. `POST /api/v1/auth/verify` -> `@vitstudent.ac.in` domain maps to `'Student'`
5. `POST /api/v1/auth/verify` -> `@vit.ac.in` domain maps to `'Teacher'`
6. `PUT /api/v1/users/me/register` -> Student updates registration number (e.g. `25BCE536`)
7. `PUT /api/v1/users/me/register` -> Teacher attempting student registration returns `403 Forbidden`
8. `POST /api/v1/classes` -> Student attempting to create class returns `403 Forbidden`
9. `POST /api/v1/classes` -> Teacher creates class with unique `join_code`
10. `POST /api/v1/classes/join` -> Invalid join code returns `404 Not Found`
11. `POST /api/v1/classes/join` -> Student successfully joins class with code
12. `POST /api/v1/classes/join` -> Duplicate enrollment attempt returns `409 Conflict`
13. `GET /api/v1/classes` -> Teacher view lists courses with accurate `enrolled_count`
14. `GET /api/v1/classes` -> Student view lists enrolled courses with teacher details

---

## 🔒 Security Architecture (Node.js Enforcement)
Because Supabase / Postgres native Row-Level Security (RLS) is bypassed in favor of Firebase Authentication, the Node.js backend handles all security boundaries:
1. **Token Cryptographic Verification**: Verifies Google ID tokens using Firebase Admin SDK.
2. **Institutional Domain Lockdown**: Rejects any non-VIT email address (`@vit.ac.in` and `@vitstudent.ac.in` strictly enforced).
3. **Role-Based Access Control (RBAC)**: `requireRole('Teacher')` and `requireRole('Student')` guard sensitive endpoints.
4. **Input Sanitization**: Built with `zod` schemas validating registration numbers, class details, and join codes.

# DA-Evaluator
