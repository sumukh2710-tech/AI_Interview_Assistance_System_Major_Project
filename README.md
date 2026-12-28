# Complete Interview Assistant — AI-Powered Full-Stack Interview Preparation Platform

A production-style full-stack academic major project built with **React.js, Three.js, Recharts, Monaco Editor, Node.js, Express.js, MongoDB Atlas, Firebase Authentication & Storage, and Google Gemini AI**.

---

## Architecture Overview

```
Ai assistance system/
├── backend/                 # Node.js + Express REST API
│   ├── config/              # Environment, MongoDB Atlas & Firebase Admin SDK
│   ├── controllers/         # Business logic for Auth, Resume, Aptitude, Coding, Interview, Reports, Admin
│   ├── middleware/          # Auth (Firebase + JWT), RBAC, Multer upload validation, rate limiting, errors
│   ├── models/              # 14 Mongoose collections matching the database architecture
│   ├── routes/              # REST API routers (/api/*)
│   ├── services/            # Gemini AI, PDF/DOCX parser, Firebase Storage, Piston/Judge0 sandbox, PDF report
│   ├── tests/               # Unit tests (scoring & normalization)
│   ├── utils/               # Seed scripts for initial question banks & admin account
│   ├── .env.example
│   └── server.js
└── frontend/                # React 18 + Vite + Three.js + Monaco + Recharts
    ├── src/
    │   ├── assets/          # Generated futuristic AI visuals bundled by Vite
    │   ├── components/      # Navbar, Footer, BrandLogo, CircularGauge, ProtectedRoute
    │   ├── context/         # AuthContext (Firebase + Backend JWT)
    │   ├── pages/           # HomePage, AuthResumePage, DemoPage, PricingPage
    │   ├── candidate/       # CandidateDashboard
    │   ├── resume/          # ResumeAnalyzerPage
    │   ├── aptitude/        # AptitudeTestPage
    │   ├── coding/          # CodingRoundPage (Monaco Editor)
    │   ├── interview/       # InterviewPage + ThreeInterviewerCanvas (Three.js)
    │   ├── reports/         # ReportPage (Recharts + PDF download)
    │   ├── admin/           # AdminDashboard (RBAC protected)
    │   ├── services/        # Axios API client & Firebase Web SDK
    │   └── styles/          # Shared lavender-purple-cyan glassmorphism theme
    └── .env.example
```

---

## MongoDB Collections (14)

1. `users`
2. `candidateProfiles`
3. `resumes`
4. `resumeAnalyses`
5. `aptitudeQuestions`
6. `aptitudeAttempts`
7. `codingProblems`
8. `codingSubmissions`
9. `interviewSessions`
10. `interviewQuestions`
11. `interviewResponses`
12. `performanceReports`
13. `adminActivities`
14. `platformSettings`

---

## Quick Start (Local Development)

### 1. Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure Environment Variables

Copy the example env files:

```bash
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

Fill in your credentials in `backend/.env`:
- `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — Strong random secret string
- `GEMINI_API_KEY` — Google Gemini API key (from Google AI Studio)
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_STORAGE_BUCKET` — Firebase Admin SDK credentials
- `CODE_EXECUTION_PROVIDER` — `piston` (default) or `judge0` (with `JUDGE0_API_KEY`)

Fill in `frontend/.env` with your Firebase Web SDK keys (optional for local JWT mode, required for full Firebase client Auth).

### 3. Seed Initial Question Banks & Admin Account

```bash
cd backend
npm run seed          # Seeds initial aptitude questions, coding problems & platform settings
npm run seed:admin    # Creates admin user using ADMIN_EMAIL & ADMIN_PASSWORD from backend/.env
```

### 4. Start Backend & Frontend

Terminal 1 (Backend — `http://localhost:5000`):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend — `http://localhost:5173`):
```bash
cd frontend
npm run dev
```

Check live integration status anytime at `http://localhost:5000/api/health` or `/demo` in the web app.

---

## API Endpoints Summary

| Module | Method & Path | Description |
|---|---|---|
| Health | `GET /api/health` | Integration connectivity status (no secrets) |
| Auth | `POST /api/auth/register` | Register candidate (role locked to `candidate`) |
| Auth | `POST /api/auth/login` | Candidate or Admin login |
| Auth | `POST /api/auth/firebase-sync` | Verify Firebase ID token & sync MongoDB user |
| Auth | `GET /api/auth/me` | Current user & profile |
| Auth | `PUT /api/auth/profile` | Update candidate profile |
| Resume | `POST /api/resumes/analyze` | Upload PDF/DOC/DOCX, parse text & analyze with Gemini |
| Resume | `POST /api/resumes/:id/reanalyze` | Re-analyze existing resume against new target role |
| Resume | `GET /api/resumes/latest` | Latest resume & analysis |
| Resume | `GET /api/resumes/history` | All previous analyses |
| Aptitude | `GET /api/aptitude/meta` | Bank counts & default settings |
| Aptitude | `POST /api/aptitude/attempts/start` | Start randomized timed attempt |
| Aptitude | `POST /api/aptitude/attempts/:id/submit` | Evaluate answers & save score |
| Aptitude | `GET /api/aptitude/attempts/history` | Candidate attempt history |
| Aptitude | `GET /api/aptitude/questions/:id/explain` | Question explanation (DB or Gemini) |
| Coding | `GET /api/coding/problems` | List active coding problems (hidden tests stripped) |
| Coding | `POST /api/coding/run` | Execute code against sample cases or custom input |
| Coding | `POST /api/coding/submit` | Execute against sample + hidden tests & save score |
| Coding | `GET /api/coding/submissions` | Candidate submission history |
| Interview | `POST /api/interviews/start` | Start Gemini-powered 3D interview session |
| Interview | `POST /api/interviews/:id/answer` | Evaluate answer & generate dynamic follow-up |
| Interview | `POST /api/interviews/:id/finish` | Complete session & generate summary |
| Reports | `POST /api/reports/generate` | Compute weighted readiness score & recommendations |
| Reports | `GET /api/reports/latest` | Latest report |
| Reports | `GET /api/reports/:id/pdf` | Download styled PDF report |
| Admin | `GET /api/admin/overview` | Platform KPIs & recent activity (Admin only) |
| Admin | `GET /api/admin/candidates` | Search/filter candidates (Admin only) |
| Admin | `PATCH /api/admin/candidates/:id/toggle-status` | Activate/deactivate candidate |
| Admin | `GET/POST/PUT/DELETE /api/admin/aptitude/questions` | Manage aptitude bank |
| Admin | `GET/POST/PUT/DELETE /api/admin/coding/problems` | Manage coding bank |
| Admin | `GET/PUT /api/admin/settings` | Configure readiness scoring weights |

---

## Testing

```bash
cd backend
npm test
```

## Security Notes

- Never commit `.env` files or API secrets.
- Candidate code is **never** executed with `child_process` or `eval`; it runs strictly via remote sandboxed execution (`Piston` or `Judge0`).
- Admin role can **never** be assigned via public registration — use `npm run seed:admin` only.
- Missing assessment modules in the Final Report remain marked as `Pending` and produce a clearly labeled **Provisional** report rather than silently treating missing scores as zero.
