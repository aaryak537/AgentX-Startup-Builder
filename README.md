# 🚀 AgentX Startup Builder

AgentX turns a startup idea into structured AI-generated planning material using specialist agents.

## Current features

- Firebase email/password signup and login, Google sign-in, and password reset.
- Authenticated Express API using Firebase ID-token verification.
- 12 specialist AI agents orchestrated through OpenRouter.
- Per-user generated startup records (JSON-file storage in the current backend).
- Startup assistant with short-lived in-memory conversation history.
- PDF report export and JavaScript sandbox endpoint.
- Existing multi-page AgentX interface, plus a responsive multi-agent generation workspace.

## Requirements

- Node.js 18 or newer
- npm
- A Firebase project with Authentication enabled
- An OpenRouter API key
- Firebase Admin service-account credentials for the backend

## Local setup

1. Clone the repository and install dependencies:

```bash
git clone https://github.com/aaryak537/AgentX-Startup-Builder.git
cd AgentX-Startup-Builder
npm install
```

2. Create your environment file:

```bash
cp .env.example .env
```

3. Set `OPENROUTER_API_KEY` in `.env`.

4. Configure Firebase Authentication:
   - Enable Email/Password and Google providers in Firebase Console.
   - Add your local host and deployed domain to Firebase Authentication's authorized domains.
   - The browser configuration is in `firebase/firebaseConfig.js`; use your own Firebase project's web-app configuration if deploying to another project.

5. Configure Firebase Admin on the server. Set ONE of:
   - `FIREBASE_SERVICE_ACCOUNT_JSON`: the service-account JSON as a single-line environment value, or
   - `GOOGLE_APPLICATION_CREDENTIALS`: an absolute path to a service-account file stored outside this repository.

6. Start the server:

```bash
npm start
```

Open http://localhost:3000.

## Main routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Backend and configuration status |
| POST | `/api/auth/verify` | Verify a Firebase ID token |
| GET | `/api/auth/user/:uid` | Read the signed-in user's own profile |
| POST | `/api/agents/generate` | Run the specialist startup agents |
| GET | `/api/agents/status` | AI agent service status |
| POST | `/api/chat` | Authenticated startup assistant |
| POST | `/api/export/pdf` | Export a supplied startup report as PDF |
| POST | `/api/code/run` | Run JavaScript in the configured sandbox |

Protected routes require:

```
Authorization: Bearer <Firebase ID token>
```

## Important configuration and deployment notes

- Never commit `.env`, Firebase service-account files, or API keys.
- AI output is planning assistance, not independently verified market research, legal advice, or guaranteed financial forecasts. Verify claims before making business decisions.
- The current startup database is a JSON file under `backend/database`; it is suitable for local development, but it is not durable storage on many serverless or ephemeral hosting platforms. Use Firestore or another managed database before production deployment.
- Chat history is held in server memory and is cleared when the backend restarts. It is intentionally bounded; it is not permanent chat storage.
- Configure `CORS_ORIGIN` to the exact frontend origin(s) only when the frontend is hosted separately. Same-origin hosting does not require a permissive CORS policy.
- The code execution endpoint requires Docker to be installed and available to the backend process.

## Project structure

- `index.html`, `loginPage.html`, `signupPage.html`: public pages and authentication.
- `agent-workspace.html`: AI generation workspace.
- `overview.html`, `dashboard.html`, `branding.html`, `financial.html`, `kit.html`: startup workspace pages.
- `firebase/`: browser Firebase configuration and server Firebase Admin initialization.
- `backend/agents/`: specialist agents and orchestration.
- `backend/routes/`: authenticated API routes.
- `backend/chatbot/`: assistant and conversation memory.
- `backend/exports/`: PDF generation.
- `chatbot/`: floating assistant interface.

## Team

**AgentX** — Aarya Kadam and Anushka Khengare.
