import Constants from "expo-constants";

/**
 * API base URL resolution:
 * 1. `EXPO_PUBLIC_API_URL` env var (recommended for physical devices — set it
 *    to your machine's LAN IP, e.g. `http://192.168.1.10:5000`).
 * 2. Fallback: derive the dev machine's host from the Metro bundler host URI
 *    (works out of the box when the API server runs on the same machine).
 * 3. Final fallback: localhost.
 */
function resolveApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(":")[0];
    if (host) return `http://${host}:5000`;
  }

  return "http://localhost:5000";
}

export const API_BASE_URL = resolveApiBaseUrl();
export const API_V1_URL = `${API_BASE_URL}/api/v1`;

// ─── Google Sign-In (optional) ───────────────────────────────────────────────
export const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
export const GOOGLE_ANDROID_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
export const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

// ─── App data constants (mirrors the web app) ────────────────────────────────
export const LEVELS = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
] as const;

export const COMMON_GOALS = [
  "Daily Conversations",
  "Business English",
  "Exam Preparation",
  "Travel",
  "Academic English",
  "General Fluency",
] as const;

export const SUGGESTED_TOPICS = [
  "Describe your favorite place",
  "Talk about a memorable trip",
  "Discuss your career goals",
  "Explain a hobby you enjoy",
  "Describe your daily routine",
  "Talk about a book or movie",
  "Discuss technology in daily life",
  "Describe your ideal weekend",
  "Talk about healthy habits",
  "Explain a skill you want to learn",
];

/** Storage keys — same names as the web app's localStorage keys. */
export const STORAGE_KEYS = {
  accessToken: "accessToken",
  refreshToken: "refreshToken",
  user: "user",
} as const;
