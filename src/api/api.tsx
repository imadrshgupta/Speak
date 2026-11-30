/**
 * Centralized API Endpoint Constants
 *
 * All API endpoint paths are defined here as template literals
 * using the base_api variable. This ensures consistency and makes
 * base URL changes trivial.
 *
 * Pattern:
 *   export const ENDPOINT_NAME = `${base_api}/api/v1/resource/action`;
 *
 * Note:
 * - These paths are relative and resolved against apiClient's baseURL,
 *   which is configured via VITE_API_BASE_URL (default: /api/v1).
 * - The Vite dev server proxies /api/* requests to the backend.
 */

// -----------------------------------------------------------------------------
// Base API path (resolved relative to apiClient.baseURL)
// -----------------------------------------------------------------------------
const base_api = "";

// -----------------------------------------------------------------------------
// Auth Endpoints
// -----------------------------------------------------------------------------
export const AUTH_REGISTER = `${base_api}/auth/register`;
export const AUTH_LOGIN = `${base_api}/auth/login`;
export const AUTH_GOOGLE = `${base_api}/auth/google`;
export const AUTH_PROFILE = `${base_api}/auth/profile`;
export const AUTH_PROFILE_PHOTO = `${base_api}/auth/profile/photo`;
export const AUTH_CHANGE_PASSWORD = `${base_api}/auth/change-password`;
export const AUTH_REFRESH_TOKEN = `${base_api}/auth/refresh-token`;
export const AUTH_LOGOUT = `${base_api}/auth/logout`;
export const AUTH_FORGOT_PASSWORD = `${base_api}/auth/forgot-password`;
export const AUTH_RESET_PASSWORD = `${base_api}/auth/reset-password`;

// -----------------------------------------------------------------------------
// Speaking Session Endpoints
// -----------------------------------------------------------------------------
export const SPEAKING_SESSIONS = `${base_api}/speaking`;
export const SPEAKING_SESSION_BY_ID = (id: string) =>
  `${base_api}/speaking/${id}`;

// -----------------------------------------------------------------------------
// AI / Feedback Endpoints
// -----------------------------------------------------------------------------
export const AI_ANALYZE_SESSION = (sessionId: string) =>
  `${base_api}/ai/analyze/${sessionId}`;
export const AI_FEEDBACK = (sessionId: string) =>
  `${base_api}/ai/feedback/${sessionId}`;
export const AI_TOPICS = `${base_api}/ai/topics`;
export const AI_SUGGESTIONS = `${base_api}/ai/suggestions`;
export const AI_TUTOR_CHAT = `${base_api}/ai/tutor/chat`;
export const AI_TUTOR_CHAT_STREAM = `${base_api}/ai/tutor/chat/stream`;
export const AI_TUTOR_CONVERSATIONS = `${base_api}/ai/tutor/conversations`;
export const AI_TUTOR_CONVERSATION_BY_ID = (id: string) =>
  `${base_api}/ai/tutor/conversations/${id}`;

// -----------------------------------------------------------------------------
// Example: Additional endpoint patterns (commented for reference)
// -----------------------------------------------------------------------------
// export const ASSESSMENT_CARD_LIST = `${base_api}/api/v3/dpia`;
// export const CREATE_DPIA = `${base_api}/api/v3/dpia/create`;
// export const START_DPIA = `${base_api}/api/v3/dpia/start`;
