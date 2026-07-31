# SpeakAI Mobile (React Native / Expo)

A fully-featured React Native companion app for the SpeakAI web platform —
Expo SDK 57, TypeScript, Expo Router.

## Features

- **Auth**: Email login & register, Google sign-in, forgot/reset password
- **Dashboard**: Stats, recent sessions, AI personalized tips
- **Practice**: Speak on curated/AI topics with live speech-to-text, or type your
  response when speech recognition isn't available (e.g. Expo Go)
- **History**: Browse, open, and delete past sessions
- **Session detail**: Transcript + AI feedback (grammar, vocabulary, fluency,
  confidence scores)
- **Profile**: Edit info, upload a profile photo, change password, sign out
- **JWT auth**: Access + refresh tokens persisted in AsyncStorage with automatic
  silent token refresh

## Prerequisites

- Node 20+
- The SpeakAI backend running on port `5000` (see the root `README.md`)
- For speech recognition you need a **development build** (not Expo Go):
  `expo run:android` / `expo run:ios`. Without it, the app gracefully falls back
  to manual transcript typing.

## Setup

```bash
cd mobile
npm install
cp .env.example .env   # then edit EXPO_PUBLIC_API_URL if needed
```

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_API_URL` | Backend base URL (without `/api/v1`). Defaults to the Metro host on port 5000 — usually works out of the box. Android emulator: `http://10.0.2.2:5000`. Physical device: your LAN IP, e.g. `http://192.168.1.10:5000`. |
| `EXPO_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth Web client ID (same as the web app) to enable "Continue with Google". Optional. |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` / `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Native Google client IDs. Optional. |

## Run

```bash
npm start          # start Expo dev server (scan QR with Expo Go)
npm run android    # dev build on Android (enables speech recognition)
npm run ios        # dev build on iOS
```

## Typecheck

```bash
npx tsc --noEmit
```

## Notes

- Speech recognition uses `expo-speech-recognition` (iOS `SFSpeechRecognizer` /
  Android `SpeechRecognizer`). When running inside Expo Go the native module is
  absent, so the app automatically switches to a manual transcript input.
- Avatars served by the backend (`/uploads/...`) are resolved against
  `EXPO_PUBLIC_API_URL` automatically.
