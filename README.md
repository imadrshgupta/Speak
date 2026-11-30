# 🗣️ SpeakAI - Master English Speaking

A full-stack AI-powered English speaking practice application. Users can record their speech, get real-time transcription, and receive detailed AI feedback on grammar, vocabulary, fluency, and confidence.

## 🏗️ Project Structure

```
speak/
├── src/                    # Frontend (Vite + React + TypeScript + Tailwind)
│   ├── api/                # API client & endpoint functions
│   ├── components/         # Reusable UI components
│   │   ├── common/         # Button, Input, Select, Loader, ProtectedRoute
│   │   └── layout/         # Navbar, Sidebar, AppLayout
│   ├── context/            # AuthContext (auth state management)
│   ├── pages/              # Route pages
│   │   ├── auth/           # Login, Register, ForgotPassword, ResetPassword
│   │   ├── dashboard/      # Dashboard with stats & AI tips
│   │   ├── speaking/       # Practice, History, SessionDetail
│   │   └── profile/        # Profile settings & change password
│   ├── types/              # TypeScript interfaces
│   └── utils/              # Constants, helper functions
├── server/                 # Backend (Node.js + Express + TypeScript)
│   ├── src/
│   │   ├── config/         # Database configuration
│   │   ├── constants/      # HTTP status codes
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, error handling
│   │   ├── models/         # Sequelize models
│   │   ├── responses/      # API response helpers
│   │   ├── routes/         # Route definitions
│   │   ├── services/       # Business logic
│   │   ├── types/          # TypeScript type definitions
│   │   ├── utils/          # Password, JWT helpers
│   │   ├── validations/    # Joi validation schemas
│   │   ├── app.ts          # Express app setup
│   │   └── server.ts       # Server entry point
│   ├── package.json        # Backend dependencies
│   └── tsconfig.json       # Backend TypeScript config
├── mobile/                 # Mobile app (React Native + Expo SDK 57)
│   ├── src/app/            # Expo Router screens (auth, tabs, session detail)
│   ├── src/api/            # API client & endpoint functions
│   ├── src/components/     # Reusable UI components
│   ├── src/context/        # AuthContext (auth state management)
│   ├── src/hooks/          # useSpeechRecognition, useTimer
│   └── src/lib/            # Constants, helpers, storage, error utils
├── index.html              # Frontend entry HTML
├── package.json            # Root: orchestrates frontend + server
├── vite.config.ts          # Vite config with API proxy
├── tailwind.config.js      # Tailwind CSS config
├── postcss.config.js       # PostCSS config
└── README.md               # This file
```

## 🚀 Features

- **🎤 Voice Recording** - Browser-based speech-to-text using Web Speech API
- **🤖 AI Analysis** - OpenAI-powered feedback on grammar, vocabulary, fluency, and confidence
- **📊 Performance Scores** - Visual score bars for each category
- **💡 Personalized Tips** - AI-generated improvement suggestions based on your history
- **📚 Topic Library** - Pre-built topics + AI-generated suggestions
- **🔐 Auth System** - JWT tokens with refresh token rotation
- **📱 Responsive UI** - Works on desktop and mobile

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS |
| **Backend** | Node.js, Express 5, TypeScript |
| **Database** | PostgreSQL with Sequelize ORM |
| **AI** | OpenAI GPT-4 Turbo API |
| **Auth** | JWT (access + refresh tokens) |
| **Validation** | Joi |

## 📋 Prerequisites

- Node.js >= 18
- PostgreSQL >= 14
- OpenAI API key

## 🔧 Local Setup

### 1. Install Dependencies

```bash
# Root (frontend + dev tools)
npm install

# Backend
cd server && npm install && cd ..
```

### 2. Database Setup

Create a PostgreSQL database:

```bash
createdb speak_db
```

### 3. Environment Variables

```bash
cd server && cp .env.example .env
```

Then edit `server/.env` with your values:

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 5000) |
| `DB_HOST` | PostgreSQL host |
| `DB_PORT` | PostgreSQL port (default: 5432) |
| `DB_NAME` | Database name |
| `DB_USER` | Database user |
| `DB_PASSWORD` | Database password |
| `JWT_SECRET` | JWT signing secret (random string) |
| `JWT_REFRESH_SECRET` | JWT refresh secret (different random string) |
| `OPENAI_API_KEY` | Your OpenAI API key |
| `GOOGLE_CLIENT_ID` | Google OAuth Web client ID (for Login with Google) |

Then create a root `.env` (copy from `.env.example`) and add:

| Variable | Description |
|----------|-------------|
| `VITE_GOOGLE_CLIENT_ID` | Same Google OAuth Web client ID as above |

### 4. Google Sign-In Setup (free)

Login with Google uses **Google Identity Services** — free, no credit card required.

1. Go to [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
2. **Create credentials → OAuth client ID → Web application**
3. Under **Authorized JavaScript origins** add: `http://localhost:3333`
4. Copy the **Client ID** into both:
   - `server/.env` → `GOOGLE_CLIENT_ID`
   - root `.env` → `VITE_GOOGLE_CLIENT_ID`

> The server verifies the Google ID token on `POST /api/v1/auth/google` using the
> free `google-auth-library`. If a Google email isn't registered yet, an account is
> created automatically. If the Client ID isn't set, the login page shows a
> graceful "coming soon" fallback instead of breaking.

### 5. Run the Application

**One command starts both frontend and backend:**

```bash
npm run dev
```

This runs:
- **Frontend** on http://localhost:3000 (Vite dev server with HMR)
- **Backend** on http://localhost:5000 (Express with auto-restart)

Or run them separately:
```bash
# Backend only
npm run dev:server

# Frontend only
npm run dev:client
```

Open http://localhost:3000 in your browser. API requests from the frontend are automatically proxied to the backend.

## 📖 API Endpoints

### Auth `/api/v1/auth`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/register` | Register new user | No |
| POST | `/login` | Login user | No |
| POST | `/google` | Login / auto-register with Google ID token | No |
| GET | `/profile` | Get user profile | Yes |
| PUT | `/profile` | Update profile | Yes |
| PUT | `/change-password` | Change password | Yes |
| POST | `/refresh-token` | Refresh access token | No |
| POST | `/logout` | Logout (revoke refresh token) | No |
| POST | `/forgot-password` | Generate reset token | No |
| POST | `/reset-password` | Reset password with token | No |

### Speaking `/api/v1/speaking`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/` | Create speaking session | Yes |
| GET | `/` | Get session history | Yes |
| GET | `/:id` | Get session details | Yes |
| DELETE | `/:id` | Delete session | Yes |

### AI `/api/v1/ai`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/analyze/:id` | Analyze session with AI | Yes |
| GET | `/feedback/:id` | Get AI feedback report | Yes |
| GET | `/topics` | Generate practice topics | Yes |
| GET | `/suggestions` | Get personalized suggestions | Yes |

## 🎯 Usage Guide

1. **Register/Login** - Create an account with your English level and learning goal
2. **Choose a Topic** - Select from suggested topics or create your own
3. **Record Your Speech** - Click "Start Recording" and speak. Chrome browser recommended for best results
4. **Review AI Feedback** - After submitting, AI analyzes your grammar, vocabulary, fluency, and confidence
5. **Track Progress** - View session history and personalized improvement tips on your dashboard

## 📝 Code Conventions

- **Backend**: All files follow `camelCase` naming. Services contain business logic, controllers handle request/response, validations use Joi schemas
- **Frontend**: Components use `PascalCase`, files match component names. API calls separated into dedicated files
- **Types**: Shared interfaces in `types/` directories. Backend types for DTOs, frontend types mirror API responses
- **Error Handling**: Backend uses `AppError` class with custom status codes. Frontend uses try/catch in async handlers

## 🧪 Running Tests

```bash
# Backend
cd server && npm test

# Frontend
npm test
```

## 📄 License

MIT
